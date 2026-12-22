import { EMPTY_PIVOT_QUERY_RESULT_DATA } from '@sisense/sdk-data';
import { BearerAuthenticator } from '@sisense/sdk-rest-client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createTestJaql, createTypedPanels } from './__test-helpers__/testUtils.js';
import { PanelType } from './data-handling/constants.js';
import type { PivotQueryMessage, PivotQueryTransport } from './data-load/types.js';
import { PivotQueryClient } from './pivot-query-client.js';

const jaql = () =>
  createTestJaql(
    createTypedPanels(PanelType.ROWS, 1),
    undefined,
    createTypedPanels(PanelType.MEASURES, 1),
    undefined,
  );

const wholeResult: PivotQueryMessage[] = [
  { type: 'headers', data: { children: [], index: 0 } },
  { type: 'data', data: { value: 'data', data: [] } },
  { type: 'dataFinish', data: { rowsCount: 0 } },
  { type: 'totalRows', data: { rowsCount: 0 } },
  { type: 'finish', data: '' },
];

const client = (transport: PivotQueryTransport) =>
  new PivotQueryClient(
    'https://box.example/',
    new BearerAuthenticator('https://box.example/', 't'),
    {
      transport,
    },
  );

describe('PivotQueryClient with a pivot query transport', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reads the first page from the transport, with no WebSocket', async () => {
    const runQuery = vi.fn<PivotQueryTransport['runQuery']>(async (request, { onMessage }) => {
      wholeResult.forEach(onMessage);
    });

    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const result = await client({ runQuery }).queryData(jaql(), true, 100, false);

    expect(runQuery).toHaveBeenCalledTimes(1);
    expect(runQuery.mock.calls[0][0].queryGuid).toEqual(expect.any(String));
    // a failed load reports itself here and returns the empty result
    expect(consoleError).not.toHaveBeenCalled();
    expect(result).not.toBe(EMPTY_PIVOT_QUERY_RESULT_DATA);
  });

  it('aborts the transport query when the caller aborts while it loads', async () => {
    let transportSignal: AbortSignal | undefined;
    const runQuery = vi.fn<PivotQueryTransport['runQuery']>((request, { signal }) => {
      transportSignal = signal;
      return new Promise<void>(() => undefined);
    });
    const abortController = new AbortController();

    const resultPromise = client({ runQuery }).queryData(
      jaql(),
      true,
      100,
      false,
      abortController.signal,
    );
    await vi.waitFor(() => expect(runQuery).toHaveBeenCalled());
    abortController.abort();

    await expect(resultPromise).resolves.toEqual(EMPTY_PIVOT_QUERY_RESULT_DATA);
    await vi.waitFor(() => expect(transportSignal?.aborted).toBe(true));
  });

  it('fails the query like a server error when the transport rejects', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const refusal = new Error('host refused');
    const runQuery = vi.fn<PivotQueryTransport['runQuery']>(async () => {
      throw refusal;
    });

    const result = await client({ runQuery }).queryData(jaql(), true, 100, false);

    // loadInitData reports a failed query and returns an empty result, as for a socket error
    expect(result).toEqual(EMPTY_PIVOT_QUERY_RESULT_DATA);
    expect(consoleError).toHaveBeenCalledWith(expect.any(String), refusal);
  });
});
