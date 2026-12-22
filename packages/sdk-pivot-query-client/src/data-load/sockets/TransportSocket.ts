/* eslint-disable @typescript-eslint/ban-types */
import { EventEmitter } from 'events';

import { asError, ENDED_WITHOUT_DATA_MESSAGE } from '../as-error.js';
import { MessageType } from '../constants.js';
import { JaqlRequest, PivotQueryMessage, PivotQueryTransport, SocketI } from '../types.js';

/**
 * A `SocketI` over a `PivotQueryTransport`, so the data load services stay as they are: `send('pivot')`
 * runs the query through the transport and hands its events to the `onMessage` handlers by name
 * (`<type>-<queryGuid>`), and `send('pivot/cancel-query')` aborts it. There is no connection, so the
 * socket is always ready and never sends `open`, `error` or `disconnect`.
 *
 * @internal
 */
export class TransportSocket implements SocketI {
  private readonly handlers = new EventEmitter();

  private readonly running = new Map<string, AbortController>();

  private onMessageCallback?: (type: string, data: any) => void;

  constructor(private readonly transport: PivotQueryTransport) {
    this.handlers.setMaxListeners(0);
  }

  isReady(): boolean {
    return true;
  }

  on(event: string, cb: Function): void {
    this.handlers.on(event, cb as (...args: any[]) => void);
  }

  off(event: string, cb: Function): void {
    this.handlers.off(event, cb as (...args: any[]) => void);
  }

  onMessage(
    type: string | undefined,
    subType: string | undefined,
    callback: (type: string, data: any) => void,
  ): () => void {
    this.onMessageCallback = callback;
    const eventType = type || '';
    const eventName = subType ? `${eventType}-${subType}` : eventType;
    const handler = (data: unknown) => callback(eventType, data);
    this.handlers.on(eventName, handler);
    return () => {
      this.handlers.off(eventName, handler);
    };
  }

  send(event: string, ...args: any[]): void {
    const data = args[0];
    if (event === 'pivot') {
      this.runQuery(data as JaqlRequest);
    } else if (event === 'pivot/cancel-query') {
      const queryGuid = (data as { queryGuid?: string } | undefined)?.queryGuid;
      if (queryGuid) this.cancel(queryGuid);
    }
  }

  trigger(event: string, data: any): any {
    if (this.onMessageCallback) {
      this.onMessageCallback(event, data);
    }
  }

  private cancel(queryGuid: string): void {
    this.running.get(queryGuid)?.abort();
    this.running.delete(queryGuid);
  }

  private dispatch(type: string, queryGuid: string, data: unknown): void {
    this.handlers.emit(`${type}-${queryGuid}`, data);
  }

  private runQuery(jaql: JaqlRequest): void {
    const { queryGuid } = jaql;
    if (!queryGuid) return;
    this.cancel(queryGuid);
    const controller = new AbortController();
    this.running.set(queryGuid, controller);
    const { signal } = controller;
    let finished = false;
    let errored = false;
    const deliver = (type: string, data: unknown) => {
      if (type === MessageType.FINISH) finished = true;
      if (type === MessageType.ERROR) errored = true;
      this.dispatch(type, queryGuid, data);
    };
    // The ending this socket sends itself: a throwing handler must not keep `finish` from the
    // table (it would load forever) or leave the rejection unhandled
    const deliverEnding = (type: string, data: unknown) => {
      try {
        deliver(type, data);
      } catch (error) {
        // the error's kind only: a handler's error may carry request or user data
        const kind = error instanceof Error ? error.name : typeof error;
        console.error(`A handler of the pivot ${type} event failed (query ${queryGuid}): ${kind}`);
      }
    };
    const onMessage = (message: PivotQueryMessage) => {
      if (signal.aborted || finished) return;
      deliver(message.type, message.data);
    };
    // Events arrive asynchronously, as they do over a socket, so a handler never runs inside
    // `send`: the data services update their own state right after sending.
    Promise.resolve()
      .then(() => this.transport.runQuery({ ...jaql, queryGuid }, { onMessage, signal }))
      .catch((error: unknown) => {
        if (signal.aborted || finished) return;
        // The data service rejects the load with `data.error`, so the error itself reaches the
        // pivot table and its error boundary, with its class and fields (an HTTP status, say)
        deliverEnding(MessageType.ERROR, { error: asError(error) });
      })
      .then(() => {
        // A query that ends without `finish` would leave the table loading forever.
        if (signal.aborted || finished) return;
        if (!errored) {
          deliverEnding(MessageType.ERROR, { error: { message: ENDED_WITHOUT_DATA_MESSAGE } });
        }
        deliverEnding(MessageType.FINISH, '');
      })
      .finally(() => {
        if (this.running.get(queryGuid) === controller) this.running.delete(queryGuid);
      });
  }
}
