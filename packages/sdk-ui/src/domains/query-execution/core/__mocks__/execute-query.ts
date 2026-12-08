import type { Mock } from 'vitest';

export const executeQuery: Mock = vi.fn();
export const executeQueryWithCache: Mock = vi.fn();
export const clearExecuteQueryCache: Mock = vi.fn();
export const createExecuteQueryCacheKey: Mock = vi.fn();
export const executeRowCountQuery: Mock = vi.fn();
export const executeQueryWithRowCount: Mock = vi.fn();
export const clearRowCountQueryCache: Mock = vi.fn();
export const createRowCountQueryCacheKey: Mock = vi.fn();
export const executeCsvQuery: Mock = vi.fn();
export const executePivotQuery: Mock = vi.fn();
export const startPivotQuery: Mock = vi.fn((...args: unknown[]) => ({
  resultPromise: executePivotQuery(...args),
  cancel: vi.fn(() => Promise.resolve()),
}));

export const executeQueryMock = executeQuery;
export const executeQueryWithCacheMock = executeQueryWithCache;
export const clearExecuteQueryCacheMock = clearExecuteQueryCache;
export const createExecuteQueryCacheKeyMock = createExecuteQueryCacheKey;
export const executeRowCountQueryMock = executeRowCountQuery;
export const executeQueryWithRowCountMock = executeQueryWithRowCount;
export const clearRowCountQueryCacheMock = clearRowCountQueryCache;
export const createRowCountQueryCacheKeyMock = createRowCountQueryCacheKey;
export const executeCsvQueryMock = executeCsvQuery;
export const executePivotQueryMock = executePivotQuery;
export const startPivotQueryMock = startPivotQuery;
