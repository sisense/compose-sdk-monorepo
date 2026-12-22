import type { SocketI } from '../data-load/types.js';

type SentMessage = { event: string; payload: unknown };
type SocketHandler = (event: string) => void;

/**
 * In-memory socket that follows the `SisenseSocket` contract: `onMessage` subscribes to
 * `<type>-<queryGuid>` events and `send` records what the client emits.
 */
export class FakePivotSocket implements SocketI {
  readonly sent: SentMessage[] = [];

  private readonly handlers = new Map<string, Set<SocketHandler>>();

  isReady(): boolean {
    return true;
  }

  on(event: string, cb: SocketHandler): void {
    const handlers = this.handlers.get(event) ?? new Set<SocketHandler>();
    handlers.add(cb);
    this.handlers.set(event, handlers);
  }

  off(event: string, cb: SocketHandler): void {
    this.handlers.get(event)?.delete(cb);
  }

  onMessage(
    type: string | undefined,
    subType: string | undefined,
    callback: (type: string, data: unknown) => void,
  ): () => void {
    const eventType = type ?? '';
    const eventName = subType ? `${eventType}-${subType}` : eventType;
    const handler: SocketHandler = (event) => callback(eventType, JSON.parse(event));
    this.on(eventName, handler);
    return () => this.off(eventName, handler);
  }

  send(event: string, payload?: unknown): void {
    this.sent.push({ event, payload });
  }

  trigger(): void {}

  /** Simulates the server pushing a `<type>-<queryGuid>` message */
  serverPush(type: string, queryGuid: string, data: unknown): void {
    this.handlers.get(`${type}-${queryGuid}`)?.forEach((handler) => handler(JSON.stringify(data)));
  }

  /** Simulates a socket event such as `disconnect` or `register` */
  emitSocketEvent(event: string): void {
    this.handlers.get(event)?.forEach((handler) => handler(''));
  }

  listenerCount(queryGuid: string): number {
    return [...this.handlers.entries()]
      .filter(([eventName]) => eventName.endsWith(`-${queryGuid}`))
      .reduce((count, [, handlers]) => count + handlers.size, 0);
  }

  sentEvents(): string[] {
    return this.sent.map(({ event }) => event);
  }
}
