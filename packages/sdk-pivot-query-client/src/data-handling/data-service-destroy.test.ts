import { describe, expect, it } from 'vitest';

import { FakePivotSocket } from '../__test-helpers__/fake-pivot-socket.js';
import { createTestJaql, createTypedPanels } from '../__test-helpers__/testUtils.js';
import { MessageType } from '../data-load/constants.js';
import { SisenseDataLoadService } from '../data-load/SisenseDataLoadService.js';
import type { JaqlRequest } from '../data-load/types.js';
import { LoadingCanceledError } from '../errors/index.js';
import { PanelType } from './constants.js';
import { DataService } from './DataService.js';

const createJaql = (queryGuid: string): JaqlRequest =>
  createTestJaql(
    createTypedPanels(PanelType.ROWS, 1),
    undefined,
    createTypedPanels(PanelType.MEASURES, 1),
    undefined,
    {
      queryGuid,
    },
  );

const waitForSocketTasks = () => new Promise((resolve) => setTimeout(resolve, 0));

const startQuery = async (socket: FakePivotSocket, queryGuid: string) => {
  const loadService = new SisenseDataLoadService(socket);
  const dataService = new DataService(loadService);
  dataService.loadData(createJaql(queryGuid), { pageSize: 25, isPaginated: true }).catch(() => {
    // superseded loads reject with LoadingCanceledError or never resolve; not under test here
  });
  await waitForSocketTasks();
  return { dataService, loadService };
};

describe('DataService.destroy', () => {
  it('cancels the in-flight query on the server when the data service is replaced', async () => {
    const socket = new FakePivotSocket();
    const { dataService } = await startQuery(socket, 'guid-A');
    socket.serverPush(MessageType.HEADERS, 'guid-A', { children: [], index: 0 });

    dataService.destroy();
    await startQuery(socket, 'guid-B');

    expect(socket.sent).toEqual([
      { event: 'pivot', payload: expect.objectContaining({ queryGuid: 'guid-A' }) },
      { event: 'pivot/cancel-query', payload: { queryGuid: 'guid-A' } },
      { event: 'pivot', payload: expect.objectContaining({ queryGuid: 'guid-B' }) },
    ]);
  });

  it('releases the socket listeners of the destroyed query and ignores its late chunks', async () => {
    const socket = new FakePivotSocket();
    const { dataService, loadService } = await startQuery(socket, 'guid-A');
    expect(socket.listenerCount('guid-A')).toBeGreaterThan(0);

    dataService.destroy();
    socket.serverPush(MessageType.DATA, 'guid-A', { value: 'data', data: [] });

    expect(socket.listenerCount('guid-A')).toBe(0);
    expect(loadService.data).toBeUndefined();
  });

  it('does not send a cancel request for a query the server already finished', async () => {
    const socket = new FakePivotSocket();
    const { dataService } = await startQuery(socket, 'guid-A');
    socket.serverPush(MessageType.FINISH, 'guid-A', '');

    dataService.destroy();
    await waitForSocketTasks();

    expect(socket.sentEvents()).toEqual(['pivot']);
  });

  it('does not send a cancel request once the server delivered all data', async () => {
    const socket = new FakePivotSocket();
    const { dataService } = await startQuery(socket, 'guid-A');
    socket.serverPush(MessageType.DATA_FINISH, 'guid-A', { rowsCount: 0 });

    dataService.destroy();
    await waitForSocketTasks();

    expect(socket.sentEvents()).toEqual(['pivot']);
  });

  it('settles a pending load with LoadingCanceledError when the data service is destroyed', async () => {
    const socket = new FakePivotSocket();
    const dataService = new DataService(new SisenseDataLoadService(socket));
    const loadPromise = dataService.loadData(createJaql('guid-A'), {
      pageSize: 25,
      isPaginated: true,
    });
    await waitForSocketTasks();

    dataService.destroy();

    await expect(loadPromise).rejects.toBeInstanceOf(LoadingCanceledError);
  });

  it('cancels a query sent without a queryGuid by the guid generated for it', async () => {
    const socket = new FakePivotSocket();
    const dataService = new DataService(new SisenseDataLoadService(socket));
    const { queryGuid: _omitted, ...jaqlWithoutGuid } = createJaql('unused');
    dataService.loadData(jaqlWithoutGuid, { pageSize: 25, isPaginated: true }).catch(() => {
      // the load is cancelled by destroy; not under test here
    });
    await waitForSocketTasks();
    const sentGuid = (socket.sent[0].payload as JaqlRequest).queryGuid;

    dataService.destroy();
    await waitForSocketTasks();

    expect(sentGuid).toEqual(expect.any(String));
    expect(socket.sent[1]).toEqual({
      event: 'pivot/cancel-query',
      payload: { queryGuid: sentGuid },
    });
  });

  it('does not send a query whose data service is destroyed before the socket is ready', async () => {
    const socket = new FakePivotSocket();
    const loadService = new SisenseDataLoadService(socket);
    const dataService = new DataService(loadService);
    const { queryGuid: _omitted, ...jaqlWithoutGuid } = createJaql('unused');
    dataService.loadData(jaqlWithoutGuid, { pageSize: 25, isPaginated: true }).catch(() => {
      // the load is cancelled by destroy; not under test here
    });

    dataService.destroy();
    await waitForSocketTasks();

    expect(socket.sentEvents()).not.toContain('pivot');
    expect(loadService.onMessageCancels).toEqual([]);
  });

  it('does not send a cancel request when no query was sent', async () => {
    const socket = new FakePivotSocket();
    const dataService = new DataService(new SisenseDataLoadService(socket));

    dataService.destroy();
    await waitForSocketTasks();

    expect(socket.sent).toEqual([]);
  });
});
