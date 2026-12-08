/* eslint-disable @typescript-eslint/no-use-before-define */

/* eslint-disable sonarjs/no-ignored-return */
import type { Attribute } from '@sisense/sdk-data';
import { convertSortToSortDirection, isNumber, isSortDirection, Sort } from '@sisense/sdk-data';

import { type SortDirection } from '../../../../types';
import type {
  CartesianChartDataOptionsInternal,
  StyledColumn,
  StyledMeasureColumn,
} from '../chart-data-options/types';
import { getDataOptionTitle } from '../chart-data-options/utils';
import { rownumColumnName } from '../chart-data-processor/table-creators';
import type {
  Column,
  ColumnMeasure,
  DataTable,
  Row,
} from '../chart-data-processor/table-processor';
import {
  getColumnByName,
  getColumnsByName,
  getIndexedRows,
  getValue,
  getValues,
  groupBy,
  isBlurred,
  orderBy,
  selectColumns,
  separateBy,
} from '../chart-data-processor/table-processor';
import { isContinuousDatetimeXAxis } from '../chart-options-processor/cartesian/utils/axis/axis-builders';
import {
  applyFormatPlainText,
  getCompleteNumberFormatConfig,
} from '../chart-options-processor/translations/number-format-config';
import { seriesDataColoringFunction } from './data-coloring';
import type { CartesianChartData, CategoricalXValues, SeriesValueData } from './types';
import { isEnabled } from './utils';

/**
 * Drops the disabled x and y data options, and the break-by options unless exactly one y
 * column is left, since a chart breaks by series only with a single value. The input is not
 * mutated.
 *
 * @param chartDataOptions - The internal cartesian chart data options.
 * @returns A copy of the options with only the columns the chart can use.
 */
export const validateCartesianChartDataOptions = (
  chartDataOptions: CartesianChartDataOptionsInternal,
): CartesianChartDataOptionsInternal => {
  const x = chartDataOptions.x.filter(({ enabled }) => isEnabled(enabled));
  const y = chartDataOptions.y.filter(({ enabled }) => isEnabled(enabled));
  // break by series column only when there is one y column
  const isBreakByAllowed = y.length === 1 && chartDataOptions.breakBy.length > 0;
  const breakBy = isBreakByAllowed ? chartDataOptions.breakBy : [];

  return {
    ...chartDataOptions,
    x,
    y,
    breakBy,
  };
};

/**
 * Creates cartesian data for chart like line/area/bar and others given table of data and options.
 *
 * @param dataOptions - Internal cartesian chart data options.
 * @param dataTable - Data table.
 * @param defaultNumberFormattingEnabled - Whether numeric values get the default number format.
 * @returns Cartesian chart data.
 */
export const cartesianData = (
  dataOptions: CartesianChartDataOptionsInternal,
  dataTable: DataTable,
  defaultNumberFormattingEnabled = true,
): CartesianChartData => {
  if (dataTable.rows.length === 0) {
    return { type: 'cartesian', series: [], xValues: [], xAxisCount: 0 };
  }

  // get various columns lists
  const xAxisCount: number = dataOptions.x.length;
  let xColumns: Column[] = getColumnsByName(
    dataTable,
    dataOptions.x.map(({ column: { name } }) => name),
  );
  // add direction of sorting; a continuous datetime axis needs its points in ascending time order
  const isContinuousTimeAxis = isContinuousDatetimeXAxis(dataOptions.x);
  xColumns = xColumns.map((c, index) => ({
    ...c,
    direction: sortDirection(
      isContinuousTimeAxis ? 'sortAsc' : getCategorySortType(dataOptions.x[index]),
    ),
  }));
  const seriesColumns: Column[] = getColumnsByName(
    dataTable,
    dataOptions.breakBy.map(({ column: { name } }) => name),
  );

  // a measure sort would reorder a continuous datetime axis out of time order, so it is skipped there
  const sortedMeasures = isContinuousTimeAxis
    ? []
    : dataOptions.y.filter(({ sortType }) => sortType && sortType !== 'sortNone');

  const x1Index = xColumns.length > 1 ? 1 : 0;
  const xValuesOrdered = getOrderedXValues(
    dataTable,
    sortedMeasures,
    xColumns,
    xColumns[x1Index]?.direction === 0 ? rownumColumnName : undefined,
  );

  // only support multiple values or breakBy not both
  // interface prevents having a combination of both
  const yColumnNames: string[] = dataOptions.y.map(({ column: { name } }) => name);
  const chartData =
    dataOptions.breakBy.length > 0
      ? withBreakBy(
          dataTable,
          xValuesOrdered,
          xColumns,
          yColumnNames[0],
          seriesColumns,
          dataOptions.breakBy,
          defaultNumberFormattingEnabled,
        )
      : withMultipleValues(dataTable, xValuesOrdered, xColumns, yColumnNames, dataOptions.y);

  const cartesianChartData: CartesianChartData = {
    ...chartData,
    xAxisCount,
    type: 'cartesian',
  };
  return cartesianChartData;
};

