import type { JaqlSortDirection } from '@sisense/sdk-data';
import { getSortType } from '@sisense/sdk-data';
import { type SortingSettingsChangePayload } from '@sisense/sdk-pivot-ui';
import isEqual from 'lodash-es/isEqual';
import isString from 'lodash-es/isString';

import type { PivotTableDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types';
import type { PivotRowsSort, SortDirection } from '@/types';

/**
 * A sort change for one pivot row: the row's index in the rows data options and its new sort, or
 * `null` to remove the row's existing sort.
 */
export type PivotRowsSortCriteria = {
  rowIndex: number;
  sort: PivotRowsSort | null;
};

/** The sort changes to apply to the pivot rows' data options. */
export type PivotSortCriteria = {
  rows: PivotRowsSortCriteria[];
};

/**
 * Normalizes a row sort to the object shape: a bare direction string becomes `{ direction }`, and
 * an object is returned as is.
 *
 * @param sortType - A sort direction or a pivot row sort.
 * @returns The sort as a pivot row sort object.
 */
export function normalizePivotSort(sortType: SortDirection | PivotRowsSort) {
  return isString(sortType) ? { direction: sortType } : sortType;
}

/**
 * Type guard for the complex pivot sort shape (as opposed to a bare `SortDirection` string).
 *
 * @param sort - The value to check.
 * @returns `true` when the value is an object with a `direction` field.
 */
export function isPivotRowsSort(sort: unknown): sort is PivotRowsSort {
  return typeof sort === 'object' && sort !== null && 'direction' in sort;
}

function getSortBy(
  sortDetails: SortingSettingsChangePayload['sortDetails'],
  dataOptionsInternal: PivotTableDataOptionsInternal,
) {
  return {
    // a missing field yields `NaN`, as `undefined` does in the subtraction
    valuesIndex:
      (sortDetails.field ?? NaN) -
      (dataOptionsInternal.rows || []).length -
      (dataOptionsInternal.columns || []).length,
    columnsMembersPath: Object.values(sortDetails.measurePath || {}),
  };
}

/**
 * Turns a sorting change made in the pivot UI into the row sort changes to apply.
 *
 * A `simple` sort on a row header sorts that row by its own members. A `simple` sort on a value
 * column sorts the first row by that measure, at the clicked column members' path. A `complex`
 * sort sorts rows by the clicked measure and path: it yields the new sort for each selected row,
 * and `null` (sort removed) for an unselected row that was sorted by the same measure and path.
 *
 * @param payload - The pivot's sorting-settings-changed payload: the sort `type`, the per-row
 *   `settings` (direction and whether the row is selected), and the `sortDetails` of the clicked
 *   field and its column members path.
 * @param dataOptionsInternal - The internal pivot data options, used to tell a row field from a
 *   value field and to read each row's current sort.
 * @returns The row sort changes; rows not listed keep their current sort.
 */
export function preparePivotRowsSortCriteriaList(
  payload: SortingSettingsChangePayload,
  dataOptionsInternal: PivotTableDataOptionsInternal,
): PivotRowsSortCriteria[] {
  const { type, settings, sortDetails } = payload;
  if (type === 'simple') {
    const { field } = sortDetails;
    const isSortedByMeasure =
      field !== undefined && field >= (dataOptionsInternal.rows || []).length;

    if (isSortedByMeasure) {
      return [
        {
          rowIndex: 0,
          sort: {
            direction: getSortType(settings[0].direction as JaqlSortDirection),
            by: getSortBy(sortDetails, dataOptionsInternal),
          },
        },
      ];
    }

    // a simple sort without a field targets no row
    if (field === undefined) {
      return [];
    }

    return [
      {
        rowIndex: field,
        sort: {
          direction: getSortType(settings[0].direction as JaqlSortDirection),
        },
      },
    ];
  }

  // 'complex' sorting type
  return settings.reduce((sortCriteriaList: PivotRowsSortCriteria[], sortOptions, index) => {
    const rowDataOption = dataOptionsInternal.rows?.[index];
    const existingRowSort = rowDataOption?.sortType && normalizePivotSort(rowDataOption?.sortType);
    const newSort = {
      direction: getSortType(sortOptions.direction as JaqlSortDirection),
      by: getSortBy(sortDetails, dataOptionsInternal),
    };

    const shouldDisableRowSort = !sortOptions.selected && isEqual(existingRowSort?.by, newSort.by);

    if (shouldDisableRowSort) {
      sortCriteriaList.push({
        rowIndex: index,
        sort: null,
      });
    }

    if (sortOptions.selected) {
      sortCriteriaList.push({
        rowIndex: index,
        sort: newSort,
      });
    }

    return sortCriteriaList;
  }, []);
}
