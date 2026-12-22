import type {
  Attribute,
  CalculatedMeasureColumn,
  Column,
  Measure,
  MeasureColumn,
} from '@sisense/sdk-data';
import isArray from 'lodash-es/isArray';

import type {
  CartesianChartDataOptionsInternal,
  ChartDataOptions,
  ChartDataOptionsInternal,
  StyledColumn,
  StyledMeasureColumn,
} from '@/domains/visualizations/core/chart-data-options/types';
import {
  isMeasureColumn,
  isStyledColumn,
  normalizeColumn,
  normalizeMeasureColumn,
} from '@/domains/visualizations/core/chart-data-options/utils';
import type { CartesianChartDataOptions } from '@/types';

import type { ChartBuilder } from '../../../types.js';

/**
 * Translates the data options for cartesian charts to internal format.
 *
 * @param dataOptions - The cartesian data options a user passes to the chart.
 * @returns The internal data options: `category` becomes `x` and `value` becomes `y`, each column
 *   normalized to a styled column, and a missing `breakBy` becomes an empty array.
 */
export const translateCartesianChartDataOptions = (
  dataOptions: CartesianChartDataOptions,
): CartesianChartDataOptionsInternal => {
  return {
    x: dataOptions.category.map((c) => normalizeColumn(c)),
    y: dataOptions.value.map((c) => normalizeMeasureColumn(c)),
    // breakBy may be undefined. If so, default to empty array
    breakBy: dataOptions.breakBy?.map((c) => normalizeColumn(c)) || [],
    seriesToColorMap: dataOptions.seriesToColorMap,
  };
};

/**
 * Returns the attributes from the internal data options for cartesian charts.
 *
 * @param internalDataOptions - The internal cartesian data options.
 * @returns The attributes of the x-axis and break-by columns, in that order.
 */
export function getCartesianAttributes(
  internalDataOptions: CartesianChartDataOptionsInternal,
): Attribute[] {
  return [
    ...internalDataOptions.x.map(getColumn),
    ...internalDataOptions.breakBy.map(getColumn),
  ].filter(isAttributeColumn) as Attribute[];
}

/**
 * Returns the measures from the internal data options for cartesian charts.
 *
 * @param internalDataOptions - The internal cartesian data options.
 * @returns The measures of the y-axis columns.
 */
export function getCartesianMeasures(
  internalDataOptions: CartesianChartDataOptionsInternal,
): Measure[] {
  return internalDataOptions.y.map(getColumn).filter(isMeasureColumn) as Measure[];
}

/**
 * Checks if the data options are correct for cartesian charts.
 *
 * @param dataOptions - The data options of any chart type.
 * @returns `true` when `category`, `value` and `breakBy` are all arrays.
 */
export function isCartesianChartDataOptions(
  dataOptions: ChartDataOptions,
): dataOptions is CartesianChartDataOptions {
  return (
    'category' in dataOptions &&
    isArray(dataOptions.category) &&
    'value' in dataOptions &&
    isArray(dataOptions.value) &&
    'breakBy' in dataOptions &&
    isArray(dataOptions.breakBy)
  );
}

/**
 * Checks if the internal data options are correct for cartesian charts.
 *
 * @param dataOptions - The internal data options of any chart type.
 * @returns `true` when `x`, `y` and `breakBy` are all arrays of styled columns.
 */
export function isCartesianChartDataOptionsInternal(
  dataOptions: ChartDataOptionsInternal,
): dataOptions is CartesianChartDataOptionsInternal {
  return (
    'x' in dataOptions &&
    isArray(dataOptions.x) &&
    dataOptions.x.every(isStyledColumn) &&
    'y' in dataOptions &&
    isArray(dataOptions.y) &&
    dataOptions.y.every(isStyledColumn) &&
    'breakBy' in dataOptions &&
    isArray(dataOptions.breakBy) &&
    dataOptions.breakBy.every(isStyledColumn)
  );
}

/**
 * Returns the column from the styled column.
 *
 * @param styledColumn - A styled column or styled measure column.
 * @returns The column it wraps.
 */
function getColumn(
  styledColumn: StyledColumn | StyledMeasureColumn,
): MeasureColumn | CalculatedMeasureColumn | Column {
  return styledColumn.column;
}

/**
 * Checks if the column is an attribute column.
 *
 * @param column - A column from the data options.
 * @returns `true` when the column is not a measure.
 */
export function isAttributeColumn(
  column: MeasureColumn | CalculatedMeasureColumn | Column,
): column is Column {
  return !isMeasureColumn(column);
}

/**
 * Checks if the chart should have Y2 axis.
 *
 * @param dataOptions - The internal cartesian data options.
 * @returns `true` when at least one value is set to show on the right axis.
 */
export function shouldHaveY2Axis(dataOptions: CartesianChartDataOptionsInternal): boolean {
  return dataOptions.y.some((y) => y.showOnRightAxis);
}

/**
 * The data-options part of every cartesian chart type's builder: `line`, `area`, `bar`, `column`,
 * `polar` and `streamgraph` all read the same shape, so they share one constant.
 *
 * It is named rather than written inline in each builder because `CHART_DATA_OPTIONS`
 * (`restructured-charts/chart-data-options-map.ts`) collects these constants on their own: a
 * reader that only translates data options for a chart type must not reach that type's renderer,
 * which importing its builder would do.
 */
export const cartesianDataOptions: ChartBuilder<'line'>['dataOptions'] = {
  translateDataOptionsToInternal: translateCartesianChartDataOptions,
  getAttributes: getCartesianAttributes,
  getMeasures: getCartesianMeasures,
  isCorrectDataOptions: isCartesianChartDataOptions,
  isCorrectDataOptionsInternal: isCartesianChartDataOptionsInternal,
};
