import { act } from 'react';

import type { QueryResultData } from '@sisense/sdk-data';
import { trackProductEvent } from '@sisense/sdk-tracking';
import { renderHook, waitFor } from '@testing-library/react';
import type { Mock } from 'vitest';

import type { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';

import { useExecuteQuery } from '.';
import { type ClientApplication } from '../../../../infra/app/types';
import { useSisenseContextMock } from '../../../../infra/contexts/sisense-context/__mocks__/sisense-context';
import {
  clearExecuteQueryCacheMock,
  clearRowCountQueryCacheMock,
  createExecuteQueryCacheKeyMock,
  createRowCountQueryCacheKeyMock,
  executeQueryMock,
  executeQueryWithCacheMock,
  executeQueryWithRowCountMock,
} from '../../core/__mocks__/execute-query';
import type { ExecuteQueryParams, ExecuteQueryResult } from '../../types';

vi.mock('../../core/execute-query');
vi.mock('@/infra/contexts/sisense-context/sisense-context');

vi.mock('@sisense/sdk-tracking', async () => {
  const actual: typeof import('@sisense/sdk-tracking') = await vi.importActual(
    '@sisense/sdk-tracking',
  );
  return {
    ...actual,
    trackProductEvent: vi.fn().mockImplementation(() => {
      console.log('trackProductEvent');
      return Promise.resolve();
    }),
  };
});

const trackProductEventMock = trackProductEvent as Mock<typeof trackProductEvent>;

const sisenseContextMock = {
  app: {
    httpClient: {},
    settings: {
      queryCacheConfig: {
        enabled: false,
      },
    },
  } as ClientApplication,
  isInitialized: true,
  tracking: {
    enabled: false,
  },
};

describe('useExecuteQuery', () => {
  const params: ExecuteQueryParams = {
    dataSource: 'Sample ECommerce',
    dimensions: [],
    measures: [],
    filters: [],
    highlights: [],
  };

  const defaultSisenseContext: SisenseContextPayload = {
    app: {
      httpClient: {},
      settings: {
        queryLimit: 20000,
        queryCacheConfig: { enabled: false },
      },
    } as ClientApplication,
    isInitialized: true,
    tracking: {
      enabled: false,
      packageName: 'sdk-ui',
    },
    errorBoundary: {
      showErrorBox: true,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    useSisenseContextMock.mockReturnValue(defaultSisenseContext);
  });

  it('should fetch data successfully', async () => {
    const mockData: QueryResultData = { columns: [], rows: [] };
    executeQueryMock.mockResolvedValue(mockData);

    const { result } = renderHook(() => useExecuteQuery(params));

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isSuccess).toBe(true);
      expect(result.current.data).toBe(mockData);
    });
  });

  it('should fetch total row count when includeRowCount is enabled', async () => {
    const mockData: QueryResultData = { columns: [], rows: [] };
    executeQueryWithRowCountMock.mockResolvedValue({ data: mockData, rowCount: 1234 });

    const { result } = renderHook(() => useExecuteQuery({ ...params, includeRowCount: true }));

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
      expect(result.current.data).toBe(mockData);
      expect(result.current.rowCount).toBe(1234);
    });

    expect(executeQueryWithRowCountMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.anything(),
      executeQueryMock,
    );
    expect(executeQueryMock).not.toHaveBeenCalled();
  });

  it('should not request total row count by default', async () => {
    const mockData: QueryResultData = { columns: [], rows: [] };
    executeQueryMock.mockResolvedValue(mockData);

    const { result } = renderHook(() => useExecuteQuery(params));

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.rowCount).toBeUndefined();
    expect(executeQueryWithRowCountMock).not.toHaveBeenCalled();
  });

  it('should clear the row count cache on refetch', async () => {
    const mockData: QueryResultData = { columns: [], rows: [] };
    executeQueryWithRowCountMock.mockResolvedValue({ data: mockData, rowCount: 5 });
    createRowCountQueryCacheKeyMock.mockReturnValue('row-count-cache-key');

    const { result } = renderHook(() => useExecuteQuery({ ...params, includeRowCount: true }));

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    act(() => {
      result.current.refetch();
    });

    expect(clearRowCountQueryCacheMock).toHaveBeenCalledWith('row-count-cache-key');
  });

  it('if enabled is set to false, should return initial state', async () => {
    const mockData: QueryResultData = { columns: [], rows: [] };
    executeQueryMock.mockResolvedValue(mockData);

    const { result } = renderHook(() => useExecuteQuery({ ...params, enabled: false }));

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(true);
      expect(result.current.isSuccess).toBe(false);
      expect(result.current.data).toBeUndefined();
    });
  });

  it('should handle query error', async () => {
    const mockError = new Error('Test error');
    executeQueryMock.mockRejectedValue(mockError);

    const { result } = renderHook(() => useExecuteQuery(params));

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isError).toBe(true);
      expect(result.current.error).toBe(mockError);
    });
  });

  it('should handle missing Sisense context', () => {
    useSisenseContextMock.mockReturnValue({
      isInitialized: false,
      appConfig: { trackingConfig: { enabled: false } },
    });

    const { result } = renderHook(() => useExecuteQuery(params));

    expect(result.current.isError).toBe(true);
    expect(result.current.error?.message).toMatch(/Sisense Context .* not found/i);
  });

  it('should pass "onBeforeQuery" callback to \'executeQuery\' executionConfig', async () => {
    const onBeforeQuery = vi.fn();
    const mockData: QueryResultData = { columns: [], rows: [] };
    executeQueryMock.mockResolvedValue(mockData);

    const { result } = renderHook(() =>
      useExecuteQuery({
        ...params,
        onBeforeQuery,
      }),
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
      expect(executeQueryMock).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          onBeforeQuery,
        }),
      );
    });
  });

  it('should send tracking for the first execution', async () => {
    const mockData: QueryResultData = { columns: [], rows: [] };
    executeQueryMock.mockResolvedValue(mockData);
    useSisenseContextMock.mockReturnValue({
      ...defaultSisenseContext,
      tracking: {
        enabled: true,
      },
    });
    vi.stubGlobal('__PACKAGE_VERSION__', 'unit-test-version');

    const { result } = renderHook(() => useExecuteQuery(params));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isSuccess).toBe(true);
      expect(result.current.data).toBe(mockData);
    });

    expect(trackProductEventMock).toHaveBeenCalledOnce();
    expect(trackProductEventMock).toHaveBeenCalledWith(
      'sdkHookInit',
      expect.objectContaining({
        hookName: 'useExecuteQuery',
      }),
      expect.anything(),
      expect.any(Boolean),
    );
  });

  it('should apply query limit from Sisense context settings', async () => {
    const mockData: QueryResultData = { columns: [], rows: [] };
    executeQueryMock.mockResolvedValue(mockData);
    useSisenseContextMock.mockReturnValue({
      ...defaultSisenseContext,
      app: {
        ...defaultSisenseContext.app,
        settings: {
          queryLimit: 42,
        },
      },
    });

    const { result } = renderHook(() => useExecuteQuery(params));

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
      expect(executeQueryMock).toHaveBeenCalledWith(
        expect.objectContaining({
          count: 42,
        }),
        expect.anything(),
        expect.anything(),
      );
    });
  });

  it('should load more data successfully', async () => {
    const mockData: QueryResultData = { columns: [], rows: [[{ data: 1 }]] };
    executeQueryMock.mockResolvedValue(mockData);

    const { result } = renderHook(() => useExecuteQuery({ ...params, count: 1 }));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    const loadMoreMockData: QueryResultData = { columns: [], rows: [[{ data: 2 }]] };
    executeQueryMock.mockResolvedValue(loadMoreMockData);
    act(() => {
      result.current.loadMore(1);
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.data).toEqual({
        columns: mockData.columns,
        rows: [...mockData.rows, ...loadMoreMockData.rows],
      });
    });
  });

  it('should not start loading new chunk if data is already loading', async () => {
    const mockData: QueryResultData = { columns: [], rows: [[{ data: 1 }]] };
    executeQueryMock.mockResolvedValue(mockData);

    const { result } = renderHook(() => useExecuteQuery({ ...params, count: 1 }));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    const loadMoreMockData: QueryResultData = { columns: [], rows: [[{ data: 2 }]] };
    executeQueryMock.mockResolvedValue(loadMoreMockData);
    act(() => {
      result.current.loadMore(1);
      result.current.loadMore(1);
      result.current.loadMore(1);
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    const loadMoreMockData2: QueryResultData = { columns: [], rows: [[{ data: 3 }]] };
    executeQueryMock.mockResolvedValue(loadMoreMockData2);
    act(() => {
      result.current.loadMore(1);
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.data).toEqual({
        columns: mockData.columns,
        rows: [...mockData.rows, ...loadMoreMockData.rows, ...loadMoreMockData2.rows],
      });
    });
  });

  it('should stop load more when all rows loaded', async () => {
    const mockData: QueryResultData = { columns: [], rows: [[{ data: 1 }]] };
    executeQueryMock.mockResolvedValue(mockData);

    const { result } = renderHook(() => useExecuteQuery({ ...params, count: 2 }));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    const loadMoreMockData: QueryResultData = { columns: [], rows: [[{ data: 2 }]] };
    executeQueryMock.mockResolvedValue(loadMoreMockData);
    act(() => {
      result.current.loadMore(2);
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.data).toBe(mockData);
    });
  });

  it('if enabled is set to false, should not load more', async () => {
    const mockData: QueryResultData = { columns: [], rows: [] };
    executeQueryMock.mockResolvedValue(mockData);

    const { result } = renderHook(() => useExecuteQuery({ ...params, enabled: false }));

    const loadMoreMockData: QueryResultData = { columns: [], rows: [[{ data: 2 }]] };
    executeQueryMock.mockResolvedValue(loadMoreMockData);
    act(() => {
      result.current.loadMore(1);
    });

    await waitFor(() => {
      expect(result.current.data).toBeUndefined();
    });
  });

  describe('cache enabled', () => {
    beforeEach(() => {
      useSisenseContextMock.mockReturnValue({
        ...sisenseContextMock,
        app: {
          ...sisenseContextMock.app,
          settings: { ...sisenseContextMock.app.settings, queryCacheConfig: { enabled: true } },
        },
      });
      executeQueryWithCacheMock.mockClear();
      trackProductEventMock.mockClear();
      createExecuteQueryCacheKeyMock.mockReturnValue('cache-key');
    });
    it('should call `executeQueryWithCache` function', async () => {
      const mockData: QueryResultData = { columns: [], rows: [] };
      executeQueryWithCacheMock.mockResolvedValue(mockData);

      const { result, rerender } = renderHook((queryParams) => useExecuteQuery(queryParams), {
        initialProps: params,
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
        expect(result.current.isSuccess).toBe(true);
        expect(result.current.data).toBe(mockData);
      });

      rerender({ ...params, dataSource: 'Some_another_datasource' });

      expect(executeQueryWithCacheMock).toHaveBeenCalledTimes(2);
    });

    it('should recall `executeQueryWithCache` if `refetch` called', async () => {
      const mockData: QueryResultData = { columns: [], rows: [] };
      executeQueryWithCacheMock.mockResolvedValue(mockData);

      const { result } = renderHook(() => useExecuteQuery(params));

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
        expect(result.current.isSuccess).toBe(true);
        expect(result.current.data).toBe(mockData);
      });

      expect(executeQueryWithCacheMock).toHaveBeenCalledTimes(1);

      result.current.refetch();

      await waitFor(() => {
        expect(executeQueryWithCacheMock).toHaveBeenCalledTimes(2);
      });
    });
  });
  describe('state sequence and re-execution', () => {
    type Snapshot = Pick<
      ExecuteQueryResult,
      'isLoading' | 'isSuccess' | 'isError' | 'status' | 'data' | 'error'
    >;

    /** Renders the hook and records the public query state of every render. */
    const renderRecorded = (initialParams: ExecuteQueryParams) => {
      const snapshots: Snapshot[] = [];
      const rendered = renderHook(
        (hookParams: ExecuteQueryParams) => {
          const state = useExecuteQuery(hookParams);
          const { isLoading, isSuccess, isError, status, data, error } = state;
          snapshots.push({ isLoading, isSuccess, isError, status, data, error });
          return state;
        },
        { initialProps: initialParams },
      );
      /** The recorded states, with re-renders that changed nothing left out. */
      const transitions = () =>
        snapshots.filter(
          (snapshot, index) =>
            index === 0 ||
            (Object.keys(snapshot) as (keyof Snapshot)[]).some(
              (key) => snapshot[key] !== snapshots[index - 1][key],
            ),
        );
      return { ...rendered, transitions };
    };

    const loading = (data?: QueryResultData) => ({
      isLoading: true,
      isSuccess: false,
      isError: false,
      status: 'loading',
      data,
      error: undefined,
    });
    const success = (data: QueryResultData) => ({
      isLoading: false,
      isSuccess: true,
      isError: false,
      status: 'success',
      data,
      error: undefined,
    });

    const rows = (...values: number[]) => values.map((value) => [{ data: value }]);
    const page = (...values: number[]): QueryResultData => ({ columns: [], rows: rows(...values) });

    it('goes through loading and success on mount, param change, refetch and error', async () => {
      const first = page(1);
      const second = page(2, 3);
      const third = page(4, 5);
      const queryError = new Error('Test error');
      executeQueryMock
        .mockResolvedValueOnce(first)
        .mockResolvedValueOnce(second)
        .mockResolvedValueOnce(third)
        .mockRejectedValueOnce(queryError);

      const { result, rerender, transitions } = renderRecorded({ ...params, count: 2 });
      await waitFor(() => expect(result.current.data).toBe(first));
      expect(result.current.isAllItemsLoaded).toBe(true);

      rerender({ ...params, count: 2, dataSource: 'Other' });
      await waitFor(() => expect(result.current.data).toBe(second));
      expect(result.current.isAllItemsLoaded).toBe(false);

      act(() => result.current.refetch());
      await waitFor(() => expect(result.current.data).toBe(third));

      act(() => result.current.refetch());
      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(transitions()).toEqual([
        loading(),
        success(first),
        loading(first),
        success(second),
        loading(second),
        success(third),
        loading(third),
        {
          isLoading: false,
          isSuccess: false,
          isError: true,
          status: 'error',
          data: undefined,
          error: queryError,
        },
      ]);
      expect(executeQueryMock).toHaveBeenCalledTimes(4);
    });

    it('does not re-execute for new but equal params', async () => {
      executeQueryMock.mockResolvedValue(page(1));
      const { result, rerender } = renderRecorded({ ...params });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      rerender({ ...params, filters: [], highlights: [] });
      rerender({ ...params });
      await Promise.resolve();
      expect(executeQueryMock).toHaveBeenCalledTimes(1);
      expect(result.current.isSuccess).toBe(true);
    });

    it('collapses refetches requested together into one execution and ignores one while loading', async () => {
      executeQueryMock.mockResolvedValue(page(1));
      const { result } = renderRecorded({ ...params });
      // Still loading: refetch is a no-op.
      act(() => result.current.refetch());
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(executeQueryMock).toHaveBeenCalledTimes(1);

      act(() => {
        result.current.refetch();
        result.current.refetch();
      });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(executeQueryMock).toHaveBeenCalledTimes(2);
    });

    it('runs a postponed query once enabled, and refetch does nothing while disabled', async () => {
      executeQueryMock.mockResolvedValue(page(1));
      const { result, rerender } = renderRecorded({ ...params, enabled: false });
      rerender({ ...params, enabled: false, dataSource: 'Other' });
      act(() => result.current.refetch());
      await Promise.resolve();
      expect(executeQueryMock).not.toHaveBeenCalled();
      expect(result.current.isLoading).toBe(true);

      rerender({ ...params, enabled: true, dataSource: 'Other' });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(executeQueryMock).toHaveBeenCalledTimes(1);
      expect(executeQueryMock).toHaveBeenCalledWith(
        expect.objectContaining({ dataSource: 'Other' }),
        expect.anything(),
        expect.anything(),
      );
    });

    it('loads more from where the loaded rows end and restarts after a param change or refetch', async () => {
      const onBeforeQuery = vi.fn();
      executeQueryMock.mockImplementation((query: { count: number }) =>
        Promise.resolve(page(...Array.from({ length: query.count }, (_, index) => index))),
      );
      const queryParams = { ...params, count: 2, offset: 1, onBeforeQuery };
      const { result, rerender } = renderRecorded(queryParams);
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      const lastCall = () =>
        executeQueryMock.mock.calls.at(-1) as [{ count: number; offset: number }, unknown, unknown];

      act(() => result.current.loadMore(3));
      await waitFor(() => expect(result.current.data?.rows).toHaveLength(5));
      expect(lastCall()[0]).toEqual(expect.objectContaining({ count: 3, offset: 3 }));
      expect(lastCall()[2]).toEqual({ onBeforeQuery });

      act(() => result.current.loadMore(1));
      await waitFor(() => expect(result.current.data?.rows).toHaveLength(6));
      expect(lastCall()[0]).toEqual(expect.objectContaining({ count: 1, offset: 6 }));

      rerender({ ...queryParams, dataSource: 'Other' });
      await waitFor(() => expect(result.current.data?.rows).toHaveLength(2));
      act(() => result.current.loadMore(1));
      await waitFor(() => expect(result.current.data?.rows).toHaveLength(3));
      expect(lastCall()[0]).toEqual(
        expect.objectContaining({ dataSource: 'Other', count: 1, offset: 3 }),
      );

      act(() => result.current.refetch());
      await waitFor(() => expect(result.current.data?.rows).toHaveLength(2));
      act(() => result.current.loadMore(2));
      await waitFor(() => expect(result.current.data?.rows).toHaveLength(4));
      expect(lastCall()[0]).toEqual(expect.objectContaining({ count: 2, offset: 3 }));
      expect(executeQueryMock).toHaveBeenCalledTimes(7);
    });

    it('takes the last of several load-more requests made together', async () => {
      executeQueryMock.mockResolvedValue(page(1, 2));
      const { result } = renderRecorded({ ...params, count: 2 });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      act(() => {
        result.current.loadMore(1);
        result.current.loadMore(5);
      });
      await waitFor(() => expect(result.current.data?.rows).toHaveLength(4));
      expect(executeQueryMock).toHaveBeenCalledTimes(2);
      expect(executeQueryMock.mock.calls[1][0]).toEqual(
        expect.objectContaining({ count: 5, offset: 2 }),
      );
    });

    it('runs a load-more request once while the caller passes a new params object every render', async () => {
      executeQueryMock.mockResolvedValue(page(1, 2));
      const { result } = renderHook(() => useExecuteQuery({ ...params, count: 2 }));
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      act(() => result.current.loadMore(2));
      await waitFor(() => expect(result.current.data?.rows).toHaveLength(4));
      await Promise.resolve();
      expect(executeQueryMock).toHaveBeenCalledTimes(2);
    });

    it('runs a refetch once while the caller passes a new params object every render', async () => {
      executeQueryMock.mockResolvedValue(page(1));
      const { result } = renderHook(() => useExecuteQuery({ ...params }));
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      act(() => result.current.refetch());
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      await Promise.resolve();
      expect(executeQueryMock).toHaveBeenCalledTimes(2);
    });

    it('restarts paging once when a caller that builds params in its render changes them', async () => {
      executeQueryMock.mockImplementation((query: { count: number }) =>
        Promise.resolve(page(...Array.from({ length: query.count }, (_, index) => index))),
      );
      const { result, rerender } = renderHook(
        ({ dataSource }: { dataSource: string }) =>
          useExecuteQuery({ ...params, count: 2, dataSource }),
        { initialProps: { dataSource: 'First' } },
      );
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      rerender({ dataSource: 'Second' });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      act(() => result.current.loadMore(2));
      await waitFor(() => expect(result.current.data?.rows).toHaveLength(4));

      expect(
        executeQueryMock.mock.calls.map(([query]) => {
          const { dataSource, count, offset } = query as {
            dataSource: string;
            count: number;
            offset?: number;
          };
          return { dataSource, count, offset };
        }),
      ).toEqual([
        { dataSource: 'First', count: 2, offset: undefined },
        { dataSource: 'Second', count: 2, offset: undefined },
        { dataSource: 'Second', count: 2, offset: 2 },
      ]);
    });

    it('loads more from the latest offset when called through a load-more kept from an earlier render', async () => {
      executeQueryMock.mockImplementation((query: { count: number }) =>
        Promise.resolve(page(...Array.from({ length: query.count }, (_, index) => index))),
      );
      const { result } = renderRecorded({ ...params, count: 2 });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      const keptLoadMore = result.current.loadMore;

      act(() => keptLoadMore(2));
      await waitFor(() => expect(result.current.data?.rows).toHaveLength(4));
      act(() => keptLoadMore(2));
      await waitFor(() => expect(result.current.data?.rows).toHaveLength(6));

      expect(
        executeQueryMock.mock.calls.map(([query]) => (query as { offset?: number }).offset),
      ).toEqual([undefined, 2, 4]);
    });

    it('drops a load-more requested together with a param change', async () => {
      executeQueryMock.mockImplementation((query: { count: number }) =>
        Promise.resolve(page(...Array.from({ length: query.count }, (_, index) => index))),
      );
      const { result, rerender } = renderRecorded({ ...params, count: 2 });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      act(() => {
        result.current.loadMore(2);
        rerender({ ...params, count: 2, dataSource: 'Other' });
      });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      await Promise.resolve();

      expect(
        executeQueryMock.mock.calls.map(([query]) => {
          const { dataSource, offset } = query as { dataSource: string; offset?: number };
          return { dataSource, offset };
        }),
      ).toEqual([
        { dataSource: params.dataSource, offset: undefined },
        { dataSource: 'Other', offset: undefined },
      ]);
    });

    it('resets the row count when the row count is no longer requested', async () => {
      executeQueryWithRowCountMock.mockResolvedValue({ data: page(1), rowCount: 7 });
      executeQueryMock.mockResolvedValue(page(2));
      const { result, rerender } = renderRecorded({ ...params, includeRowCount: true });
      await waitFor(() => expect(result.current.rowCount).toBe(7));

      // Refetching the same query keeps the total visible while it reloads.
      act(() => result.current.refetch());
      expect(result.current.isLoading).toBe(true);
      expect(result.current.rowCount).toBe(7);
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      rerender({ ...params, includeRowCount: false });
      await waitFor(() => expect(result.current.data).toEqual(page(2)));
      expect(result.current.rowCount).toBeUndefined();

      executeQueryWithRowCountMock.mockResolvedValue({ data: page(3), rowCount: 9 });
      rerender({ ...params, includeRowCount: true });
      expect(result.current.rowCount).toBeUndefined();
      await waitFor(() => expect(result.current.rowCount).toBe(9));
    });

    it('clears the cached query on refetch', async () => {
      useSisenseContextMock.mockReturnValue({
        ...defaultSisenseContext,
        app: {
          ...defaultSisenseContext.app,
          settings: { queryLimit: 20000, queryCacheConfig: { enabled: true } },
        } as ClientApplication,
      });
      createExecuteQueryCacheKeyMock.mockReturnValue('query-cache-key');
      executeQueryWithCacheMock.mockResolvedValue(page(1));
      const { result } = renderRecorded({ ...params });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      act(() => result.current.refetch());
      expect(clearExecuteQueryCacheMock).toHaveBeenCalledWith('query-cache-key');
      await waitFor(() => expect(executeQueryWithCacheMock).toHaveBeenCalledTimes(2));

      // The key is cleared once per execution.
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      clearExecuteQueryCacheMock.mockClear();
      act(() => result.current.refetch());
      expect(clearExecuteQueryCacheMock).toHaveBeenCalledTimes(1);
    });
  });
});
