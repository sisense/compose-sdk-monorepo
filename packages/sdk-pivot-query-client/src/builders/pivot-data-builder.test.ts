import { EMPTY_PIVOT_QUERY_RESULT_DATA } from '@sisense/sdk-data';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FakePivotSocket } from '../__test-helpers__/fake-pivot-socket.js';
import { createTestJaql, createTypedPanels } from '../__test-helpers__/testUtils.js';
import { PanelType } from '../data-handling/constants.js';
import { MessageType } from '../data-load/constants.js';
import type { JaqlRequest } from '../data-load/types.js';
import { PivotDataBuilder } from './pivot-data-builder.js';

const createJaql = (queryGuid: string): JaqlRequest =>
  createTestJaql(
    createTypedPanels(PanelType.ROWS, 1),
    undefined,
    createTypedPanels(PanelType.MEASURES, 1),
    undefined,
    { queryGuid },
  );

const pushWholeResult = (socket: FakePivotSocket, queryGuid: string) => {
  socket.serverPush(MessageType.HEADERS, queryGuid, { children: [], index: 0 });
  socket.serverPush(MessageType.DATA, queryGuid, { value: 'data', data: [] });
  socket.serverPush(MessageType.DATA_FINISH, queryGuid, { rowsCount: 0 });
  socket.serverPush(MessageType.TOTAL_ROWS, queryGuid, { rowsCount: 0 });
  socket.serverPush(MessageType.FINISH, queryGuid, '');
};

const waitForQuerySent = (socket: FakePivotSocket) =>
  vi.waitFor(() => expect(socket.sentEvents()).toContain('pivot'));

describe('PivotDataBuilder.loadInitData', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('releases the socket listeners of a query once its result is read', async () => {
    const socket = new FakePivotSocket();
    const resultPromise = new PivotDataBuilder(socket).loadInitData(createJaql('guid-A'));
    await waitForQuerySent(socket);
    expect(socket.listenerCount('guid-A')).toBeGreaterThan(0);

    pushWholeResult(socket, 'guid-A');
    await resultPromise;

    expect(socket.listenerCount('guid-A')).toBe(0);
    expect(socket.sentEvents()).toEqual(['pivot']);
  });

  it('cancels the query on the server when it is aborted while loading', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const socket = new FakePivotSocket();
    const abortController = new AbortController();
    const resultPromise = new PivotDataBuilder(socket).loadInitData(
      createJaql('guid-A'),
      true,
      100,
      false,
      abortController.signal,
    );
    await waitForQuerySent(socket);
    socket.serverPush(MessageType.HEADERS, 'guid-A', { children: [], index: 0 });

    abortController.abort();

    await expect(resultPromise).resolves.toEqual(EMPTY_PIVOT_QUERY_RESULT_DATA);
    await vi.waitFor(() =>
      expect(socket.sent).toContainEqual({
        event: 'pivot/cancel-query',
        payload: { queryGuid: 'guid-A' },
      }),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(socket.sentEvents().filter((event) => event === 'pivot/cancel-query')).toHaveLength(1);
    expect(socket.listenerCount('guid-A')).toBe(0);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('does not send the query when it is aborted before it starts', async () => {
    const socket = new FakePivotSocket();
    const abortController = new AbortController();
    abortController.abort();

    const result = await new PivotDataBuilder(socket).loadInitData(
      createJaql('guid-A'),
      true,
      100,
      false,
      abortController.signal,
    );

    expect(result).toEqual(EMPTY_PIVOT_QUERY_RESULT_DATA);
    expect(socket.sent).toEqual([]);
  });
});
