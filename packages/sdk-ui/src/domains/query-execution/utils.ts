import { getFilterListAndRelationsJaql } from '@sisense/sdk-data';

import type {
  PivotQueryDescription,
  QueryDescription,
} from '@/domains/query-execution/core/execute-query';

import type { ExecutePivotQueryParams, ExecuteQueryParams } from './types';

export function convertToQueryDescription<T extends ExecuteQueryParams | ExecutePivotQueryParams>(
  params: T,
): T extends ExecutePivotQueryParams ? PivotQueryDescription : QueryDescription {
  const { filters } = params;
  const { filters: pureFilters, relations } = getFilterListAndRelationsJaql(filters);

  return {
    ...params,
    filters: pureFilters || [],
    filterRelations: relations,
  };
}
