import type { BaseMeasure, Cell, DataCell, Element, QueryResultData } from '@sisense/sdk-data';
import type { SimpleColumnType } from '@sisense/sdk-data';
import { isDateMeasure, simpleColumnType } from '@sisense/sdk-data';
import numeral from 'numeral';

import type { JaqlResponse } from '../types.js';

/**
 * The subset of an {@link Element} needed to describe a result column.
 *
 * Query metadata is normally made of full model elements, but columns appended by advanced
 * analytics have no element behind them, so only these three fields are ever available.
 * A measure element additionally carries the aggregation it applies and the attribute it
 * aggregates, which is what tells a date measure apart from a numeric one.
 */
export type ResultColumnMetadata = Pick<Element, 'name' | 'title' | 'type'> &
  Partial<Pick<BaseMeasure, 'attribute' | 'aggregation'>>;

/**
 * Resolves the type of a result column from the element that was queried.
 *
 * @param column - The metadata of the result column.
 * @returns The simple type the column values should be read as.
 */
function resolveResultColumnType(column: ResultColumnMetadata): SimpleColumnType {
  // A min/max over a datetime attribute answers with a date, while every measure type maps to a
  // number. Keyed on the measure shape: the response datatype only echoes back what was sent.
  return isDateMeasure(column) ? 'datetime' : simpleColumnType(column.type);
}

/**
 * Converts a JAQL response to query result data: typed columns and rows of cells with numbers
 * formatted and highlight `blur` flags set.
 *
 * @param result - The JAQL response from the server. Its cells are mutated: see
 * `getQueryResultValues`.
 * @param metadata - The metadata of the result columns, in response column order.
 * @returns The columns (name, title and type) and rows of the query result.
 */
export const getDataFromQueryResult = (
  result: JaqlResponse,
  metadata: readonly ResultColumnMetadata[],
): QueryResultData => {
  const values = getQueryResultValues(result);
  return prepareResultAsColsAndRows(values, metadata);
};

/**
 * Builds query result data from rows of data cells and the column metadata.
 *
 * @param data - The rows of data cells.
 * @param metadata - The metadata of the result columns, in data column order.
 * @returns The columns (name, title and type) and the rows with highlight `blur` flags set.
 */
export function prepareResultAsColsAndRows(
  data: DataCell[][],
  metadata: readonly ResultColumnMetadata[],
): QueryResultData {
  return {
    columns: metadata?.map((d) => ({
      name: d.name,
      // `name` carries the element identity (the physical column), so the display label has to
      // be surfaced separately for consumers rendering result headers. Model elements always
      // resolve `title`, defaulting to `name`.
      title: d.title,
      type: resolveResultColumnType(d),
    })),
    rows: setCellsBlur(data),
  };
}

/**
 * Sets the `blur` property for each cell in a 2D array of data cells based on the `selected` property.
 *
 * @param rows - The 2D array of data cells representing rows and columns.
 * @returns A new 2D array of cells with the `blur` property set.
 */
export function setCellsBlur(rows: DataCell[][]): Cell[][] {
  // A boolean flag indicating whether highlight is enabled on some column.
  let isHighlightEnabledSomeColumn = false;
  // An array indicating whether highlight is enabled per each column.
  const highlightEnabledPerColumn = rows[0]?.map((_value, index) => {
    const isHighlightEnabled = rows.some((r) => 'selected' in r[index]);
    if (isHighlightEnabled) {
      isHighlightEnabledSomeColumn = true;
    }
    return isHighlightEnabled;
  });

  return rows.map((r) => {
    // calculates a single `blur` value for a whole row based on each column (cell) configuration.
    // true: the data value is blurred
    // false: the data value is highlighted
    // undefined: the data value is neutral (neither highlighted nor blurred)
    const blur = !isHighlightEnabledSomeColumn
      ? undefined
      : highlightEnabledPerColumn.some(
          (isHighlightEnabled, columnIndex) => isHighlightEnabled && !r[columnIndex].selected,
        );

    return r.map(
      (d): Cell =>
        blur !== undefined
          ? {
              data: d.data,
              text: d.text,
              blur,
            }
          : { data: d.data, text: d.text },
    );
  });
}

/**
 * Reads the rows of cells from a JAQL response.
 *
 * A single-row response (e.g. a measures-only query) arrives as a flat array of cells and is
 * wrapped into one row. A cell in a column with a `format.number` pattern gets its `text`
 * overwritten with the value formatted by that pattern; this mutates the response cells in place.
 *
 * @param response - The JAQL response from the server: its `values` (the rows of cells, or a flat
 * array of cells for a single row) and its `metadata` (the response columns, carrying the number
 * formats). Both default to empty arrays when missing.
 * @returns The rows of data cells, an empty array when the response has no values.
 */
export function getQueryResultValues(response: JaqlResponse): DataCell[][] {
  let { values = [] } = response;
  const { metadata = [] } = response;
  // fixing measures query result
  if (values[0] && !Array.isArray(values[0])) {
    values = [values as Cell[]];
  }

  for (let i = 0; i < values.length; i++) {
    const row = values[i] as Cell[];

    for (let c = 0; c < row.length; c++) {
      if (metadata[c].format && metadata[c]?.format?.number) {
        row[c].text = numeral(row[c].data).format(metadata[c]?.format?.number);
      }
    }
  }

  return values as DataCell[][];
}