const hasSort = (column: object): column is Pick<Attribute, 'getSort'> =>
  'getSort' in column && typeof column.getSort === 'function';

/**
 * Resolves the sort a chart applies on the client to the values of a category.
 *
 * An explicit `sortType` wins. Otherwise the sort of the category attribute, as set with
 * `attribute.sort(...)`, applies. With neither, it returns `undefined`, which {@link sortDirection}
 * treats as ascending.
 *
 * @param category - The normalized category column.
 * @returns The sort type to apply, or `undefined` when none is set.
 */
export const getCategorySortType = (category: StyledColumn): SortDirection | undefined => {
  const { column, sortType } = category;
  if (isSortDirection(sortType)) {
    return sortType;
  }
  const sort = hasSort(column) ? column.getSort() : Sort.None;
  return sort === Sort.None ? undefined : convertSortToSortDirection(sort);
};

/**
 * Converts a sort type into a {@link Column} sort direction.
 *
 * @param sortType - The sort type, or `undefined` when none is set.
 * @returns `0` for `sortNone` (keep the source order), `-1` for `sortDesc`, and `1` (ascending)
 *   for `sortAsc` or `undefined`.
 */
export const sortDirection = (sortType: SortDirection | undefined) => {
  switch (sortType) {
    case 'sortNone': // retain order from source data
      return 0;
    case 'sortDesc':
      return -1;
    case 'sortAsc':
    default: // undefined or explicit does ascending
      return 1;
  }
};

/**
 * Lists the distinct x-axis values (ticks) of a table in display order. With two x columns,
 * the ticks are sorted first by the second-level column (the first one in `xColumns`), then by
 * each sorted measure summed per tick, then by the original row order when `rownumColumnName` is
 * given, and last by the first-level x column in its own direction.
 *
 * @param dataTable - The data table to read the ticks from.
 * @param sortedMeasures - The y data options whose sum orders the ticks, in priority order.
 * @param xColumns - The x-axis columns, with their sort directions.
 * @param rownumColumnName - Name of the row number column to keep the source order by, or
 *   `undefined` to not take the source order into account.
 * @returns One entry per tick, keyed by its comma-joined raw values; a single empty tick when
 *   there are no x columns.
 */
