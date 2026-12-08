import { useMemo } from 'react';

import type { CalculatedMeasure, DataSource } from '@sisense/sdk-data';

import { useExecuteQuery } from '@/domains/query-execution';

/**
 * Result state for the formula preview KPI.
 */
export interface FormulaResultState {
  value: number | string | null;
  isLoading: boolean;
  isError: boolean;
  /** Why the query failed, while it has: the instance's reason, for the preview to say. */
  error: Error | undefined;
}

/**
 * Executes a calculated measure as a scalar query and returns the single KPI value.
 * The query only runs when enabled and both a data source and a valid measure are present.
 *
 * @param dataSource - The data source to query.
 * @param measure - The measure to evaluate, or `null` while the formula is empty or invalid.
 * @param enabled - Whether the preview is wanted at all; nothing is queried while it is `false`.
 * @returns The first cell of the result (`null` until there is one), the query's loading and
 *   error flags, and the error itself.
 */
export function useFormulaResult(
  dataSource: DataSource | undefined,
  measure: CalculatedMeasure | null,
  enabled: boolean,
): FormulaResultState {
  const isEnabled = enabled && !!measure && !!dataSource;

  // Stable references, down to the params object itself: useExecuteQuery re-runs its effects when
  // `params` changes, and without a Sisense context each run reports a new error, so a new object
  // every render — inline `[measure]`, `[]` or `{…}` — re-renders it in a loop.
  const measures = useMemo(() => (measure ? [measure] : []), [measure]);
  const dimensions = useMemo(() => [], []);
  const params = useMemo(
    () => ({ dataSource, measures, dimensions, enabled: isEnabled }),
    [dataSource, measures, dimensions, isEnabled],
  );

  const queryResult = useExecuteQuery(params);

  const value = useMemo<number | string | null>(() => {
    if (!queryResult.isSuccess) return null;
    const cell = queryResult.data.rows?.[0]?.[0];
    return cell ? (cell.data as number | string) : null;
  }, [queryResult]);

  return {
    value,
    isLoading: isEnabled && queryResult.isLoading,
    isError: queryResult.isError,
    error: queryResult.isError ? queryResult.error : undefined,
  };
}
