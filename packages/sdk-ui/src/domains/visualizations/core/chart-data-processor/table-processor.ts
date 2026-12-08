/* eslint-disable @typescript-eslint/naming-convention */

/* eslint-disable @typescript-eslint/no-use-before-define */
import { isDatetime, isNumber } from '@sisense/sdk-data';

import { parseISOWithTimezoneCheck } from '@/shared/utils/parseISOWithTimezoneCheck';

import { CategoricalDistribution } from './categorical-distribution';
import { Distribution } from './distribution';
import { createCompareValue, RowComparator } from './row-comparator';

/** A comparison that {@link filterBy} applies between a cell and a filter value. */
export type FilterTypes = 'greater' | 'lesser' | 'equal' | 'contains' | 'not equal';

/** A value cells are compared by. */
export type Value = string | number;

/** How {@link filterBy} combines the results of several filters. */
export type BooleanOperator = 'or' | 'and';

/**
 * The value a cell is sorted and compared by, with flags for empty and unparsable values, which
 * always sort last. See `createCompareValue`.
 */
export type CompareValue = {
  value: Value;
  valueUndefined: boolean;
  valueIsNaN: boolean;
  lowercaseValue?: string;
};

/**
 * A cell of a {@link DataTable}: its display text, the value it compares by, its raw value from
 * the query result, and the blur and color the result set for it.
 */
export type ComparableData = {
  readonly displayValue: string;
  compareValue?: CompareValue;
  rawValue?: string | number;
  blur?: boolean;
  color?: string;
};

/** A row of a {@link DataTable}, with one cell per column, in column order. */
export type Row = readonly ComparableData[];

/**
 * A column of a {@link DataTable}: its name, data type, position in each row and sort direction
 * (1 ascending, -1 descending, 0 unsorted).
 */
export type Column = {
  readonly name: string;
  readonly type: string;
  readonly index: number;
  direction: number;
};

/** The in-memory table that chart data is filtered, grouped and sorted in. */
export type DataTable = {
  readonly columns: readonly Column[];
  readonly rows: readonly Row[];
};

/**
 * An aggregation for {@link groupBy}: the source column name, the aggregation (see `Stat` and
 * `CategoricalStat`), and the name of the resulting column.
 */
export type ColumnMeasure = {
  readonly column: string;
  readonly agg: string;
  readonly title: string;
};
/** A {@link ColumnMeasure} with its source column resolved. */
export type AggregationColumn = {
  readonly aggFunc: string;
  readonly aggName: string;
  readonly column: Column;
};

/** Rows grouped by the comma-joined values of their index columns. */
export type IndexedRows = { [key: string]: Row[] };

// methods prefixed with underscore should never be exported
const _orderBy = (rows: readonly Row[], rowComparator: RowComparator) => {
  return rows.slice(0).sort((a: Row, b: Row) => rowComparator.compare(a, b));
};

/**
 * Sorts rows by the given columns and splits them into groups of rows with equal values in those
 * columns. The input array is not reordered.
 *
 * @param rows - The rows to group.
 * @param separateByColumns - The columns whose values define a group, with their sort directions.
 * @returns The groups, in sort order; an empty array when there are no rows.
 */
export const separateBy = (rows: readonly Row[], separateByColumns: Column[]) => {
  if (!(rows && rows.length > 0)) {
    return [];
  }

  const rowComparator = new RowComparator(separateByColumns);
  const sortedRows = _orderBy(rows, rowComparator);

  let rowGroup = [];
  const allGroups = [];
  let prevRow = sortedRows[0];
  for (const row of Array.from(sortedRows)) {
    if (rowComparator.compare(row, prevRow) !== 0) {
      allGroups.push(rowGroup);
      rowGroup = [];
    }
    rowGroup.push(row);
    prevRow = row;
  }
  allGroups.push(rowGroup);
  return allGroups;
};

