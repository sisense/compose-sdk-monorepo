import type { QueryResultData } from '@sisense/sdk-data';
import type { QueryExecutionConfig } from '@sisense/sdk-query-client';

import type { QueryDescription } from '@/domains/query-execution/core/execute-query';
import {
  executeQueryWithCache,
  executeQuery as executeQueryWithoutCache,
} from '@/domains/query-execution/core/execute-query.js';
import { type ClientApplication } from '@/infra/app/types.js';

/**
 * Load data by a regular single query execution.
 */
export function loadDataBySingleQuery(options: {
  app: ClientApplication;
  queryDescription: QueryDescription;
  executionConfig?: QueryExecutionConfig | undefined;
}): Promise<QueryResultData> {
  const { app, queryDescription, executionConfig } = options;
  const isCacheEnabled = app?.settings.queryCacheConfig?.enabled ?? false;
  const executeQuery = isCacheEnabled ? executeQueryWithCache : executeQueryWithoutCache;
  return executeQuery(queryDescription, app, executionConfig);
}
