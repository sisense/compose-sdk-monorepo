import EventEmitter from 'events';

import { createTestJaql } from '../__test-helpers__/testUtils.js';
import { MessageType } from './constants.js';
import { SisenseDataLoadService } from './SisenseDataLoadService.js';
import type { SocketI } from './types.js';

type Callback = (type: string, data: unknown) => void;

/** A socket whose readiness can drop and come back, recording the pivot queries it sends. */
class ReconnectingSocket implements SocketI {
  ready = true;

  readonly pivotPayloads: Array<{ queryGuid?: string }> = [];

  readonly cancelledGuids: Array<string | undefined> = [];

  private readonly events = new EventEmitter();

  private readonly handlers = new Map<string, Set<Callback>>();

  isReady(): boolean {
    return this.ready;
  }

  on(event: string, cb: (...args: any[]) => void): void {
    this.events.on(event, cb);
  }

  off(event: string, cb: (...args: any[]) => void): void {
    this.events.off(event, cb);
  }

  send(event: string, payload?: { queryGuid?: string }): void {
    if (event === 'pivot' && payload) {
      this.pivotPayloads.push(payload);
    }
    if (event === 'pivot/cancel-query') {
      this.cancelledGuids.push(payload?.queryGuid);
    }
  }

  onMessage(type: string | undefined, subType: string | undefined, callback: Callback) {
    const key = `${type ?? ''}-${subType ?? ''}`;
    const bucket = this.handlers.get(key) ?? new Set<Callback>();
    bucket.add(callback);
    this.handlers.set(key, bucket);
    return () => {
      this.handlers.get(key)?.delete(callback);
    };
  }

  trigger(): void {}

  serverPush(type: string, queryGuid: string, data: unknown): void {
    this.handlers.get(`${type}-${queryGuid}`)?.forEach((callback) => callback(type, data));
  }

  finish(queryGuid: string, chunk: unknown = 1): void {
    this.serverPush(MessageType.DATA, queryGuid, { chunk });
    this.serverPush(MessageType.DATA_FINISH, queryGuid, { rowsCount: 0 });
    this.serverPush(MessageType.FINISH, queryGuid, {});
  }

  register(): void {
    this.ready = true;
    this.events.emit('register');
  }

  reconnect(): void {
    this.disconnect();
    this.register();
  }

  disconnect(): void {
    this.ready = false;
    this.events.emit('disconnect');
  }

  /** The server registers the socket again but has not emitted `listen` yet. */
  registerBeforeListen(): void {
    this.events.emit('register');
  }

  /** The server emits `listen`: the socket is ready, which the service learns by polling. */
  listen(): void {
    this.ready = true;
  }
}

/** Long enough for the service's readiness poll (every 1 ms below) to see a ready socket. */
const waitForReadinessPoll = () => new Promise((resolve) => setTimeout(resolve, 20));