// The engine's own value, not the formatted text. Re-parsing the text is what turned a date cell
// into epoch milliseconds, or into NaN whenever the mask was not ISO shaped.
const datetimeValueOf = (cell: ComparableData): number => {
  const compared = cell.compareValue?.value;

  return typeof compared === 'number'
    ? compared
    : parseISOWithTimezoneCheck(`${cell.rawValue ?? cell.displayValue}`).valueOf();
};

const _getAggregatedValues = (
  rows: Row[],
  aggregationColumns: AggregationColumn[],
): ComparableData[] => {
  const row: ComparableData[] = [];
  for (const aggregationColumn of aggregationColumns) {
    let value: number;
    const col = aggregationColumn.column;
    const { aggFunc } = aggregationColumn;

    //TODO will need to handle invalid floats
    const dataArray = rows.filter((r) => !!r[col.index] && r[col.index].displayValue !== '');

    // retain first color
    const color = dataArray.find((row) => row !== undefined && row?.[col.index]?.color)?.[col.index]
      ?.color;

    // any points are blur, then keep blur
    const blur = dataArray.some((row) => row[col.index].blur);

    if (isDatetime(col.type)) {
      const data = dataArray.map((r) => datetimeValueOf(r[col.index]));
      value = new Distribution(data).getStat(aggFunc);
    } else if (isNumber(col.type)) {
      // maybe want to use value if it exists before parsing displayValue
      const data = dataArray.map((r) => parseFloat(r[col.index].displayValue));
      value = new Distribution(data).getStat(aggFunc);
    } else {
      const categoricalData = dataArray.map((r) => r[col.index].displayValue);
      value = new CategoricalDistribution(categoricalData).getStat(aggFunc);
    }
    // min and max answer with one of the input cells, so that cell's own text, raw value and
    // compare value are the ones to carry. Any other aggregation has no source cell to carry.
    const sourceCell = isDatetime(col.type)
      ? dataArray.find((r) => datetimeValueOf(r[col.index]) === value)?.[col.index]
      : undefined;

    row.push({
      ...sourceCell,
      displayValue: sourceCell?.displayValue ?? `${value}`,
      ...(color && { color }),
      ...(blur && { blur }),
    });
  }
  return row;
};

/**
 * Sorts the rows of a table by the given columns, each in its own direction. The input table is
 * not mutated.
 *
 * @param table - The table to sort.
 * @param sortColumns - The columns to sort by, in priority order.
 * @returns A table with the same columns and sorted rows, or an empty table (no columns either)
 *   when the input has no rows or no columns.
 */
export const orderBy = (table: DataTable, sortColumns: readonly Column[]) => {
  if (emptyTable(table)) {
    return { columns: [], rows: [] };
  }
  const rowComparator = new RowComparator(sortColumns);
  return { columns: table.columns, rows: _orderBy(table.rows, rowComparator) };
};

/**
 * Groups the rows of a table by the given columns and aggregates the other columns per group.
 * Numeric and datetime columns support every `Stat`; other columns support only the counts.
 * An aggregation whose source column is not in the table is dropped.
 *
 * @param table - The table to group.
 * @param groupByColumns - The columns whose values define a group.
 * @param aggregationColumns - The aggregations to compute per group.
 * @returns A table with one row per group, holding the group columns followed by one number
 *   column per aggregation, sorted by the group columns; an empty table when the input is empty.
 */
