/* eslint-disable @typescript-eslint/no-use-before-define */
import type { Cell, Data } from '@sisense/sdk-data';
import { isDatetime } from '@sisense/sdk-data';

import { NOT_AVAILABLE_DATA_VALUE } from '@/shared/const.js';

import { createCompareValue } from './row-comparator.js';
import type { ComparableData, DataTable } from './table-processor.js';

// for item table, index of original source of data is stored
// in a column, and it is not changed by filtering or sorting
export const itemIndexColumnName = '$itemIndex';

/** A column of {@link TableData}: its name and data type. */
export type TableColumn = {
  readonly name: string;
  readonly type: string;
};

/**
 * Raw tabular data with every cell given as text, in the shape of a generated JAQL query result.
 */
export type TableData = {
  columns: readonly TableColumn[];
  rows: readonly (readonly string[])[];
};

/**
 * Turns raw tabular data into a sortable {@link DataTable}, with no row number column.
 *
 * @param tableData - The columns and text rows to convert.
 * @returns The data table; every column starts unsorted.
 */
export const createSortableTable = (tableData: TableData) => {
  const columns = tableData.columns.map((c) => {
    return { name: c.name, type: c.type };
  });
  const rows = tableData.rows;
  return createSortableFromColumnsRows(columns, rows);
};

/**
 * Turns raw columns and text rows into a sortable {@link DataTable}. A missing or empty cell
 * becomes an empty display value, and compare values are left to be computed on first use.
 *
 * @param columns - The columns of the data.
 * @param rows - The rows, each holding one text per column.
 * @param rownumColumn - Name of an extra number column to append, which holds the zero-based
 *   original position of each row. No such column is added when omitted.
 * @returns The data table; every column starts unsorted.
 */
export const createSortableFromColumnsRows = (
  columns: TableData['columns'],
  rows: TableData['rows'],
  rownumColumn?: string,
) => {
  let rownum = 0;
  const sortableRows = rows.map((row) => {
    const sortableRow = columns.map((column, index) => {
      return {
        displayValue: row[index] || '',
      };
    });
    if (rownumColumn) {
      sortableRow.push({
        displayValue: `${rownum++}`,
      });
    }
    return sortableRow;
  });
  const sortableColumns = columns.map((column, index) => {
    return {
      name: column.name,
      type: column.type,
      index: index,
      direction: 0,
    };
  });
  if (rownumColumn) {
    sortableColumns.push({
      name: rownumColumn,
      type: 'number',
      index: sortableColumns.length,
      direction: 0,
    });
  }
  return {
    columns: sortableColumns,
    rows: sortableRows,
  };
};

type RowValue = Data['rows'][number][number];
/**
 * Checks whether a value of a query result row is a {@link Cell} object rather than a bare value.
 *
 * @param rowValue - The row value to check.
 * @returns `true` when the value is an object with a `data` property.
 */
export const isCell = (rowValue: RowValue): rowValue is Cell => {
  return rowValue instanceof Object && 'data' in rowValue;
};

/**
 * Checks whether a data table has no rows.
 *
 * @param dataTable - The table to check.
 * @returns `true` when the table has no rows, whatever its columns.
 */
export const isDataTableEmpty = (dataTable: DataTable): boolean => {
  return dataTable.rows.length === 0;
};

export const rownumColumnName = '$rownum';

/**
 * Turns query result data into a sortable {@link DataTable}, computing each cell's compare value
 * up front. A {@link Cell} keeps its raw value, text, blur and color; a bare datetime value gets
 * an ISO raw value. A {@link rownumColumnName} number column holding the one-based original
 * position of each row is always appended, so that the original order can be restored later.
 *
 * @param data - The query result data.
 * @returns The data table; every column starts unsorted.
 */
export const createDataTableFromData = (data: Data): DataTable => {
  let rownum = 0;
  const sortableRows = data.rows.map((row) => {
    const sortableRow = data.columns.map((column, index): ComparableData => {
      const rowValue = row[index];
      if (isCell(rowValue)) {
        // a live source returns a NULL as `{ data: null }`
        let convertableValue = `${rowValue.data ?? ''}`;
        // when date uses time aggregate (e.g. 15min), then ignore the date
        if (isDatetime(column.type)) {
          const aggDatePrefix = '1111-11-11T';
          const epocZeroDate = '1970-01-01T';
          if (convertableValue.startsWith(aggDatePrefix)) {
            convertableValue = convertableValue.replace(aggDatePrefix, epocZeroDate);
          }
        }
        return {
          rawValue: rowValue.data,
          displayValue: rowValue.text ?? convertableValue,
          compareValue: createCompareValue(convertableValue, column.type),
          ...(rowValue.blur !== undefined ? { blur: rowValue.blur } : {}),
          ...(rowValue.color ? { color: rowValue.color } : {}),
        };
      }
      let compareValue;
      let rawValue;
      if (isDatetime(column.type)) {
        if (rowValue === NOT_AVAILABLE_DATA_VALUE) {
          compareValue = { value: rowValue, valueUndefined: false, valueIsNaN: true };
          rawValue = rowValue;
        } else {
          compareValue = createCompareValue(`${rowValue}`, column.type);
          rawValue = new Date(compareValue.value).toISOString();
        }
      }
      return {
        rawValue: rawValue ?? rowValue,
        displayValue: `${rowValue ?? ''}`,
        compareValue,
      };
    });
    if (rownumColumnName) {
      rownum++;
      sortableRow.push({
        displayValue: `${rownum}`,
        rawValue: rownum,
      });
    }
    return sortableRow;
  });
  const sortableColumns = data.columns.map((column, index) => {
    return {
      name: column.name,
      type: column.type,
      index: index,
      direction: 0,
    };
  });
  if (rownumColumnName) {
    sortableColumns.push({
      name: rownumColumnName,
      type: 'number',
      index: sortableColumns.length,
      direction: 0,
    });
  }
  return {
    columns: sortableColumns,
    rows: sortableRows,
  };
};
