/** @vitest-environment jsdom */
import type { PivotQueryResultData } from '@sisense/sdk-data';
import { EMPTY_PIVOT_QUERY_RESULT_DATA } from '@sisense/sdk-data';
import { trackProductEvent } from '@sisense/sdk-tracking';
import { act, renderHook, waitFor } from '@testing-library/react';
import cloneDeep from 'lodash-es/cloneDeep';
import type { Mock } from 'vitest';

import { type ClientApplication } from '../../../../infra/app/types';
import { useSisenseContextMock } from '../../../../infra/contexts/sisense-context/__mocks__/sisense-context';
import { executePivotQueryMock, startPivotQueryMock } from '../../core/__mocks__/execute-query';
import type { ExecutePivotQueryParams, ExecuteQueryParams } from '../../types';
import { useExecutePivotQuery, usePivotQueryParamsChanged } from './use-execute-pivot-query';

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

describe('useExecutePivotQuery', () => {
  const params: ExecuteQueryParams = {
    dataSource: 'Sample ECommerce',
    dimensions: [],
    measures: [],
    filters: [],
    highlights: [],
  };

  beforeEach(() => {
    executePivotQueryMock.mockClear();
    trackProductEventMock.mockClear();
    useSisenseContextMock.mockReturnValue({
      app: {} as ClientApplication,
      isInitialized: true,
      tracking: {
        enabled: false,
      },
    });
  });

  it('should fetch data successfully', async () => {
    const mockData: PivotQueryResultData = EMPTY_PIVOT_QUERY_RESULT_DATA;
    executePivotQueryMock.mockResolvedValue(mockData);

    const { result } = renderHook(() => useExecutePivotQuery(params));

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isSuccess).toBe(true);
      expect(result.current.data).toBe(mockData);
    });
  });

  it('if enabled is set to false, should return initial state', async () => {
    executePivotQueryMock.mockResolvedValue(EMPTY_PIVOT_QUERY_RESULT_DATA);

    const { result } = renderHook(() => useExecutePivotQuery({ ...params, enabled: false }));

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(true);
      expect(result.current.isSuccess).toBe(false);
      expect(result.current.data).toBeUndefined();
    });
  });

  it('should handle query error', async () => {
    const mockError = new Error('Test error');
    executePivotQueryMock.mockRejectedValue(mockError);

    const { result } = renderHook(() => useExecutePivotQuery(params));

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isError).toBe(true);
      expect(result.current.error).toBe(mockError);
    });
  });

  it('should run the query for new params while the previous query is still pending', async () => {
    const mockData: PivotQueryResultData = EMPTY_PIVOT_QUERY_RESULT_DATA;
    executePivotQueryMock
      .mockReturnValueOnce(new Promise<PivotQueryResultData>(() => {}))
      .mockResolvedValueOnce(mockData);

    const { result, rerender } = renderHook((props) => useExecutePivotQuery(props), {
      initialProps: params,
    });
    rerender({ ...params, dataSource: 'Sample Healthcare' });

    await waitFor(() => {
      expect(executePivotQueryMock).toHaveBeenCalledTimes(2);
      expect(result.current.isSuccess).toBe(true);
      expect(result.current.data).toBe(mockData);
    });
  });

  it('should handle missing Sisense context', () => {
    useSisenseContextMock.mockReturnValue({
      isInitialized: false,
      app: { settings: { trackingConfig: { enabled: false } } },
    });

    const { result } = renderHook(() => useExecutePivotQuery(params));

    expect(result.current.isError).toBe(true);
    expect(result.current.error?.message).toMatch(/Sisense Context .* not found/i);
  });

  it('should pass "onBeforeQuery" callback to \'executeQuery\' executionConfig', async () => {
    const onBeforeQuery = vi.fn();
    executePivotQueryMock.mockResolvedValue(EMPTY_PIVOT_QUERY_RESULT_DATA);

    const { result } = renderHook(() =>
      useExecutePivotQuery({
        ...params,
        onBeforeQuery,
      }),
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
      expect(executePivotQueryMock).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          onBeforeQuery,
        }),
      );
    });
  });

  it('should send tracking for the first execution', async () => {
    const mockData: PivotQueryResultData = EMPTY_PIVOT_QUERY_RESULT_DATA;
    executePivotQueryMock.mockResolvedValue(mockData);
    useSisenseContextMock.mockReturnValue({
      app: { httpClient: {} } as ClientApplication,
      isInitialized: true,
      tracking: {
        enabled: true,
      },
    });
    vi.stubGlobal('__PACKAGE_VERSION__', 'unit-test-version');

    const { result } = renderHook(() => useExecutePivotQuery(params));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isSuccess).toBe(true);
      expect(result.current.data).toBe(mockData);
    });

    expect(trackProductEventMock).toHaveBeenCalledOnce();
    expect(trackProductEventMock).toHaveBeenCalledWith(
      'sdkHookInit',
      expect.objectContaining({
        hookName: 'useExecutePivotQuery',
      }),
      expect.anything(),
      expect.any(Boolean),
    );
  });
});

