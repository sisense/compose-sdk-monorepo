import { FakePivotSocket } from '../__test-helpers__/fake-pivot-socket.js';
import { createTestJaql, delay } from '../__test-helpers__/testUtils.js';
import { MessageType } from '../data-load/constants.js';
import { SisenseDataLoadService } from '../data-load/SisenseDataLoadService.js';
import { TreeNode } from '../tree-structure/types.js';
import treeNode from '../tree-structure/utils/treeNode.js';
import { DataService, DataServiceOptions, EVENT_PROGRESS_ERROR } from './DataService.js';

const noThrottle: DataServiceOptions['throttle'] = (fn: Function) =>
  Object.assign((...args: unknown[]) => fn(...args), { cancel: () => {} });

const rowsTree = (length: number, first = 0): TreeNode => {
  const rows = Array.from(Array(length)).map((_, index) =>
    treeNode.create(`row-${first + index}`, undefined, undefined, first + index),
  );
  const root = treeNode.create('parent', rows);
  root.size = length;
  return root;
};

/** How a promise has settled after the pending socket work ran: 'resolved', 'rejected' or 'pending'. */
const settlementOf = (promise: Promise<unknown>): Promise<string> =>
  Promise.race([
    promise.then(
      () => 'resolved',
      () => 'rejected',
    ),
    delay(20).then(() => 'pending'),
  ]);

const RESEND_AFTER_ROWS_ERROR =
  'Socket disconnected after part of the pivot data arrived; the query cannot be resent.';

const queryGuidOf = (socket: FakePivotSocket, index: number): string =>
  (socket.sent.filter(({ event }) => event === 'pivot')[index].payload as { queryGuid: string })
    .queryGuid;

describe('DataService over a socket that reconnects', () => {
  let socket: FakePivotSocket;
  let loadService: SisenseDataLoadService;
  let dataService: DataService;

  const reconnect = async () => {
    socket.emitSocketEvent('disconnect');
    socket.emitSocketEvent('register');
    await delay();
  };
  const pivotQueriesSent = () => socket.sentEvents().filter((event) => event === 'pivot');
  const rowValues = () =>
    dataService.rowsTreeService
      ?.getLastLevelNodes()
      .map((node) => node.value)
      .filter((value) => value !== undefined);
  const rowNames = (length: number) => Array.from(Array(length)).map((_, index) => `row-${index}`);

  beforeEach(() => {
    socket = new FakePivotSocket();
    loadService = new SisenseDataLoadService(socket);
    dataService = new DataService(loadService, undefined, {
      throttle: noThrottle,
      throttleTime: 0,
    });
  });

  afterEach(() => {
    dataService.destroy();
  });

  it('fails the load and its load-all when rows arrived before the first page rendered', async () => {
    const firstPage = settlementOf(dataService.loadData(createTestJaql(), { pageSize: 100 }));
    const allData = settlementOf(dataService.loadAllData());
    await delay();
    socket.serverPush(MessageType.DATA, queryGuidOf(socket, 0), { data: rowsTree(5) });
    socket.serverPush(MessageType.DATA, queryGuidOf(socket, 0), { data: rowsTree(2, 5) });
    await delay();

    await reconnect();

    expect(pivotQueriesSent()).toHaveLength(1);
    expect(await firstPage).toBe('rejected');
    expect(await allData).toBe('rejected');
    expect(loadService.data?.[MessageType.DATA]).toHaveLength(2);
    // The rows were still filling the first page, so none of them reached the pivot.
    expect(dataService.rowsTreeService).toBeUndefined();
  });

  it('keeps a rendered first page, reports the error and fails the load-all', async () => {
    const progressErrors: unknown[] = [];
    dataService.on(EVENT_PROGRESS_ERROR, (error: unknown) => progressErrors.push(error));
    const firstPage = dataService.loadData(createTestJaql(), { pageSize: 3 });
    await delay();
    socket.serverPush(MessageType.DATA, queryGuidOf(socket, 0), { data: rowsTree(5) });
    // A chunk is handled once the next one starts.
    socket.serverPush(MessageType.DATA, queryGuidOf(socket, 0), { data: rowsTree(2, 5) });
    const { rowsTreeService: pageRows } = await firstPage;
    const pageRowValues = () => pageRows?.getLastLevelNodes().map((node) => node.value);
    const renderedRows = pageRowValues();
    const allData = settlementOf(dataService.loadAllData());

    await reconnect();

    expect(pivotQueriesSent()).toHaveLength(1);
    expect(await allData).toBe('rejected');
    expect(progressErrors).toEqual([expect.objectContaining({ details: RESEND_AFTER_ROWS_ERROR })]);
    expect(loadService.data?.[MessageType.DATA]).toHaveLength(2);
    expect(pageRowValues()).toEqual(renderedRows);
    expect(rowValues()).toEqual(rowNames(5));
  });

  it('shows each row once when the query is resent before rows arrived', async () => {
    const load = dataService.loadData(createTestJaql(), { pageSize: 100 });
    await delay();

    await reconnect();
    const resentGuid = queryGuidOf(socket, 1);
    socket.serverPush(MessageType.DATA, resentGuid, { data: rowsTree(10) });
    socket.serverPush(MessageType.DATA, resentGuid, {});
    socket.serverPush(MessageType.DATA_FINISH, resentGuid, { rowsCount: 10 });

    await load;
    expect(loadService.data?.[MessageType.DATA]).toHaveLength(2);
    expect(rowValues()).toEqual(rowNames(10));
  });
});