export const getOrderedXValues = (
  dataTable: DataTable,
  sortedMeasures: StyledMeasureColumn[],
  xColumns: Column[],
  rownumColumnName?: string,
): CategoricalXValues[] => {
  // handle special case, when there is no xAxis column
  // xValueOrdered should match index returned by getIndexedRows
  if (xColumns.length === 0) {
    return [{ key: '', xValues: [''], rawValues: [] }];
  }

  const measures: ColumnMeasure[] = sortedMeasures.map(({ column: { name } }) => ({
    column: name,
    agg: 'sum', // any ranking or ordering is by sum
    title: name,
  }));

  // check if source table has a $rownum for sorting
  // if no x specified, the results are going to be empty
  if (rownumColumnName) {
    // aggregate $rownum to min value default ordering of x1 axis
    const rownumMeasure = {
      column: rownumColumnName,
      title: rownumColumnName,
      agg: 'min',
    };
    measures.push(rownumMeasure);
  }

  // aggregate data table by X ignoring series
  const xValueTable = groupBy(dataTable, xColumns, measures);

  const sortColumns = [];
  let x1Index = 0;
  // first sort by X2 if X2 exists panels
  if (xColumns.length === 2) {
    x1Index = 1;
    const x2Index = 0;
    const x2Column = getColumnByName(xValueTable, xColumns[x2Index].name);
    if (x2Column) {
      sortColumns.push(x2Column);
    }
  }
  // optionally order by a value column
  sortedMeasures.map((v) => {
    const IValue = getColumnByName(xValueTable, v.column.name);
    if (IValue) {
      sortColumns.push({
        ...IValue,
        direction: v.sortType === 'sortAsc' ? 1 : -1,
      });
    }
    return v;
  });
  // if source is ordered, then it has priority over X1 column
  if (rownumColumnName) {
    const rownumColumn = getColumnByName(xValueTable, rownumColumnName);
    if (rownumColumn) {
      sortColumns.push(rownumColumn);
    }
  }
  // finally order by X1
  if (xColumns.length > 0) {
    const x1Column = getColumnByName(xValueTable, xColumns[x1Index].name);
    if (x1Column) {
      sortColumns.push(x1Column);
    }
  }

  // sort by sort columns
  const xValueTableOrdered = orderBy(xValueTable, sortColumns);

  // get only x value columns
  const xColumnOnly = getColumnsByName(
    xValueTableOrdered,
    xColumns.map((c) => c.name),
  );
  const orderedTable = selectColumns(xValueTableOrdered, xColumnOnly);

  // create list of key and array of xValues for each tic
  return orderedTable.rows.map((row) => {
    const values = getValues(row, orderedTable.columns);
    const displayValues = values.map((c) => c.displayValue);
    const rawValues = values.map((c) => c.rawValue ?? c.displayValue);
    const compareValues = values.map((c) => c?.compareValue?.value as number);
    const key = rawValues.join(',');
    return { key, xValues: displayValues, rawValues, compareValues: compareValues };
  });
};

/**
 * Get single series value for a row
 * taking into account whether the y-axis column is specified.
 *
 * @param row - Data table row.
 * @param xValue - X-axis value of the row.
 * @param yAggColumn - Y-axis column, if any.
 * @returns Series value.
 */
const getSingleSeriesValue = (
  row: Row,
  xValue: CategoricalXValues,
  yAggColumn: Column | undefined,
) => {
  // use a small value instead of 0 so pie chart can render
  const value = yAggColumn ? (getValue(row, yAggColumn) as number) : 0.00001;
  const { color, rawValue } = row[yAggColumn?.index ?? 0] ?? {};
  const normalizedValue = value === undefined ? NaN : value;

  return {
    // Fallback to computed value when rawValue is not available (e.g., sparse data)
    rawValue: rawValue ?? normalizedValue,
    xValue: xValue.rawValues,
    xDisplayValue: xValue.xValues,
    xCompareValue: xValue.compareValues,
    value: normalizedValue,
    blur: yAggColumn ? isBlurred(row, yAggColumn) : undefined,
    ...(color && { color }),
  };
};

/**
 * Builds series data for multiple measures without break by.
 * If there is no measure specified, returns series of 0 values.
 *
 * @param dataTable - Data table.
 * @param xValuesOrdered - Ordered x-axis values.
 * @param xColumns - X-axis columns.
 * @param yColumnNames - Y-axis column names.
 * @param yDataOptions - Y-axis data options.
 * @returns Series data.
 */