export const groupBy = (
  table: DataTable,
  groupByColumns: Column[],
  aggregationColumns: ColumnMeasure[],
) => {
  if (emptyTable(table)) {
    return { rows: [], columns: [] };
  }

  // find columns
  const columnNotFound = { name: 'n/a', type: 'n/a', index: -1, direction: 0 };
  const aggColumnsWithIndex: AggregationColumn[] = aggregationColumns
    .map((c) => {
      return {
        aggFunc: c.agg,
        aggName: c.title,
        column: getColumnByName(table, c.column) || columnNotFound,
      };
    })
    .filter((c) => c.column.index !== -1);

  const allGroups = separateBy(table.rows, groupByColumns);
  const aggNames = aggColumnsWithIndex.map((c) => c.aggName);
  const rows = [];
  for (const group of allGroups) {
    const groupByTitle = getValues(group[0], groupByColumns);
    const aggregationValues = _getAggregatedValues(group, aggColumnsWithIndex);
    const row = groupByTitle.slice(0).concat(aggregationValues);
    rows.push(row);
  }
  const columns: Column[] = groupByColumns.slice(0).concat(
    aggNames.map((name) => {
      return {
        name: name,
        type: 'number',
        index: 0,
        direction: 0,
      };
    }),
  );
  return {
    rows,
    columns: columns.map((c, i) => {
      return { ...c, index: i };
    }),
  };
};

/**
 * Finds a column of a table by its name.
 *
 * @param table - The table to search.
 * @param name - The column name.
 * @returns The first column with that name, or `undefined` when there is none.
 */
export const getColumnByName = (table: DataTable, name: string) => {
  return table.columns.find((column) => column.name === name);
};

/**
 * Finds several columns of a table by their names.
 *
 * @param table - The table to search.
 * @param names - The column names.
 * @returns The columns found, in the order of `names`; names with no column are skipped.
 */
export const getColumnsByName = (table: DataTable, names: string[]): Column[] => {
  const undefinedColumn = {
    name: 'foo',
    type: 'string',
    index: -1,
    direction: 0,
  };
  return names
    .map((name) => getColumnByName(table, name) || undefinedColumn)
    .filter((c) => c !== undefinedColumn);
};

/**
 * Projects a table onto some of its columns.
 *
 * @param table - The table to project.
 * @param selectColumns - The columns to keep, in the order they should appear.
 * @returns A table with the selected columns, re-indexed from 0, and the matching cells.
 */
export const selectColumns = (table: DataTable, selectColumns: Column[]) => {
  const newRows = table.rows.map((row) => {
    return selectColumns.map((col) => row[col.index]);
  });
  const newColumns = selectColumns.map((c, index) => {
    return { ...c, index: index };
  });
  return { columns: newColumns, rows: newRows };
};

/**
 * Keeps the rows of a table that match a set of filters. Filter `i` compares the cell of
 * `filterColumns[i]` with `filterValues[i]` using `filterTypes[i]`. The input table is not
 * mutated.
 *
 * @param table - The table to filter.
 * @param filterColumns - The column each filter applies to.
 * @param filterValues - The value each filter compares with.
 * @param filterTypes - The comparison each filter applies.
 * @param caseInsensitive - Whether text values and cells are lowercased before comparing.
 * @param booleanOperator - `'and'` to keep rows that match every filter, `'or'` to keep rows that
 *   match at least one.
 * @returns A table with the same columns and the matching rows.
 */
export const filterBy = (
  table: DataTable,
  filterColumns: Column[],
  filterValues: Value[],
  filterTypes: FilterTypes[],
  caseInsensitive = true,
  booleanOperator: BooleanOperator = 'and',
) => {
  const filteredRows = table.rows.filter((row) => {
    const matches = filterColumns.filter((column, index) => {
      let filterValue = filterValues[index];
      const filterType = filterTypes[index];
      let displayValue = row[column.index].displayValue;

      if (caseInsensitive && typeof filterValue === 'string') {
        displayValue = displayValue.toLowerCase();
        filterValue = filterValue.toLowerCase();
      }

      const value = createCompareValue(displayValue, column.type).value;
      switch (filterType) {
        case 'contains':
          if (typeof filterValue !== 'string') {
            return false;
          }
          return displayValue.includes(filterValue);
        case 'equal':
          return value === filterValue;
        case 'lesser':
          return value < filterValue;
        case 'greater':
          return value > filterValue;
        case 'not equal':
          return value !== filterValue;
        default:
          return false;
      }
    });
    return booleanOperator === 'and'
      ? // AND
        matches.length === filterColumns.length
      : // OR
        matches.length > 0;
  });
  return {
    columns: table.columns,
    rows: filteredRows,
  };
};

