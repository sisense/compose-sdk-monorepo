import { useCallback, useMemo } from 'react';

import { type Attribute, type DataSource, Sort } from '@sisense/sdk-data';

import { useExecuteQuery } from '@/domains/query-execution';

/** Rows a query asks for: pages inside them turn with no query. */
export const VALUES_PER_QUERY = 50;

/**
 * A calculated dimension's values, as the preview lists them.
 */
export interface FormulaValuesState {
  /** The values loaded so far, A→Z, as the server formats them. */
  values: string[];
  /**
   * How many values there are: the row count API's total, else the loaded count once the last
   * query came back short; `undefined` while it is not known.
   */
  total: number | undefined;
  /** Whether every value is loaded. */
  complete: boolean;
  isLoading: boolean;
  isError: boolean;
  /** Why the query failed, while it has: the instance's reason, for the preview to say. */
  error: Error | undefined;
  /** Asks for the next {@link VALUES_PER_QUERY} values. */
  loadMore: () => void;
}

/**
 * Queries a calculated dimension's values, A→Z, {@link VALUES_PER_QUERY} at a time, with the total
 * from the row count API where the server has it.
 *
 * @param dataSource - The data source to query.
 * @param attribute - The calculated dimension, or `null` while there is none to run.
 * @param enabled - Whether the values are wanted at all; nothing is queried while it is `false`.
 * @returns The values loaded so far, the total, and the query's state.
 */
export function useFormulaValues(
  dataSource: DataSource | undefined,
  attribute: Attribute | null,
  enabled: boolean,
): FormulaValuesState {
  const isEnabled = enabled && !!attribute && !!dataSource;

  // Stable references, as in `useFormulaResult`: a new params object every render re-runs the query.
  const dimensions = useMemo(
    () => (attribute ? [attribute.sort(Sort.Ascending)] : []),
    [attribute],
  );
  const measures = useMemo(() => [], []);
  const params = useMemo(
    () => ({
      dataSource,
      dimensions,
      measures,
      count: VALUES_PER_QUERY,
      includeRowCount: true,
      enabled: isEnabled,
    }),
    [dataSource, dimensions, measures, isEnabled],
  );

  const query = useExecuteQuery(params);
  const { loadMore: loadMoreRows } = query;
  const loadMore = useCallback(() => loadMoreRows(VALUES_PER_QUERY), [loadMoreRows]);

  const values = useMemo(
    () => (query.data?.rows ?? []).map(([cell]) => (cell ? cell.text ?? String(cell.data) : '')),
    [query.data],
  );
  const complete = query.isSuccess && query.isAllItemsLoaded;

  return {
    values,
    total: query.rowCount ?? (complete ? values.length : undefined),
    complete,
    isLoading: isEnabled && query.isLoading,
    isError: query.isError,
    error: query.isError ? query.error : undefined,
    loadMore,
  };
}
