/* eslint-disable @typescript-eslint/ban-types */
import EventEmitter from 'events';
import { v4 as uuid } from 'uuid';

import { MessageType } from './constants.js';
import { DataLoadService } from './DataLoadService.js';
import { DataLoadServiceI, SocketI } from './types.js';

type Options = {
  socketRegisterCheckInterval?: number;
};

/**
 * Initiate single socket connection and creates new PivotDataSource for each JAQL request
 */
export class SisenseDataLoadService extends DataLoadService implements DataLoadServiceI {
  /**
   * @private
   */
  options: Options;

  /**
   * @private
   */
  registrationWaitTimer?: NodeJS.Timeout;

  /**
   * @private
   *
   * onMessage remove listeners callback
   */
  onMessageCancels: Array<Function | undefined> = [];

  constructor(socket?: SocketI, events?: EventEmitter, options: Options = {}) {
    super(socket, events);
    this.options = options;
  }

  destroy() {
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
   * Start data loading from the server
   *
   * @returns {void}
   * @private
   */
  loadFromServer() {
    const generation = this.loadGeneration;
    // eslint-disable-next-line promise/catch-or-return
    this.waitForSocketReady().then(() => {
      // The service was destroyed while waiting for the socket: send nothing and register no listeners
      if (generation !== this.loadGeneration) {
        return;
      }
      const queryJaql = {
        queryGuid: uuid(),
        ...this.jaql,
      };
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

      Object.values(MessageType).forEach((mType) => {
        // TODO: misnomer??? It should be onMessageHandle
        const onMessageCancel = this.socket.onMessage(mType, queryGuid, (type, data) => {
          this.notifyAboutDataChunk(type, data);
        });
        this.onMessageCancels.push(onMessageCancel);
      });
      this.socket.send('pivot', queryJaql);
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

    return new Promise<void>((resolve) => {
      const { socketRegisterCheckInterval = 100 } = this.options;
      if (this.registrationWaitTimer) {
        clearInterval(this.registrationWaitTimer);
      }

      const checkSocketReady = () => {
        if (this.socket.isReady()) {
          clearInterval(this.registrationWaitTimer);
          resolve();
        }
      };

      this.registrationWaitTimer = setInterval(checkSocketReady, socketRegisterCheckInterval);
    });
  }
}

export default SisenseDataLoadService;
