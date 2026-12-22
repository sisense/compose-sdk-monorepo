import { createTestJaql, createTypedPanels } from '../../__test-helpers__/testUtils.js';
import { PanelType } from '../../data-handling/constants.js';
import { DataService } from '../../data-handling/DataService.js';
import { SisenseDataLoadService } from '../SisenseDataLoadService.js';
import { PivotQueryMessage, PivotQueryTransport } from '../types.js';
import { TransportSocket } from './TransportSocket.js';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Records what a data load service would receive for one query guid. */
function listen(socket: TransportSocket, queryGuid: string) {
  const received: Array<[string, unknown]> = [];
  for (const type of ['headers', 'data', 'error', 'finish']) {
    socket.onMessage(type, queryGuid, (t, data) => received.push([t, data]));
  }
  return received;
}

const jaql = (queryGuid: string) => ({ queryGuid, metadata: [] });

describe('TransportSocket', () => {
  it('is always ready', () => {
    expect(new TransportSocket({ runQuery: async () => undefined }).isReady()).toBe(true);
  });

  it('hands the transport events to the handlers of their query, after send returns', async () => {
    const transport: PivotQueryTransport = {
      runQuery: async (request, { onMessage }) => {
        onMessage({ type: 'headers', data: { columns: 1 } });
        onMessage({ type: 'data', data: { data: [1] } });
        onMessage({ type: 'finish', data: '' });
      },
    };
    const socket = new TransportSocket(transport);
    const received = listen(socket, 'q1');
    const other = listen(socket, 'q2');

    socket.send('pivot', jaql('q1'));
    expect(received).toEqual([]);
    await flush();

    expect(received).toEqual([
      ['headers', { columns: 1 }],
      ['data', { data: [1] }],
      ['finish', ''],
    ]);
    expect(other).toEqual([]);
  });

  it('passes the query and aborts it on pivot/cancel-query, dropping later events', async () => {
    let seen: { queryGuid: string } | undefined;
    let signal: AbortSignal | undefined;
    let push: ((message: PivotQueryMessage) => void) | undefined;
    const transport: PivotQueryTransport = {
      runQuery: (request, options) => {
        seen = request;
        signal = options.signal;
        push = options.onMessage;
        return new Promise<void>(() => undefined);
      },
    };
    const socket = new TransportSocket(transport);
    const received = listen(socket, 'q1');

    socket.send('pivot', jaql('q1'));
    await flush();
    expect(seen?.queryGuid).toBe('q1');

    socket.send('pivot/cancel-query', { queryGuid: 'q1' });
    expect(signal?.aborted).toBe(true);
    push?.({ type: 'data', data: {} });
    await flush();
    expect(received).toEqual([]);
  });

  it('aborts a running query when the same queryGuid is sent again, and delivers only the new run', async () => {
    const runs: Array<{ signal: AbortSignal; push: (message: PivotQueryMessage) => void }> = [];
    const socket = new TransportSocket({
      runQuery: (_request, options) => {
        runs.push({ signal: options.signal, push: options.onMessage });
        return new Promise<void>(() => undefined);
      },
    });
    const received = listen(socket, 'g');

    socket.send('pivot', jaql('g'));
    await flush();
    socket.send('pivot', jaql('g'));
    await flush();

    expect(runs).toHaveLength(2);
    expect(runs[0].signal.aborted).toBe(true);
    expect(runs[1].signal.aborted).toBe(false);
    runs[0].push({ type: 'data', data: { from: 'first' } });
    runs[1].push({ type: 'data', data: { from: 'second' } });
    expect(received).toEqual([['data', { from: 'second' }]]);

    socket.send('pivot/cancel-query', { queryGuid: 'g' });
    expect(runs[1].signal.aborted).toBe(true);
  });

  it('turns a rejected transport into an error carrying the error itself, and a finish', async () => {
    const refusal = Object.assign(new Error('host refused'), { httpStatus: 403 });
    const socket = new TransportSocket({
      runQuery: async () => {
        throw refusal;
      },
    });
    const received = listen(socket, 'q1');

    socket.send('pivot', jaql('q1'));
    await flush();

    expect(received).toEqual([
      ['error', { error: refusal }],
      ['finish', ''],
    ]);
    expect((received[0][1] as { error: unknown }).error).toBe(refusal);
  });

  it('still delivers finish when the error handler throws, and logs it with the query', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    try {
      const socket = new TransportSocket({
        runQuery: async () => {
          throw new Error('host refused');
        },
      });
      const received: string[] = [];
      socket.onMessage('error', 'q1', () => {
        received.push('error');
        throw new Error('handler broke');
      });
      socket.onMessage('finish', 'q1', () => received.push('finish'));

      socket.send('pivot', jaql('q1'));
      await flush();
      await flush();

      expect(received).toEqual(['error', 'finish']);
      // the kind of the error only, not the error itself
      expect(consoleError.mock.calls).toEqual([
        ['A handler of the pivot error event failed (query q1): Error'],
      ]);
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandled);
      consoleError.mockRestore();
    }
  });

  it('logs a throwing finish handler instead of leaving the rejection unhandled', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    try {
      const socket = new TransportSocket({ runQuery: async () => {} });
      socket.onMessage('finish', 'q2', () => {
        throw new Error('handler broke');
      });

      socket.send('pivot', jaql('q2'));
      await flush();
      await flush();

      expect(consoleError.mock.calls).toEqual([
        ['A handler of the pivot finish event failed (query q2): Error'],
      ]);
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandled);
      consoleError.mockRestore();
    }
  });

  it('turns a transport rejected with a non-error into an Error', async () => {
    const socket = new TransportSocket({
      runQuery: () => Promise.reject('host refused'),
    });
    const received = listen(socket, 'q1');

    socket.send('pivot', jaql('q1'));
    await flush();

    expect(received[0]).toEqual(['error', { error: new Error('host refused') }]);
  });

  it('still ends the query when the transport rejects with a value that has no text', async () => {
    const socket = new TransportSocket({
      runQuery: () => Promise.reject(Object.create(null)),
    });
    const received = listen(socket, 'q1');

    socket.send('pivot', jaql('q1'));
    await flush();

    expect(received).toEqual([
      ['error', { error: new Error('The pivot query failed.') }],
      ['finish', ''],
    ]);
  });

  it('ends a query that resolved without finish, keeping the service error', async () => {
    const withoutError = new TransportSocket({
      runQuery: async (request, { onMessage }) => onMessage({ type: 'headers', data: {} }),
    });
    const quiet = listen(withoutError, 'q1');
    withoutError.send('pivot', jaql('q1'));
    await flush();
    expect(quiet.map(([type]) => type)).toEqual(['headers', 'error', 'finish']);

    const serviceError = { error: { message: 'query failed' } };
    const withError = new TransportSocket({
      runQuery: async (request, { onMessage }) => onMessage({ type: 'error', data: serviceError }),
    });
    const failed = listen(withError, 'q2');
    withError.send('pivot', jaql('q2'));
    await flush();
    expect(failed).toEqual([
      ['error', serviceError],
      ['finish', ''],
    ]);
  });

  it('ignores events after finish', async () => {
    const socket = new TransportSocket({
      runQuery: async (request, { onMessage }) => {
        onMessage({ type: 'finish', data: '' });
        onMessage({ type: 'data', data: {} });
      },
    });
    const received = listen(socket, 'q1');
    socket.send('pivot', jaql('q1'));
    await flush();
    expect(received).toEqual([['finish', '']]);
  });
});

describe('TransportSocket under the data service', () => {
  const loadThrough = (transport: PivotQueryTransport) =>
    new DataService(new SisenseDataLoadService(new TransportSocket(transport))).loadData(
      createTestJaql(
        createTypedPanels(PanelType.ROWS, 1),
        undefined,
        createTypedPanels(PanelType.MEASURES, 1),
        undefined,
        { queryGuid: 'q1' },
      ),
      { pageSize: 25, isPaginated: true },
    );

  it('fails the load with the very error the transport rejected with', async () => {
    const refusal = Object.assign(new Error('host refused'), { httpStatus: 404 });

    const error: unknown = await loadThrough({
      runQuery: async () => {
        throw refusal;
      },
    }).catch((thrown: unknown) => thrown);

    // the pivot table throws it to its error boundary, where the application reads its fields
    expect(error).toBe(refusal);
  });

  it("fails the load with the text of the service's error event", async () => {
    const error: unknown = await loadThrough({
      runQuery: async (request, { onMessage }) => {
        onMessage({ type: 'error', data: { error: { message: 'query timed out' } } });
        onMessage({ type: 'finish', data: '' });
      },
    }).catch((thrown: unknown) => thrown);

    expect(error).toEqual({ message: 'query timed out' });
  });
});
