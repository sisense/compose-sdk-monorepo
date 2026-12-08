import type { QueryResultData } from '@sisense/sdk-data';
import type { QueryExecutionConfig } from '@sisense/sdk-query-client';

import type { QueryDescription } from '@/domains/query-execution/core/execute-query';
import {
  executeQueryWithCache,
  executeQuery as executeQueryWithoutCache,
} from '@/domains/query-execution/core/execute-query.js';
import { type ClientApplication } from '@/infra/app/types.js';

/** Input of {@link loadDataBySingleQuery}. */
type LoadDataBySingleQueryOptions = {
  /** The app to run the query with; its query cache setting picks the cached path. */
  app: ClientApplication;
  /** The query to run. */
  queryDescription: QueryDescription;
  /** Execution settings passed to the query. */
  executionConfig?: QueryExecutionConfig | undefined;
};

/**
 * Load data by a regular single query execution.
 *
 * @param options - The app, the query and its execution config.
 * @returns The query result, from the cache when the app's query cache is on.
 */
export function loadDataBySingleQuery(
  options: LoadDataBySingleQueryOptions,
): Promise<QueryResultData> {
  const { app, queryDescription, executionConfig } = options;
  const isCacheEnabled = app?.settings.queryCacheConfig?.enabled ?? false;
  const executeQuery = isCacheEnabled ? executeQueryWithCache : executeQueryWithoutCache;
  return executeQuery(queryDescription, app, executionConfig);
}
