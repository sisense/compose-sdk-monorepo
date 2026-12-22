/* eslint-disable @typescript-eslint/ban-types */
import { EventEmitter } from 'events';

import { cloneObject } from '../utils/index.js';
import { AbstractDataLoadService } from './AbstractDataLoadService.js';
import { MessageType } from './constants.js';
import { DataLoadServiceI, SocketI } from './types.js';

export class DataLoadService extends AbstractDataLoadService implements DataLoadServiceI {
  /**
   * @private
   *
   * Active WebSocket connection instance
   */
  socket: SocketI;

  /**
   * @private
   *
   * WebSocket initialization delay promise
   */
  initPromise?: Promise<void> = undefined;

  /**
   *
   * @private
   *
   * WebSocket initialization ready flag
   */
  isInitInProgress = false;

  /**
   *
   * @private
   *
   * onMessage remove listeners callback
   */
  onMessageCancel?: Function = undefined;

  /**
   * @private
   *
   * Incremented by destroy, so that a load queued before it does not send its query afterwards
   */
  protected loadGeneration = 0;

  constructor(socket?: SocketI, events?: EventEmitter) {
    super(events);

    if (!socket) {
      throw new Error(`DataLoadService "socket" not defined.`);
    }
    this.socket = socket;

    this.socket.on('error', this.onSocketError);
    this.socket.on('disconnect', this.onSocketDisconnect);

    this.on(MessageType.ERROR, (data) => {
      const errorMsg = JSON.stringify(data, null, 4);
      if (process.env.NODE_ENV !== 'production') {
        // eslint-disable-next-line no-console
        console.warn(`DataLoadService error message: \n${errorMsg}`);
      }
    });
  }

  destroy() {
    super.destroy();
    this.loadGeneration += 1;
    if (this.onMessageCancel) {
      this.onMessageCancel();
      this.onMessageCancel = undefined;
    }
    // removed because of duplication of cancel-query request
    // this.cancelQuery();
    this.socket.off('error', this.onSocketError);
    this.socket.off('disconnect', this.onSocketDisconnect);
  }

  /**
   * Return copy of load service
   *
   * @returns {DataLoadService} - cloned instance
   */
  clone(): DataLoadServiceI {
    const data = cloneObject(this.data);
    // restore empty headers object
    if (!data[MessageType.HEADERS]) {
      data[MessageType.HEADERS] = [{}];
    }
    const instance = new DataLoadService(this.socket);
    instance.data = data;
    instance.jaql = this.jaql;
    instance.isFinishEventReceived = this.isFinishEventReceived;
    instance.isSingleBranchTree = this.isSingleBranchTree;
    instance.loadedItemsCount = this.loadedItemsCount;
    instance.totalItemsCount = this.totalItemsCount;
    instance.isLimited = this.isLimited;
    return instance;
  }

  /**
   * Start data loading from the server
   *
   * @returns {void}
   * @private
   */
  loadFromServer() {
    const generation = this.loadGeneration;
    // eslint-disable-next-line promise/catch-or-return
    this.waitForSocketReady().then(() => {
      // The service was destroyed while waiting for the socket
      if (generation !== this.loadGeneration) {
        return;
      }
      if (this.onMessageCancel) {
        this.onMessageCancel();
      }

      this.onMessageCancel = this.socket.onMessage(undefined, undefined, (type, data) => {
        this.notifyAboutDataChunk(type, data);
      });

      this.socket.send('pivot', this.jaql);
    });
  }

  /**
   * Method for canceling the processing of query already sent
   *
   * @returns {Promise<void>} - waiting promise
   */
  cancelQuery(): Promise<void> {
    const queryGuid = this.jaql?.queryGuid;
    // Nothing to cancel without a guid or once the server finished the query. A query destroyed
    // before the socket was ready still gets a cancel here, although its `pivot` was never sent.
    if (!queryGuid || !this.isCancelQueryNeeded()) {
      return Promise.resolve();
    }
    // eslint-disable-next-line promise/always-return
    return this.waitForSocketReady().then(() => {
      this.socket.send('pivot/cancel-query', { queryGuid });
    });
  }

  /**
   *  Wait for socket connection
   *
   * @returns {Promise<void>} - wait promise
   * @private
   */
  waitForSocketReady(): Promise<void> {
    if (this.socket.isReady()) {
      return Promise.resolve();
    }
    if (this.isInitInProgress && this.initPromise) {
      return this.initPromise;
    }
    this.isInitInProgress = true;
    this.initPromise = new Promise((resolve, reject) => {
      this.socket.on('open', () => {
        if (this.socket && this.socket.isReady()) {
          resolve();
        } else {
          reject(new Error('Can not open WebSocket connection'));
        }
      });
    });
    return this.initPromise;
  }

  onSocketError = (error: Error) => {
    this.emit('error', {
      error: true,
      type: 500,
      details: `Socket error: ${error.message}`,
    });
  };

  onSocketDisconnect = () => {
    this.emit('error', {
      error: true,
      type: 500,
      details: 'Socket disconnected',
    });
  };
}

export default DataLoadService;
