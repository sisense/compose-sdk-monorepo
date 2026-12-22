/* eslint-disable @typescript-eslint/ban-types */
import { EventEmitter } from 'events';
import { v4 as uuid } from 'uuid';

import { MessageType } from './constants.js';
import { DataLoadService } from './DataLoadService.js';
import { DataLoadServiceI, SocketI } from './types.js';

type Options = {
  socketRegisterCheckInterval?: number;
};

/** How many times one `load()` resends its query after the socket reconnects. */
const MAX_RECONNECT_RESUBMITS = 2;

/** Why a load fails when the socket drops after rows of its query arrived. */
const RESEND_AFTER_ROWS_ERROR =
  'Socket disconnected after part of the pivot data arrived; the query cannot be resent.';

/**
 * Whether a DATA message carries rows: the stream also sends DATA without rows, such as its end
 * marker or the rows of an empty result.
 *
 * @param chunk - the DATA message
 * @returns true when it holds at least one row
 */
const hasRows = (chunk: unknown): boolean => {
  const rows = (chunk as { data?: unknown } | undefined)?.data;
  if (Array.isArray(rows)) {
    return rows.length > 0;
  }
  return rows !== undefined && rows !== null;
};

/**
 * Initiate single socket connection and creates new PivotDataSource for each JAQL request.
 *
 * When the socket drops during a load (for example a load balancer's idle timeout) and connects
 * again, the server no longer knows the query that was in flight, so its result never arrives.
 * The query is then sent again with a new `queryGuid` once the socket registers again, at most
 * `MAX_RECONNECT_RESUBMITS` times; after that the load fails instead of loading forever.
 * A query whose rows started to arrive is not resent, as its rows would arrive twice: the load
 * fails when the socket drops instead.
 */
export class SisenseDataLoadService extends DataLoadService implements DataLoadServiceI {
  /**
   * @private
   */
  options: Options;

  /**
   * @private
   */
  registrationWaitTimer?: ReturnType<typeof setInterval>;

  /**
   * @private
   *
   * The readiness wait in progress; callers that wait at the same time share it
   */
  private socketReadyWait?: Promise<void>;

  /**
   * @private
   *
   * onMessage remove listeners callback
   */
  onMessageCancels: Array<Function | undefined> = [];

  /**
   * @private
   *
   * How many times the current load has resent its query after a reconnect
   */
  private reconnectResubmitCount = 0;

  /**
   * @private
   *
   * Whether the socket disconnected while the current load was waiting for its result
   */
  private hadDisconnectDuringLoad = false;

  /**
   * @private
   *
   * Whether the current load has sent its query, so the first registration sends nothing twice
   */
  private initialPivotSent = false;

  /**
   * @private
   *
   * Identifies the latest resend that waits for the socket; an older one sends nothing
   */
  private pendingResendId = 0;

  /**
   * @private
   *
   * Identifies the latest load; a load that a newer one replaced while both waited sends nothing
   */
  private loadRequestId = 0;

  /**
   * @private
   *
   * Whether rows of the current load have arrived; its query is then not resent after a reconnect
   * (a resend happens only while this is false, so it needs no reset of its own)
   */
  private hasRowsOfCurrentLoad = false;

  constructor(socket?: SocketI, events?: EventEmitter, options: Options = {}) {
    super(socket, events);
    this.options = options;

    // The parent's disconnect handler only emits an error and leaves load() pending; a reconnect
    // resends the query instead (see `handleSocketReRegistered`).
    this.socket.off('disconnect', this.onSocketDisconnect);
    this.socket.on('disconnect', this.onSisenseSocketDisconnect);
    // The server emits `register` after every connect.
    this.socket.on('register', this.handleSocketReRegistered);
  }

  private readonly onSisenseSocketDisconnect = () => {
    if (!this.isLoadInProgress || this.isFinishEventReceived) {
      return;
    }
    // Such a query cannot be resent, so there is no reason to wait for the socket to come back.
    if (this.hasRowsOfCurrentLoad) {
      this.failReconnectedLoad(RESEND_AFTER_ROWS_ERROR);
      return;
    }
    this.hadDisconnectDuringLoad = true;
  };

  private readonly handleSocketReRegistered = () => {
    if (!this.isLoadInProgress || this.isFinishEventReceived) {
      return;
    }
    if (!this.initialPivotSent || !this.hadDisconnectDuringLoad) {
      return;
    }
    this.hadDisconnectDuringLoad = false;
    if (this.reconnectResubmitCount >= MAX_RECONNECT_RESUBMITS) {
      this.failReconnectedLoad(
        'Socket reconnected but the pivot query did not complete; max retries exceeded.',
      );
      return;
    }
    this.pendingResendId += 1;
    const resendId = this.pendingResendId;
    const generation = this.loadGeneration;
    // eslint-disable-next-line promise/catch-or-return
    this.waitForSocketReady().then(() => {
      if (
        resendId !== this.pendingResendId ||
        generation !== this.loadGeneration ||
        !this.isLoadInProgress ||
        this.isFinishEventReceived
      ) {
        return;
      }
      // Rows of the dropped query can still arrive while the socket gets ready, and a resend
      // would deliver them again.
      if (this.hasRowsOfCurrentLoad) {
        this.failReconnectedLoad(RESEND_AFTER_ROWS_ERROR);
        return;
      }
      // A retry is used when the query is sent again, not while it waits for the socket.
      this.reconnectResubmitCount += 1;
      // What the abandoned query cached (its headers or metadata) must not join the new result.
      this.clear();
      this.sendPivotQuery(true);
    });
  };

