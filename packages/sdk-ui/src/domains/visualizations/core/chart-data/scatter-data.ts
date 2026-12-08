import { isNumber } from '@sisense/sdk-data';

import { isMeasureColumn } from '@/domains/visualizations/core/chart-data-options/utils';

import type {
  ScatterChartDataOptionsInternal,
  StyledColumn,
  StyledMeasureColumn,
} from '../chart-data-options/types';
import type { ComparableData, DataTable, Row } from '../chart-data-processor/table-processor';
import {
  applyFormatPlainText,
  getCompleteNumberFormatConfig,
} from '../chart-options-processor/translations/number-format-config';
import type {
  ScatterAxisCategoriesMap,
  ScatterCategories,
  ScatterChartData,
  ScatterDataRow,
  ScatterDataTable,
} from './types.js';

/** The cell used for a missing x or y value of a scatter point: the value `0`. */
export const defaultScatterDataValue: ComparableData = { displayValue: '0' };

/** The field of a {@link ScatterDataRow} that holds an axis value. */
export type AxisColumnName = 'xAxis' | 'yAxis';

/** The position in each table row of every scatter data option, or `-1` when it is not set. */
export interface DataOptionsIndexes {
  x: number;
  y: number;
  breakByPoint: number;
  breakByColor: number;
  size: number;
}

const getColumnIndex = (
  table: DataTable,
  dataOption?: StyledColumn | StyledMeasureColumn,
): number => {
  if (dataOption) {
    for (let i = 0; i < table.columns.length; i++) {
      if (table.columns[i].name === dataOption.column.name) {
        return i;
      }
    }
  }
  return -1;
};

const defineIndexes = (
  chartDataOptions: ScatterChartDataOptionsInternal,
  dataTable: DataTable,
): DataOptionsIndexes => {
  return {
    x: getColumnIndex(dataTable, chartDataOptions.x),
    y: getColumnIndex(dataTable, chartDataOptions.y),
    breakByPoint: getColumnIndex(dataTable, chartDataOptions.breakByPoint),
    breakByColor: getColumnIndex(dataTable, chartDataOptions.breakByColor),
    size: getColumnIndex(dataTable, chartDataOptions.size),
  };
};

const defineValue = (index: number, row: Row): ComparableData =>
  row[index] || defaultScatterDataValue;

/**
 * Lists the distinct display values of an axis, for a category axis.
 *
 * @param data - The scatter rows.
 * @param axisColumnName - The axis to read.
 * @returns The distinct values, in order of first appearance.
 */
export const buildCategories = (
  data: ScatterDataTable,
  axisColumnName: AxisColumnName,
): string[] => {
  const result = new Set<string>();

  data.forEach((row: ScatterDataRow) => {
    result.add(row[axisColumnName].displayValue);
  });

  return Array.from(result.values());
};

const getCategories = (
  data: ScatterDataRow[],
  axisColumnName: AxisColumnName,
  axis?: StyledColumn | StyledMeasureColumn,
): ScatterCategories => {
  if (axis && !isMeasureColumn(axis)) {
    return buildCategories(data, axisColumnName);
  }
  return undefined;
};

const mapTo = (value: string, index: number): [string, number] => [value, index];

/**
 * Indexes the categories of both axes, to look up the position of a category on its axis.
 *
 * @param xCategories - The x-axis categories, or `undefined` for a numeric axis.
 * @param yCategories - The y-axis categories, or `undefined` for a numeric axis.
 * @returns For each axis, a map from category to its zero-based position; empty for a numeric
 *   axis.
 */
export const createCategoriesMap = (
  xCategories?: ScatterCategories,
  yCategories?: ScatterCategories,
): ScatterAxisCategoriesMap => {
  const xCategoriesMap = new Map<string, number>(xCategories?.map(mapTo));
  const yCategoriesMap = new Map<string, number>(yCategories?.map(mapTo));

  return {
    xCategoriesMap,
    yCategoriesMap,
  };
};

/**
 * Turns the rows of a data table into scatter rows, one per table row. Numeric break-by values
 * get their display text formatted when number formatting applies to them.
 *
 * @param dataOptions - The internal scatter chart data options.
 * @param dataTable - The data table to read.
 * @param defaultNumberFormattingEnabled - Whether numeric break-by values without an explicit
 *   number format get the default one.
 * @returns The scatter rows. A missing x or y value becomes {@link defaultScatterDataValue}; when
 *   a break-by option is not set, its field is an empty object, and `size` is `undefined` when the
 *   size option is not set.
 */
export const groupData = (
  dataOptions: ScatterChartDataOptionsInternal,
  dataTable: DataTable,
  defaultNumberFormattingEnabled = true,
): ScatterDataTable => {
  const indexes = defineIndexes(dataOptions, dataTable);
  const hasPointExplicitConfig = dataOptions.breakByPoint?.numberFormatConfig !== undefined;
  const pointNumFormatConfig =
    dataOptions?.breakByPoint &&
    isNumber(dataOptions.breakByPoint.column.type) &&
    (defaultNumberFormattingEnabled || hasPointExplicitConfig)
      ? getCompleteNumberFormatConfig(dataOptions.breakByPoint?.numberFormatConfig)
      : undefined;
  const hasColorExplicitConfig = dataOptions.breakByColor?.numberFormatConfig !== undefined;
  const colorNumFormatConfig =
    dataOptions?.breakByColor &&
    (isMeasureColumn(dataOptions.breakByColor) || isNumber(dataOptions.breakByColor.column.type)) &&
    (defaultNumberFormattingEnabled || hasColorExplicitConfig)
      ? getCompleteNumberFormatConfig(dataOptions.breakByColor?.numberFormatConfig)
      : undefined;

  return dataTable.rows.map((row) => {
    const byPointData = { ...row[indexes.breakByPoint] };
    if (pointNumFormatConfig)
      byPointData.displayValue = applyFormatPlainText(
        pointNumFormatConfig,
        byPointData.compareValue
          ? (byPointData.compareValue.value as number)
          : parseFloat(byPointData.displayValue),
      );
    const byColorData = { ...row[indexes.breakByColor] };
    if (colorNumFormatConfig)
      byColorData.displayValue = applyFormatPlainText(
        colorNumFormatConfig,
        byColorData.compareValue
          ? (byColorData.compareValue.value as number)
          : parseFloat(byColorData.displayValue),
      );

    return {
      xAxis: defineValue(indexes.x, row),
      yAxis: defineValue(indexes.y, row),
      breakByPoint: byPointData,
      breakByColor: byColorData,
      size: row[indexes.size],
    };
  });
};

/**
 * Creates data for scatter charts given chart data table and data options.
 *
 * @param dataOptions - Data options for scatter chart.
 * @param dataTable - Chart data table.
 * @param defaultNumberFormattingEnabled - Whether numeric break-by values without an explicit
 *   number format get the default one.
 * @returns Scatter chart data.
 */
export const scatterData = (
  dataOptions: ScatterChartDataOptionsInternal,
  dataTable: DataTable,
  defaultNumberFormattingEnabled = true,
): ScatterChartData => {
  // TODO consider applyNullMask
  const scatterDataTable = groupData(dataOptions, dataTable, defaultNumberFormattingEnabled);

  const { x: xAxis, y: yAxis } = dataOptions;

  const xCategories = getCategories(scatterDataTable, 'xAxis', xAxis);
  const yCategories = getCategories(scatterDataTable, 'yAxis', yAxis);

  return {
    type: 'scatter',
    scatterDataTable,
    xCategories,
    yCategories,
  };
};