const withMultipleValues = (
  dataTable: DataTable,
  xValuesOrdered: CategoricalXValues[],
  xColumns: Column[],
  yColumnNames: string[],
  yDataOptions: StyledMeasureColumn[],
) => {
  const yAggColumns =
    yColumnNames.length > 0 ? getColumnsByName(dataTable, yColumnNames) : [undefined];
  const optionsByColumn = yDataOptions.reduce<Record<string, StyledMeasureColumn>>((acc, opts) => {
    acc[opts.column.name] = opts;
    return acc;
  }, {});

  // separate rows by series
  const rowsByXColumns = getIndexedRows(dataTable.rows, xColumns);

  // for each value columns create a series
  const seriesValues = yAggColumns.map((yAggColumn) => {
    let seriesYValues = xValuesOrdered.map((xValue): SeriesValueData => {
      const rows = rowsByXColumns[xValue.key];
      // since we aggregated we know it is single number
      // expect one row or none
      const row = rows ? rows[0] : [];
      return getSingleSeriesValue(row, xValue, yAggColumn);
    });

    const yAggColumnName = yAggColumn?.name ?? '';
    const seriesTitle = yAggColumnName ? getDataOptionTitle(optionsByColumn[yAggColumnName]) : '';

    const colorOpts = optionsByColumn[yAggColumnName]?.color;
    if (colorOpts) {
      seriesYValues = seriesDataColoringFunction(seriesYValues, colorOpts);
    }

    return {
      name: yAggColumnName,
      title: seriesTitle,
      data: seriesYValues,
    };
  });

  return { xValues: xValuesOrdered, series: seriesValues };
};

const getSeriesName = (
  row: Row,
  columns: readonly Column[],
  breakBy: StyledColumn[],
  defaultNumberFormattingEnabled: boolean,
) => {
  return getValues(row, columns)
    .map((data, index) => {
      const hasExplicitConfig = breakBy[index].numberFormatConfig !== undefined;
      if (isNumber(columns[index].type) && (defaultNumberFormattingEnabled || hasExplicitConfig)) {
        const numberFormatConfig = getCompleteNumberFormatConfig(breakBy[index].numberFormatConfig);
        return applyFormatPlainText(numberFormatConfig, parseFloat(data.displayValue));
      }
      return data.displayValue;
    })
    .join(',');
};

const getSeriesValues = (row: Row, columns: readonly Column[]) => {
  return getValues(row, columns).map(({ rawValue }) => rawValue);
};

/**
 * Builds series data for a single measure taking into break by.
 * If there is no measure specified, returns series of 0 values.
 *
 * @param dataTable - Data table.
 * @param xValuesOrdered - Ordered x-axis values.
 * @param xColumns - X-axis columns.
 * @param yColumnName - Y-axis column name.
 * @param seriesColumns - Series columns.
 * @param breakBy - Break by category.
 * @param defaultNumberFormattingEnabled - Whether numeric series names get the default number format.
 * @returns Series data.
 */
const withBreakBy = (
  dataTable: DataTable,
  xValuesOrdered: CategoricalXValues[],
  xColumns: Column[],
  yColumnName: string,
  seriesColumns: Column[],
  breakBy: StyledColumn[],
  defaultNumberFormattingEnabled: boolean,
) => {
  const yAggColumn = getColumnByName(dataTable, yColumnName);

  // separate rows by series
  const rowsBySeries = separateBy(dataTable.rows, seriesColumns);

  // for each series, index row by x column values
  const seriesRowsIndexByXValues = rowsBySeries.map((rows) => {
    const firstRow = rows[0];
    return {
      seriesName: getSeriesName(
        // all rows contain same series name
        firstRow,
        seriesColumns,
        breakBy,
        defaultNumberFormattingEnabled,
      ),
      seriesValues: getSeriesValues(firstRow, seriesColumns),
      rowsByXColumns: getIndexedRows(rows, xColumns),
    };
  });

  // for each series create data list of value column
  const seriesValues = seriesRowsIndexByXValues.map((seriesRowsIndexed) => {
    const seriesYValues = xValuesOrdered.map((xValue): SeriesValueData => {
      const rows = seriesRowsIndexed.rowsByXColumns[xValue.key];
      // since we aggregated we know it is single number
      // expect one row or none
      const row = rows ? rows[0] : [];
      return getSingleSeriesValue(row, xValue, yAggColumn);
    });
    return {
      name: seriesRowsIndexed.seriesName,
      data: seriesYValues,
      custom: { rawValue: seriesRowsIndexed.seriesValues },
    };
  });

  return { xValues: xValuesOrdered, series: seriesValues };
};
