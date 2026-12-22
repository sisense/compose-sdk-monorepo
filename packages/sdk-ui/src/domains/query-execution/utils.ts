import { getFilterListAndRelationsJaql } from '@sisense/sdk-data';

import type {
  PivotQueryDescription,
  QueryDescription,
} from '@/domains/query-execution/core/execute-query';

import type { ExecutePivotQueryParams, ExecuteQueryParams } from './types';

/**
 * Converts query parameters to a query description, splitting the filters into a plain filter
 * list and their filter relations.
 *
 * @param params - The query parameters (regular or pivot).
 * @returns The query description with the filters and filter relations split.
 */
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
