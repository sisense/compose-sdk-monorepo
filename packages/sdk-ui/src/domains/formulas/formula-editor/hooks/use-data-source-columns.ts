import { useMemo } from 'react';

import type { DataSource } from '@sisense/sdk-data';

import { useGetDataSourceFields } from '@/domains/data-browser/data-source-dimensional-model';

import { columnFromField } from '../core/data-source-columns';
import type { FormulaColumn } from '../types';

/**
 * A data source's columns, as the editor lists them: every field, with no `count`, so the query asks
 * for up to 9999 — a lower cap leaves large models' columns out.
 *
 * @param dataSource - The data source to list.
 * @param enabled - Whether to load them; off when the host passes columns of its own.
 * @returns The columns, and whether they are still loading.
 */
export function useDataSourceColumns(
  dataSource: DataSource | undefined,
  enabled = true,
): { columns: FormulaColumn[]; isLoading: boolean } {
  const { dataSourceFields, isLoading } = useGetDataSourceFields({
    dataSource,
    enabled: enabled && !!dataSource,
  });
  const columns = useMemo(
    () =>
      dataSource ? (dataSourceFields ?? []).map((field) => columnFromField(field, dataSource)) : [],
    [dataSourceFields, dataSource],
  );
  // A query that never runs reads as loading; only one that was asked for can be.
  return { columns, isLoading: enabled && isLoading };
}
