import type {
  Attribute,
  CalculatedMeasureColumn,
  Column,
  MeasureColumn,
  SortDirection,
} from '@sisense/sdk-data';
import { Sort } from '@sisense/sdk-data';
import { convertSortDirectionToSort } from '@sisense/sdk-data';

import {
  isDerivedResultColumn,
  isMeasureColumn,
} from '@/domains/visualizations/core/chart-data-options/utils';

import type {
  DerivedResultColumn,
  StyledColumn,
  StyledMeasureColumn,
  TableDataOptionsInternal,
} from '../chart-data-options/types';
import type { DataTable, Column as DataTableColumn } from '../chart-data-processor/table-processor';
import {
  emptyTable,
  getColumnByName,
  getColumnsByName,
  selectColumns,
} from '../chart-data-processor/table-processor';

const flatResults = (dimensions: string[], sourceTable: DataTable): DataTable => {
  if (emptyTable(sourceTable)) {
    return { rows: [], columns: [] };
  }
  // create sortable table from row column data
  const tableColumns = getColumnsByName(sourceTable, dimensions);
  // select columns from source table without any aggregation
  return selectColumns(sourceTable, tableColumns);
};

/**
 * Reads the sort of a table data option as a {@link DataTableColumn} sort direction. When the
 * column has a `getSort` method (an attribute or measure), its own sort wins over `sortType`.
 *
 * @param styledColumn - The table data option.
 * @returns `1` for ascending, `-1` for descending, and `0` for unsorted or a derived result
 *   column, which has no sort of its own.
 */
export const unifySortToDirection = (
  styledColumn: StyledColumn | StyledMeasureColumn | DerivedResultColumn,
): number => {
  // Not backed by a queryable Attribute/Measure — has no sort identity.
  if (isDerivedResultColumn(styledColumn)) {
    return 0;
  }
  const { column, sortType } = styledColumn;
  const isAttribute = 'getSort' in column;
  const sort = isAttribute ? (column as Attribute).getSort() : sortType;
  switch (sort) {
    case 'sortAsc':
    case Sort.Ascending:
      return 1;
    case 'sortDesc':
    case Sort.Descending:
      return -1;
    default:
      return 0;
  }
};

/**
 * Copies the sort of the first sorted table data option onto the matching data table column.
 * Note that this mutates that column of the given table in place.
 *
 * @param chartDataOptions - The internal table data options.
 * @param dataTable - The data table to update.
 * @returns The same data table.
 */
export const syncDataTableWithDataOptionsSort = (
  chartDataOptions: TableDataOptionsInternal,
  dataTable: DataTable,
) => {
  const sortedColumn = chartDataOptions.columns.find((c) => unifySortToDirection(c) !== 0);

  if (sortedColumn && !isDerivedResultColumn(sortedColumn)) {
    const tableColumn = getColumnByName(dataTable, sortedColumn.column.name);
    if (tableColumn) {
      tableColumn.direction = unifySortToDirection(sortedColumn);
    }
  }

  return dataTable;
};

/**
 * Updates the sort type of a styled column for table
 * This is needed because sorting for Table is done at the JAQL level (backend)
 * while sorting for other charts is done on the client side in CSDK. I am working on a fix for this.
 *
 * @param styledColumn - The styled column to update.
 * @returns The updated styled column.
 */
export const updateStyledColumnSortForTable = (
  styledColumn: StyledColumn | StyledMeasureColumn,
): StyledColumn | StyledMeasureColumn => {
  if (!('sortType' in styledColumn)) {
    return styledColumn;
  }

  const sortDirection = styledColumn.sortType as SortDirection;
  const sort = convertSortDirectionToSort(sortDirection);

  return {
    ...styledColumn,
    sortType: sortDirection,
    column: getSortedColumn(styledColumn.column, sort),
  };
};

/**
 * Returns the sorted column based on the sort type
 * If the column is not sortable, it returns the column as is.
 *
 * @param column - The column to sort.
 * @param sortType - The sort to apply.
 * @returns A copy of the column with the sort applied, or the column itself when it has no
 *   `sort` method.
 */
function getSortedColumn(
  column: Column | MeasureColumn | CalculatedMeasureColumn,
  sortType: Sort,
): Column | MeasureColumn | CalculatedMeasureColumn {
  return isSortableColumn(column) ? sortColumn(column, sortType) : column;
}

/**
 * Sorts the column based on the sort type.
 *
 * @param column - The column to sort.
 * @param sortType - The sort to apply.
 * @returns The sorted copy of the column; a measure keeps its original title.
 */
function sortColumn(column: SortableColumn, sortType: Sort): SortableColumn {
  const sortedColumn: SortableColumn = column.sort(sortType);
  if (isMeasureColumn(sortedColumn) && isMeasureColumn(column)) {
    sortedColumn.title = column.title; // keep the original title
  }
  return sortedColumn;
}

/**
 * Column that inherits sort function from Attribute.
 */
type SortableColumn = (Column | MeasureColumn | CalculatedMeasureColumn) & {
  sort: Attribute['sort'];
};

/**
 * Type guard to check if the column is sortable.
 *
 * @param column - The column to check.
 * @returns `true` when the column has a `sort` method.
 */
function isSortableColumn(
  column: Column | MeasureColumn | CalculatedMeasureColumn,
): column is SortableColumn {
  return 'sort' in column && typeof (column as Attribute).sort === 'function';
}

/**
 * Applies a click on a table column header to the table data options: the clicked column
 * toggles to descending when it was ascending and to ascending otherwise, and every other column
 * becomes unsorted. Derived result columns are left as they are.
 *
 * Note that this also sets `sortType` on the style objects of the given options in place.
 *
 * @param dataOptions - The internal table data options.
 * @param sortColumn - The data table column that was clicked.
 * @returns New table data options whose columns carry the new sorts.
 */
export const updateInnerDataOptionsSort = (
  dataOptions: TableDataOptionsInternal,
  sortColumn: DataTableColumn,
): TableDataOptionsInternal => {
  return {
    columns: dataOptions.columns.map((styledColumn) => {
      // Not backed by a queryable Attribute/Measure — not sortable, pass through unchanged.
      if (isDerivedResultColumn(styledColumn)) {
        return styledColumn;
      }

      const isNewSortedColumn = styledColumn.column.name === sortColumn.name;

      const currentDirection = unifySortToDirection(styledColumn);
      const newSortType = !isNewSortedColumn
        ? 'sortNone'
        : currentDirection === 1
        ? 'sortDesc'
        : 'sortAsc';
      styledColumn.sortType = newSortType;

      return updateStyledColumnSortForTable(styledColumn);
    }),
  };
};

/**
 * Creates the data of a table chart: the data table projected onto the data option columns, in
 * their order, with the sort of the first sorted column copied onto its table column.
 *
 * @param chartDataOptions - The internal table data options.
 * @param dataTable - The data table to read.
 * @returns The projected table; an empty table when the source is empty.
 */
export const tableData = (
  chartDataOptions: TableDataOptionsInternal,
  dataTable: DataTable,
): DataTable => {
  const tableChartData: DataTable = flatResults(
    chartDataOptions.columns.map((c) => (isDerivedResultColumn(c) ? c.name : c.column.name)),
    dataTable,
  );

  return syncDataTableWithDataOptionsSort(chartDataOptions, tableChartData);
};