const waitForSocketTasks = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('SisenseDataLoadService after a socket reconnect', () => {
  let socket: ReconnectingSocket;
  let service: SisenseDataLoadService;

  beforeEach(() => {
    socket = new ReconnectingSocket();
    service = new SisenseDataLoadService(socket);
  });

  afterEach(() => {
    service.destroy();
  });

  it('resends the query under a new queryGuid and resolves with what the resent query sent only', async () => {
    let isSettled = false;
    const load = service.load(createTestJaql()).finally(() => {
      isSettled = true;
    });
    await waitForSocketTasks();
    expect(socket.pivotPayloads).toHaveLength(1);
    const [{ queryGuid: firstGuid }] = socket.pivotPayloads;
    // Rows of the first query would end the load instead (see below); metadata does not.
    socket.serverPush(MessageType.METADATA, firstGuid as string, { from: 'first query' });

    socket.reconnect();
    await waitForSocketTasks();
    expect(socket.pivotPayloads).toHaveLength(2);
    const secondGuid = socket.pivotPayloads[1].queryGuid as string;
    expect(secondGuid).toEqual(expect.any(String));
    expect(secondGuid).not.toBe(firstGuid);
    expect(service.jaql?.queryGuid).toBe(secondGuid);

    socket.finish(firstGuid as string, 'first query');
    await waitForSocketTasks();
    expect(isSettled).toBe(false);

    socket.serverPush(MessageType.METADATA, secondGuid, { from: 'resent query' });
    socket.finish(secondGuid, 'resent query');
    expect(await load).toEqual({
      [MessageType.METADATA]: [{ from: 'resent query' }],
      [MessageType.DATA]: [{ chunk: 'resent query' }],
      [MessageType.DATA_FINISH]: [{ rowsCount: 0 }],
      [MessageType.FINISH]: [{}],
    });
  });

  it('fails the load once the query was resent the maximum number of times', async () => {
    const failure = service.load(createTestJaql()).then(
      () => undefined,
      (error: unknown) => error,
    );
    await waitForSocketTasks();

    socket.reconnect();
    await waitForSocketTasks();
    socket.reconnect();
    await waitForSocketTasks();
    socket.reconnect();
    await waitForSocketTasks();

    expect(socket.pivotPayloads).toHaveLength(3);
    expect(await failure).toMatchObject({
      details: expect.stringContaining('max retries exceeded'),
    });
  });

  it('sends the query once when the socket registers without a disconnect', async () => {
    service.load(createTestJaql()).catch(() => {
      // left pending on purpose
    });
    await waitForSocketTasks();

    socket.register();
    await waitForSocketTasks();

    expect(socket.pivotPayloads).toHaveLength(1);
  });

  it('resends nothing after the service is destroyed', async () => {
    service.load(createTestJaql()).catch(() => {
      // destroyed loads never settle; not under test here
    });
    await waitForSocketTasks();

    service.destroy();
    socket.reconnect();
    await waitForSocketTasks();

    expect(socket.pivotPayloads).toHaveLength(1);
  });

  describe('when the socket registers again before it listens', () => {
    beforeEach(() => {
      service.destroy();
      service = new SisenseDataLoadService(socket, undefined, { socketRegisterCheckInterval: 1 });
    });

    it('forgets a disconnect from before the first send once the query is sent', async () => {
      socket.ready = false;
      service.load(createTestJaql()).catch(() => {
        // left pending on purpose
      });
      socket.disconnect();
      socket.registerBeforeListen();
      socket.listen();
      await waitForReadinessPoll();
      expect(socket.pivotPayloads).toHaveLength(1);

      socket.register();
      await waitForSocketTasks();
      expect(socket.pivotPayloads).toHaveLength(1);

      // A disconnect after the send still resends.
      socket.reconnect();
      await waitForSocketTasks();
      expect(socket.pivotPayloads).toHaveLength(2);
    });

    it('counts only resends it sent, and sends one for several pending registrations', async () => {
      let isSettled = false;
      const load = service.load(createTestJaql()).finally(() => {
        isSettled = true;
      });
      await waitForSocketTasks();
      expect(socket.pivotPayloads).toHaveLength(1);

      for (let cycle = 0; cycle < 3; cycle += 1) {
        socket.disconnect();
        socket.registerBeforeListen();
        await waitForSocketTasks();
      }
      expect(isSettled).toBe(false);

      socket.listen();
      await waitForReadinessPoll();
      expect(socket.pivotPayloads).toHaveLength(2);
      expect(isSettled).toBe(false);

      socket.finish(socket.pivotPayloads[1].queryGuid as string);
      await expect(load).resolves.toBeDefined();
    });

    it('still sends a cancel that waited for the socket when the resend waits too', async () => {
      service.load(createTestJaql()).catch(() => {
        // left pending on purpose
      });
      await waitForSocketTasks();
      const [{ queryGuid }] = socket.pivotPayloads;

      socket.disconnect();
      let isCancelled = false;
      const cancel = service.cancelQuery().then(() => {
        isCancelled = true;
      });
      socket.registerBeforeListen();
      socket.listen();
      await waitForReadinessPoll();

      expect(isCancelled).toBe(true);
      expect(socket.cancelledGuids).toEqual([queryGuid]);
      // The resend that waited beside it goes out too.
      expect(socket.pivotPayloads).toHaveLength(2);
      await cancel;
    });
  });

  it('fails instead of resending once rows of the query arrived', async () => {
    const failure = service.load(createTestJaql()).then(
      () => undefined,
      (error: unknown) => error,
    );
    await waitForSocketTasks();
    const [{ queryGuid }] = socket.pivotPayloads;
    socket.serverPush(MessageType.DATA, queryGuid as string, { data: ['row'] });

    socket.reconnect();
    await waitForSocketTasks();

    expect(socket.pivotPayloads).toHaveLength(1);
    expect(await failure).toEqual({
      error: true,
      type: 500,
      details:
        'Socket disconnected after part of the pivot data arrived; the query cannot be resent.',
    });
  });

  it('starts each load with no rows, so a load that replaced one with rows is resent', async () => {
    service.load(createTestJaql()).catch(() => {
      // replaced below, never settles
    });
    await waitForSocketTasks();
    const [{ queryGuid }] = socket.pivotPayloads;
    socket.serverPush(MessageType.DATA, queryGuid as string, { data: ['row'] });

    // Without its cache, the next load goes to the server again.
    service.clear();
    service.load(createTestJaql()).catch(() => {
      // left pending on purpose
    });
    await waitForSocketTasks();
    socket.reconnect();
    await waitForSocketTasks();

    expect(socket.pivotPayloads).toHaveLength(3);
  });

  it('judges each resent query by its own rows', async () => {
    const failure = service.load(createTestJaql()).then(
      () => undefined,
      (error: unknown) => error,
    );
    await waitForSocketTasks();

    socket.reconnect();
    await waitForSocketTasks();
    socket.serverPush(MessageType.DATA, socket.pivotPayloads[1].queryGuid as string, {
      data: ['row'],
    });
    socket.reconnect();
    await waitForSocketTasks();

    expect(socket.pivotPayloads).toHaveLength(2);
    expect(await failure).toMatchObject({
      details: expect.stringContaining('part of the pivot data arrived'),
    });
  });

  it('sends one query for loads started before the socket is ready', async () => {
    service.destroy();
    service = new SisenseDataLoadService(socket, undefined, { socketRegisterCheckInterval: 1 });
    socket.ready = false;
    const ignorePending = () => {
      // left pending on purpose
    };
    service.load(createTestJaql()).catch(ignorePending);
    service.load(createTestJaql()).catch(ignorePending);

    socket.listen();
    await waitForReadinessPoll();

    expect(socket.pivotPayloads).toHaveLength(1);
  });

  it('fails as soon as the socket drops once rows arrived, without waiting for a reconnect', async () => {
    const failure = service.load(createTestJaql()).then(
      () => undefined,
      (error: unknown) => error,
    );
    await waitForSocketTasks();
    const [{ queryGuid }] = socket.pivotPayloads;
    socket.serverPush(MessageType.DATA, queryGuid as string, { data: ['row'] });

    socket.disconnect();

    expect(await Promise.race([failure, waitForReadinessPoll().then(() => 'pending')])).toEqual({
      error: true,
      type: 500,
      details:
        'Socket disconnected after part of the pivot data arrived; the query cannot be resent.',
    });
  });

  it('resends a query whose DATA messages carried no rows', async () => {
    let isFailed = false;
    service.load(createTestJaql()).catch(() => {
      isFailed = true;
    });
    await waitForSocketTasks();
    const [{ queryGuid }] = socket.pivotPayloads;
    socket.serverPush(MessageType.DATA, queryGuid as string, { data: [] });
    socket.serverPush(MessageType.DATA, queryGuid as string, {});

    socket.reconnect();
    await waitForSocketTasks();

    expect(isFailed).toBe(false);
    expect(socket.pivotPayloads).toHaveLength(2);
  });

  describe('when rows arrive while a query waits for the socket', () => {
    beforeEach(() => {
      service.destroy();
      service = new SisenseDataLoadService(socket, undefined, { socketRegisterCheckInterval: 1 });
    });

    it('fails instead of resending when rows of the dropped query arrive before the resend', async () => {
      const failure = service.load(createTestJaql()).then(
        () => undefined,
        (error: unknown) => error,
      );
      await waitForSocketTasks();
      const [{ queryGuid }] = socket.pivotPayloads;

      socket.disconnect();
      socket.registerBeforeListen();
      socket.serverPush(MessageType.DATA, queryGuid as string, { data: ['row'] });
      socket.listen();
      await waitForReadinessPoll();

      expect(socket.pivotPayloads).toHaveLength(1);
      expect(await failure).toMatchObject({
        details: expect.stringContaining('part of the pivot data arrived'),
      });
    });

    it('ignores rows of a load that a newer load replaced', async () => {
      service.load(createTestJaql()).catch(() => {
        // replaced below, never settles
      });
      await waitForSocketTasks();
      const [{ queryGuid: replacedGuid }] = socket.pivotPayloads;

      // The newer load waits for the socket while the replaced query still streams.
      socket.ready = false;
      service.clear();
      let isFailed = false;
      const load = service.load(createTestJaql()).catch(() => {
        isFailed = true;
      });
      socket.serverPush(MessageType.DATA, replacedGuid as string, { data: ['replaced row'] });
      socket.listen();
      await waitForReadinessPoll();
      expect(socket.pivotPayloads).toHaveLength(2);

      socket.reconnect();
      await waitForReadinessPoll();
      expect(isFailed).toBe(false);
      expect(socket.pivotPayloads).toHaveLength(3);

      const resentGuid = socket.pivotPayloads[2].queryGuid as string;
      socket.finish(resentGuid);
      expect(await load).toEqual(
        expect.not.objectContaining({
          [MessageType.DATA]: expect.arrayContaining([{ data: ['replaced row'] }]),
        }),
      );
    });
  });
});