/**
 * Reads the compare value of a cell, computing and caching it on the cell when it is missing.
 * Note that the cache write mutates the row's cell object.
 *
 * @param row - The row holding the cell.
 * @param column - The column of the cell.
 * @returns The compare value, or `undefined` when the column is past the end of the row.
 */
export const getValue = (row: Row, column: Column) => {
  if (!(row && column.index < row.length)) return undefined;
  const data = row[column.index];
  if (!data.compareValue) data.compareValue = createCompareValue(data.displayValue, column.type);
  return data.compareValue.value;
};

/**
 * Checks whether a cell is blurred, for example because it is outside a highlight filter.
 *
 * @param row - The row holding the cell.
 * @param column - The column of the cell.
 * @returns The cell's blur flag, or `undefined` when it has none or the cell is missing.
 */
export const isBlurred = (row: Row, column: Column): boolean | undefined => {
  return row[column.index]?.blur;
};

/**
 * Picks the cells of a row for the given columns.
 *
 * @param row - The row to read.
 * @param columns - The columns to pick.
 * @returns The cells, in the order of `columns`.
 */
export const getValues = (row: Row, columns: readonly Column[]): ComparableData[] => {
  const values = [];
  for (const col of columns) {
    values.push(row[col.index]);
  }
  return values;
};

/**
 * Builds a text key from the cells of a row for the given columns.
 *
 * @param row - The row to read.
 * @param columns - The columns to include.
 * @returns The raw values (or display text when the raw value is falsy) joined with commas.
 */
export const getValuesAsString = (row: Row, columns: readonly Column[]) => {
  return getValues(row, columns)
    .map((c) => c.rawValue || c.displayValue)
    .join(',');
};

/**
 * Groups rows by the values of the given columns, keyed for lookup.
 *
 * @param rows - The rows to group.
 * @param indexColumns - The columns whose values define a group.
 * @returns The groups keyed by {@link getValuesAsString} of their first row; an empty object
 *   when there are no rows.
 */
export const getIndexedRows = (rows: readonly Row[], indexColumns: Column[]): IndexedRows => {
  if (!(rows && rows.length > 0)) {
    return {};
  }
  const allGroups = separateBy(rows, indexColumns);
  const indexedRows: IndexedRows = {};
  for (const group of allGroups) {
    const groupByTitle: string = getValuesAsString(group[0], indexColumns);
    indexedRows[groupByTitle] = group;
  }

  return indexedRows;
};

/**
 * Builds a table of the distinct value combinations of the given columns.
 *
 * @param table - The source table.
 * @param distinctColumns - The columns to take distinct values of.
 * @returns A table with those columns, re-indexed from 0, and one row per distinct combination,
 *   sorted by the columns; an empty table when the input is empty.
 */
export const getDistinctTable = (table: DataTable, distinctColumns: Column[]) => {
  if (emptyTable(table)) {
    return { rows: [], columns: [] };
  }

  const allGroups = separateBy(table.rows, distinctColumns);
  const rows: Row[] = [];
  for (const group of Array.from(allGroups)) {
    const distinctValues = getValues(group[0], distinctColumns);
    rows.push(distinctValues);
  }
  const columns = distinctColumns.map((c, i) => {
    return { ...c, index: i };
  });
  return { rows, columns: columns };
};

/**
 * Checks whether a table has no rows or no columns.
 *
 * @param table - The table to check.
 * @returns `true` when the table has no rows or no columns.
 */
export const emptyTable = (table: DataTable) => {
  return !(table.rows && table.columns && table.rows.length > 0 && table.columns.length > 0);
};
