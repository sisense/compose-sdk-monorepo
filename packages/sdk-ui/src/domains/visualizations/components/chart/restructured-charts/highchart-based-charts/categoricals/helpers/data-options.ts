import type {
  Attribute,
  CalculatedMeasureColumn,
  Column,
  Measure,
  MeasureColumn,
} from '@sisense/sdk-data';
import flow from 'lodash-es/flow';

import type {
  CategoricalChartDataOptions,
  CategoricalChartDataOptionsInternal,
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
import {
  withCategoryLimitation,
  withValueLimitation,
} from '@/domains/visualizations/core/chart-data-options/validate-data-options/validate-categorical-data-options';

/**
 * Translates categorical chart data options to internal format.
 *
 * @param dataOptions - Public categorical data options.
 * @returns The internal data options: the normalized `value` columns become `y` and the
 *   normalized `category` columns become `breakBy`.
 */
export function translateCategoricalDataOptionsToInternal(
  dataOptions: CategoricalChartDataOptions,
): CategoricalChartDataOptionsInternal {
  return {
    y: dataOptions.value.map((c) => normalizeMeasureColumn(c)),
    breakBy: dataOptions.category.map((c) => normalizeColumn(c)),
    seriesToColorMap: dataOptions.seriesToColorMap,
  };
}

/**
 * Gets attributes from categorical chart data options.
 *
 * @param internalDataOptions - Internal categorical data options.
 * @returns The attributes of the `breakBy` (category) columns, used to build the query.
 */
export function getCategoricalAttributes(
  internalDataOptions: CategoricalChartDataOptionsInternal,
): Attribute[] {
  return [...internalDataOptions.breakBy.map(getColumn)].filter(isAttributeColumn) as Attribute[];
}

/**
 * Gets measures from categorical chart data options.
 *
 * @param internalDataOptions - Internal categorical data options.
 * @returns The measures of the `y` (value) columns, used to build the query.
 */
export function getCategoricalMeasures(
  internalDataOptions: CategoricalChartDataOptionsInternal,
): Measure[] {
  return internalDataOptions.y.map(getColumn).filter(isMeasureColumn) as Measure[];
}

/**
 * Type guard to check if data options are categorical chart data options.
 *
 * @param dataOptions - Public chart data options of any chart type.
 * @returns `true` when both `category` and `value` are arrays.
 */
export function isCategoricalChartDataOptions(
  dataOptions: ChartDataOptions,
): dataOptions is CategoricalChartDataOptions {
  return (
    'category' in dataOptions &&
    'value' in dataOptions &&
    Array.isArray((dataOptions as CategoricalChartDataOptions).category) &&
    Array.isArray((dataOptions as CategoricalChartDataOptions).value)
  );
}

/**
 * Type guard to check if internal data options are categorical chart data options.
 *
 * @param dataOptions - Internal chart data options of any chart type.
 * @returns `true` when every `y` entry holds a measure column and every `breakBy` entry is a
 *   styled column.
 */
export function isCategoricalChartDataOptionsInternal(
  dataOptions: ChartDataOptionsInternal,
): dataOptions is CategoricalChartDataOptionsInternal {
  return (
    dataOptions &&
    'y' in dataOptions &&
    Array.isArray(dataOptions.y) &&
    dataOptions.y.every(isMeasureColumn) &&
    'breakBy' in dataOptions &&
    Array.isArray(dataOptions.breakBy) &&
    dataOptions.breakBy.every(isStyledColumn)
  );
}

/**
 * Returns the column from the styled column.
 *
 * @param styledColumn - Column wrapped with its style settings.
 * @returns The bare column, without the style settings.
 */
function getColumn(
  styledColumn: StyledColumn | StyledMeasureColumn,
): MeasureColumn | CalculatedMeasureColumn | Column {
  return styledColumn.column;
}

/**
 * Checks if the column is an attribute column.
 *
 * @param column - Measure or attribute column.
 * @returns `true` when the column is not a measure column.
 */
function isAttributeColumn(
  column: MeasureColumn | CalculatedMeasureColumn | Column,
): column is Column {
  return !isMeasureColumn(column);
}

/**
 * Column limits of {@link withDataOptionsLimitations}.
 */
type DataOptionsLimits = {
  /** The maximum number of `category` columns kept. */
  maxCategories: number;
  /** The maximum number of `value` columns kept. */
  maxValues: number;
};

/**
 * Creates a transformer that caps the number of category and value columns of a chart.
 *
 * Extra columns are dropped from the end, and a console warning names the limit.
 *
 * @param limits - Limits to apply: `maxCategories` is the maximum number of `category`
 *   columns and `maxValues` the maximum number of `value` columns kept.
 * @returns A transformer that returns a copy of the data options with only the first
 *   `maxCategories` categories and the first `maxValues` values.
 */
export function withDataOptionsLimitations(
  limits: DataOptionsLimits,
): (dataOptions: CategoricalChartDataOptions) => CategoricalChartDataOptions {
  const { maxCategories, maxValues } = limits;
  return flow(withCategoryLimitation(maxCategories), withValueLimitation(maxValues));
}
