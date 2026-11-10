export const executeQuery = vi.fn();
export const executeQueryWithCache = vi.fn();
export const clearExecuteQueryCache = vi.fn();
export const createExecuteQueryCacheKey = vi.fn();
export const executeRowCountQuery = vi.fn();
export const executeQueryWithRowCount = vi.fn();
export const clearRowCountQueryCache = vi.fn();
export const createRowCountQueryCacheKey = vi.fn();
export const executeCsvQuery = vi.fn();
export const executePivotQuery = vi.fn();
export const startPivotQuery = vi.fn((...args: unknown[]) => ({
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