  /**
   * Fails the load the way an error from the server does, so that listeners learn of it too: a
   * first page that already rendered gets no rejected promise to report it.
   *
   * @param details - why the load failed
   * @private
   */
  private failReconnectedLoad(details: string): void {
    this.notifyAboutDataChunk(MessageType.ERROR, { error: true, type: 500, details });
  }

  destroy() {
    if (this.registrationWaitTimer) {
      clearInterval(this.registrationWaitTimer);
      this.registrationWaitTimer = undefined;
    }
    this.socketReadyWait = undefined;
    this.socket.off('register', this.handleSocketReRegistered);
    this.socket.off('disconnect', this.onSisenseSocketDisconnect);
    super.destroy();
    if (this.onMessageCancels.length) {
      this.onMessageCancels.forEach((onMessageCancel) => {
        if (onMessageCancel) {
          onMessageCancel();
        }
      });
      this.onMessageCancels.length = 0;
    }
  }

  /**
   * Subscribes to the query's messages and sends the query.
   *
   * @param forceNewQueryGuid - true to send under a new `queryGuid` (a resend after a reconnect:
   *   the server has forgotten the old one); otherwise the caller's `queryGuid` is kept
   * @private
   */
  private sendPivotQuery(forceNewQueryGuid: boolean): void {
    const queryJaql = forceNewQueryGuid
      ? { ...this.jaql, queryGuid: uuid() }
      : { queryGuid: uuid(), ...this.jaql };
    const { queryGuid } = queryJaql;
    // Keep the guid that is sent, so that the query can be cancelled when the caller gave none
    if (this.jaql) {
      this.jaql = { ...this.jaql, queryGuid };
    }

    if (this.onMessageCancels.length) {
      this.onMessageCancels.forEach((onMessageCancel) => {
        if (onMessageCancel) {
          onMessageCancel();
        }
      });
      this.onMessageCancels.length = 0;
    }

    const { loadRequestId } = this;
    Object.values(MessageType).forEach((mType) => {
      // TODO: misnomer??? It should be onMessageHandle
      const onMessageCancel = this.socket.onMessage(mType, queryGuid, (type, data) => {
        // A newer load replaced this one before sending its own query
        if (loadRequestId !== this.loadRequestId) {
          return;
        }
        if (type === MessageType.DATA && hasRows(data)) {
          this.hasRowsOfCurrentLoad = true;
        }
        this.notifyAboutDataChunk(type, data);
      });
      this.onMessageCancels.push(onMessageCancel);
    });
    this.socket.send('pivot', queryJaql);
    this.initialPivotSent = true;
    // The query is on the current connection now: only a later disconnect calls for a resend.
    this.hadDisconnectDuringLoad = false;
  }

  /**
   * Start data loading from the server
   *
   * @returns {void}
   * @private
   */
  loadFromServer() {
    // A new load starts with no reconnect history.
    this.reconnectResubmitCount = 0;
    this.hadDisconnectDuringLoad = false;
    this.initialPivotSent = false;
    this.hasRowsOfCurrentLoad = false;
    // A resend still waiting for the socket belongs to the previous load.
    this.pendingResendId += 1;
    this.loadRequestId += 1;
    const loadRequestId = this.loadRequestId;
    const generation = this.loadGeneration;
    // eslint-disable-next-line promise/catch-or-return
    this.waitForSocketReady().then(() => {
      // The service was destroyed while waiting for the socket: send nothing and register no listeners
      if (generation !== this.loadGeneration) {
        return;
      }
      // A newer load waits on the same socket and sends the current query itself.
      if (loadRequestId !== this.loadRequestId) {
        return;
      }
      this.sendPivotQuery(false);
    });
  }

  /**
   * Wait for socket connection and registration
   *
   * @returns {Promise<*>} - wait promise
   * @private
   */
  waitForSocketReady(): Promise<any> {
    if (this.socket.isReady()) {
      return Promise.resolve();
    }

    // A second wait must not replace the first: the first one's promise would never settle.
    if (this.socketReadyWait) {
      return this.socketReadyWait;
    }

    this.socketReadyWait = new Promise<void>((resolve) => {
      const { socketRegisterCheckInterval = 100 } = this.options;

      const checkSocketReady = () => {
        if (this.socket.isReady()) {
          clearInterval(this.registrationWaitTimer);
          this.registrationWaitTimer = undefined;
          this.socketReadyWait = undefined;
          resolve();
        }
      };

      this.registrationWaitTimer = setInterval(checkSocketReady, socketRegisterCheckInterval);
    });
    return this.socketReadyWait;
  }
}

export default SisenseDataLoadService;
