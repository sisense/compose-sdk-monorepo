import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toDataSources, useDataSources } from './use-data-sources';

// One app for every render, as the context gives it; a test may take it away or the provider.
const context = vi.hoisted(() => {
  const app = { httpClient: { get: vi.fn() } };
  const current: { app?: typeof app; isInitialized: boolean } = { app, isInitialized: true };
  return { app, current };
});
const get = context.app.httpClient.get;
vi.mock('@/infra/contexts/sisense-context/sisense-context', () => ({
  useSisenseContext: () => context.current,
}));

describe('toDataSources', () => {
  it('lists each title once, sorted, Live only when Live on every server', () => {
    expect(
      toDataSources([
        { title: 'sample Retail', fullname: 'localhost/sample Retail' },
        { title: 'OracleLive', live: true, fullname: 'live:OracleLive' },
        { title: 'Mixed', live: true },
        { title: 'Mixed', live: false },
        { title: '' },
      ]),
    ).toEqual([
      { title: 'Mixed', type: 'elasticube' },
      { title: 'OracleLive', type: 'live', fullname: 'live:OracleLive' },
      { title: 'sample Retail', type: 'elasticube', fullname: 'localhost/sample Retail' },
    ]);
  });

  it('reads a title Live on one server only as an ElastiCube, whichever server comes first', () => {
    expect(
      toDataSources([
        { title: 'Mixed', live: false },
        { title: 'Mixed', live: true },
      ]),
    ).toEqual([{ title: 'Mixed', type: 'elasticube' }]);
  });
});

describe('useDataSources', () => {
  beforeEach(() => {
    get.mockReset();
    context.current = { app: context.app, isInitialized: true };
  });

  it('loads the data sources shared with the user', async () => {
    get.mockResolvedValue([{ title: 'Sample ECommerce' }]);
    const { result } = renderHook(() => useDataSources(true));

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(get.mock.calls[0][0]).toBe('api/datasources?sharedWith=r,w');
    expect(result.current.dataSources).toEqual([{ title: 'Sample ECommerce', type: 'elasticube' }]);
  });

  it('says a failure, logs why, and asks again on retry, loading meanwhile', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const down = new Error('down');
    get.mockRejectedValueOnce(down).mockResolvedValueOnce([{ title: 'Sample ECommerce' }]);
    const { result } = renderHook(() => useDataSources(true));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(log).toHaveBeenCalledWith('Could not load the data sources');
    log.mockRestore();
    act(() => result.current.retry());
    // The failure was the last request's: the retry loads, with no error shown.
    expect(result.current.isLoading).toBe(true);
    expect(result.current.isError).toBe(false);
    await waitFor(() => expect(result.current.dataSources).toHaveLength(1));
    expect(result.current.isError).toBe(false);
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('logs a fixed message and the HTTP status, nothing of the error itself', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    // An error whose text, and whose own toString, carry what must stay out of the console.
    const secret = Object.assign(new Error('token=abc in the response'), {
      status: '500',
      toString: () => 'token=abc',
    });
    get.mockRejectedValueOnce(secret);
    const { result } = renderHook(() => useDataSources(true));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(log.mock.calls).toEqual([['Could not load the data sources (HTTP 500)']]);
    log.mockRestore();
  });

  it('drops the answer of the app before, loading until the new app answers', async () => {
    get.mockResolvedValue([{ title: 'Sample ECommerce' }]);
    const { result, rerender } = renderHook(() => useDataSources(true));
    await waitFor(() => expect(result.current.dataSources).toHaveLength(1));

    // Another connection, whose request has not answered yet.
    const other = { httpClient: { get: vi.fn() } };
    other.httpClient.get.mockReturnValue(new Promise(() => {}));
    context.current = { app: other, isInitialized: true };
    rerender();

    expect(result.current).toMatchObject({ isLoading: true, dataSources: [] });
    expect(other.httpClient.get).toHaveBeenCalledTimes(1);
  });

  it('loads while the provider is still making its app, and fails with no provider', () => {
    context.current = { app: undefined, isInitialized: true };
    const { result, rerender } = renderHook(() => useDataSources(true));
    expect(result.current).toMatchObject({ isLoading: true, isError: false });

    context.current = { app: undefined, isInitialized: false };
    rerender();
    expect(result.current).toMatchObject({ isLoading: false, isError: true });
    expect(get).not.toHaveBeenCalled();
  });

  it('asks nothing when the host passes its own list', () => {
    const { result } = renderHook(() => useDataSources(false));
    expect(get).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(false);
  });
});