describe('usePivotQueryParamsChanged', () => {
  const initialProps: ExecuteQueryParams = {
    dataSource: 'Sample ECommerce',
    dimensions: [],
    measures: [],
    filters: [],
    highlights: [],
  };

  it('should handle same params', () => {
    const { result, rerender } = renderHook(usePivotQueryParamsChanged, { initialProps });
    expect(result.current).toBe(true);
    rerender(cloneDeep(initialProps));
    expect(result.current).toBe(false);
  });

  it('should handle different params: `dataSource`', () => {
    const { result, rerender } = renderHook(usePivotQueryParamsChanged, { initialProps });
    expect(result.current).toBe(true);
    rerender({ ...cloneDeep(initialProps), dataSource: 'Different Sample ECommerce' });
    expect(result.current).toBe(true);
  });
});

describe('useExecutePivotQuery with superseded queries', () => {
  type Deferred = {
    promise: Promise<PivotQueryResultData>;
    resolve: (data: PivotQueryResultData) => void;
  };
  const createDeferred = (): Deferred => {
    let resolve: Deferred['resolve'] = () => {};
    const promise = new Promise<PivotQueryResultData>((_resolve) => {
      resolve = _resolve;
    });
    return { promise, resolve };
  };
  const createResult = (columnName: string): PivotQueryResultData => ({
    table: { columns: [{ name: columnName, type: 'string' }], rows: [] },
  });
  const paramsFor = (dataSource: string): ExecutePivotQueryParams => ({
    dataSource,
    rows: [],
    columns: [],
    values: [],
  });

  beforeEach(() => {
    startPivotQueryMock.mockClear();
    useSisenseContextMock.mockReturnValue({
      app: {} as ClientApplication,
      isInitialized: true,
      tracking: { enabled: false },
    });
  });

  const mockQueries = (count: number) =>
    Array.from({ length: count }, () => {
      const deferred = createDeferred();
      const cancel = vi.fn(() => Promise.resolve());
      startPivotQueryMock.mockImplementationOnce(() => ({
        resultPromise: deferred.promise,
        cancel,
      }));
      return { ...deferred, cancel };
    });

  it('keeps the result of the latest params when an older query resolves last', async () => {
    const [olderQuery, latestQuery] = mockQueries(2);
    const { result, rerender } = renderHook((props) => useExecutePivotQuery(props), {
      initialProps: paramsFor('Older'),
    });
    rerender(paramsFor('Latest'));
    await waitFor(() => expect(startPivotQueryMock).toHaveBeenCalledTimes(2));

    latestQuery.resolve(createResult('latest'));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    await act(async () => {
      olderQuery.resolve(createResult('older'));
      await olderQuery.promise;
    });

    expect(result.current.data).toEqual(createResult('latest'));
    expect(olderQuery.cancel).toHaveBeenCalledOnce();
    expect(latestQuery.cancel).not.toHaveBeenCalled();
  });

  it('cancels the running query when the hook unmounts', async () => {
    const [runningQuery] = mockQueries(1);
    const { unmount } = renderHook(() => useExecutePivotQuery(paramsFor('Sample ECommerce')));
    await waitFor(() => expect(startPivotQueryMock).toHaveBeenCalledOnce());

    unmount();

    expect(runningQuery.cancel).toHaveBeenCalledOnce();
  });

  it('does not cancel a query that has already resolved', async () => {
    const [finishedQuery] = mockQueries(1);
    const { result, unmount } = renderHook(() =>
      useExecutePivotQuery(paramsFor('Sample ECommerce')),
    );
    finishedQuery.resolve(createResult('done'));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    unmount();

    expect(finishedQuery.cancel).not.toHaveBeenCalled();
  });
});
