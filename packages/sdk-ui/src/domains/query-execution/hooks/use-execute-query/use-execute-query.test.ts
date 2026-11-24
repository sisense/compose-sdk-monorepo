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
  clearRowCountQueryCacheMock,
  createExecuteQueryCacheKeyMock,
  createRowCountQueryCacheKeyMock,
  executeQueryMock,
  executeQueryWithCacheMock,
  executeQueryWithRowCountMock,
} from '../../core/__mocks__/execute-query';
import type { ExecuteQueryParams } from '../../types';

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
});
