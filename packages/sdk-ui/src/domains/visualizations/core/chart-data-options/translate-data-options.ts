import type { Attribute, Measure } from '@sisense/sdk-data';

import { translateCartesianChartDataOptions } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/cartesians/helpers/data-options';
import { updateStyledColumnSortForTable } from '@/domains/visualizations/core/chart-data/table-data';
import { TranslatableError } from '@/infra/translation/translatable-error';

import type { ChartType } from '../../../../types';
import {
  isBoxplot,
  isCartesian,
  isCategorical,
  isIndicator,
  isScatter,
  isScattermap,
} from '../chart-options-processor/translations/types';
import { isRange } from './../chart-options-processor/translations/types';
import { withTrendForecastColumns } from './advanced-analytics-table-columns';
import type {
  adaptMeasuresForQuery,
  AdaptMeasuresForQueryOptions,
} from './apply-styled-options-to-query';
import { getColorConditionMeasures } from './coloring/conditional-coloring';
import { translateBoxplotDataOptions } from './translate-boxplot-data-options';
import { translateRangeChartDataOptions } from './translate-range-data-options';
import { translateScattermapChartDataOptions } from './translate-scattermap-data-options';
import type {
  BoxplotChartCustomDataOptions,
  BoxplotChartDataOptions,
  CartesianChartDataOptions,
  CategoricalChartDataOptions,
  CategoricalChartDataOptionsInternal,
  ChartDataOptions,
  ChartDataOptionsInternal,
  IndicatorChartDataOptions,
  IndicatorChartDataOptionsInternal,
  PivotTableDataOptions,
  PivotTableDataOptionsInternal,
  RangeChartDataOptions,
  ScatterChartDataOptions,
  ScatterChartDataOptionsInternal,
  ScattermapChartDataOptions,
  StyledColumn,
  StyledMeasureColumn,
  TableDataOptions,
  TableDataOptionsInternal,
} from './types';
import {
  isDerivedResultColumn,
  isMeasureColumn,
  normalizeAnyColumn,
  normalizeColumn,
  normalizeMeasureColumn,
  safeMerge,
  translateColumnToMeasure,
} from './utils';
import type { DataColumnNamesMapping } from './validate-data-options';
import { applyUniqueDataColumnsNames } from './validate-data-options';

/**
 * Translates user chart data options to the internal shape of the chart type's family.
 *
 * @param chartType - The chart type the options are for.
 * @param dataOptions - Data options as the user passed them.
 * @returns The internal data options.
 * @throws TranslatableError `errors.unexpectedChartType` for a chart type with no translator here.
 */
export function translateChartDataOptions(
  chartType: ChartType,
  dataOptions: ChartDataOptions,
): ChartDataOptionsInternal {
  if (isCartesian(chartType))
    return translateCartesianChartDataOptions(dataOptions as CartesianChartDataOptions);
  else if (isCategorical(chartType))
    return translateCategoricalChartDataOptions(dataOptions as CategoricalChartDataOptions);
  else if (isIndicator(chartType)) {
    return translateIndicatorChartDataOptions(dataOptions as IndicatorChartDataOptions);
  } else if (isScatter(chartType)) {
    return translateScatterChartDataOptions(dataOptions as ScatterChartDataOptions);
  } else if (isBoxplot(chartType)) {
    return translateBoxplotDataOptions(
      dataOptions as BoxplotChartDataOptions | BoxplotChartCustomDataOptions,
    );
  } else if (isScattermap(chartType)) {
    return translateScattermapChartDataOptions(dataOptions as ScattermapChartDataOptions);
  } else if (isRange(chartType)) {
    return translateRangeChartDataOptions(dataOptions as RangeChartDataOptions);
  } else throw new TranslatableError('errors.unexpectedChartType', { chartType });
}

/**
 * Translates categorical (pie, funnel, treemap, sunburst) data options to the internal shape:
 * `value` becomes `y` and `category` becomes `breakBy`.
 *
 * @param categorical - Categorical data options as the user passed them.
 * @returns The internal data options.
 */
export const translateCategoricalChartDataOptions = (
  categorical: CategoricalChartDataOptions,
): CategoricalChartDataOptionsInternal => {
  return {
    y: categorical.value.map((c) => normalizeMeasureColumn(c)),
    breakBy: categorical.category.map((c) => normalizeColumn(c)),
    seriesToColorMap: categorical.seriesToColorMap,
  };
};

const translateIndicatorChartDataOptions = (
  indicatorChartDataOptions: IndicatorChartDataOptions,
): IndicatorChartDataOptionsInternal => {
  const value = indicatorChartDataOptions.value?.map((c) => normalizeMeasureColumn(c));
  const colorConditionMeasures = getColorConditionMeasures(value?.[0]?.color);

  return {
    value,
    secondary: indicatorChartDataOptions.secondary?.map((c) => normalizeMeasureColumn(c)),
    min: indicatorChartDataOptions.min
      ?.map((c) => normalizeMeasureColumn(c))
      ?.map(withDefaultAggregation('min')),
    max: indicatorChartDataOptions.max
      ?.map((c) => normalizeMeasureColumn(c))
      ?.map(withDefaultAggregation('max')),
    ...(colorConditionMeasures.length && { colorConditionMeasures }),
  };
};

/**
 * Returns a function that applies the default aggregation to the passed value.
 *
 * @param defaultAggregation - The name of the aggregate function to use as the default. For example, `'sum'` or `'count'`.
 * @returns A function that applies the default aggregation to the passed value if the aggregation is not specified.
 */
const withDefaultAggregation =
  (defaultAggregation: string) => (targetColumn: StyledMeasureColumn) => {
    const { column } = targetColumn;
    const aggregation = ('aggregation' in column && column.aggregation) || defaultAggregation;
    return {
      ...targetColumn,
      column: safeMerge(column, { aggregation }),
    };
  };

// TODO: review Styled*Column types for x and y
const translateScatterChartDataOptions = (
  scatter: ScatterChartDataOptions,
): ScatterChartDataOptionsInternal => {
  const { x, y, breakByPoint, breakByColor, size, seriesToColorMap } = scatter;
  return {
    x: x && normalizeAnyColumn(x),
    y: y && normalizeAnyColumn(y),
    breakByPoint: breakByPoint && normalizeColumn(breakByPoint),
    breakByColor: breakByColor && normalizeAnyColumn(breakByColor),
    size: size && normalizeMeasureColumn(size),
    seriesToColorMap: seriesToColorMap,
  };
};

/**
 * `ChartDataOptionsInternal` is a union without a string index; keys are resolved per chart type.
 * Normalizes optional single columns to a one-element array (e.g. scatter).
 *
 * @typeParam T - The column type stored under `key`.
 * @param dataOptions - Internal data options of any chart family.
 * @param key - The data option key to read, e.g. `'x'` or `'breakBy'`.
 * @returns The columns under `key`, as an array; empty when the key is missing.
 */
function getChartDataOptionValuesForKey<T>(
  dataOptions: ChartDataOptionsInternal,
  key: string,
): T[] {
  const value = (dataOptions as Record<string, unknown>)[key];
  if (value == null) return [];
  return Array.isArray(value) ? (value as T[]) : [value as T];
}

/**
 * Styled dimension columns used by charts for the same axes as {@link getAttributes}.
 *
 * @param dataOptions - Internal data options.
 * @param chartType - The chart type, which decides the keys to read.
 * @returns The dimension columns, measure columns left out.
 */
export function getStyledDimensionColumns(
  dataOptions: ChartDataOptionsInternal,
  chartType: ChartType,
): StyledColumn[] {
  let targetDataOptionKeys: string[] = [];

  if (isScatter(chartType)) {
    targetDataOptionKeys = ['x', 'y', 'breakByPoint', 'breakByColor'];
  } else if (isCartesian(chartType) || isCategorical(chartType) || isRange(chartType)) {
    targetDataOptionKeys = ['x', 'breakBy'];
  } else if (isBoxplot(chartType)) {
    targetDataOptionKeys = ['category', 'outliers'];
  } else if (isScattermap(chartType)) {
    targetDataOptionKeys = ['locations'];
  }

  return targetDataOptionKeys
    .flatMap<StyledColumn>((key) => getChartDataOptionValuesForKey<StyledColumn>(dataOptions, key))
    .filter((dataOption) => !isMeasureColumn(dataOption));
}

/**
 * Styled measure columns used by charts for the same axes as {@link getMeasures}.
 *
 * @param dataOptions - Internal data options.
 * @param chartType - The chart type, which decides the keys to read.
 * @returns The measure columns, dimension columns left out.
 */
export function getStyledMeasureColumns(
  dataOptions: ChartDataOptionsInternal,
  chartType: ChartType,
): StyledMeasureColumn[] {
  let targetDataOptionKeys: string[] = [];

  if (isIndicator(chartType)) {
    targetDataOptionKeys = ['value', 'secondary', 'min', 'max', 'colorConditionMeasures'];
  } else if (isScatter(chartType)) {
    targetDataOptionKeys = ['x', 'y', 'breakByColor', 'size'];
  } else if (isCartesian(chartType) || isCategorical(chartType) || isRange(chartType)) {
    targetDataOptionKeys = ['y'];
  } else if (isBoxplot(chartType)) {
    targetDataOptionKeys = [
      'boxMin',
      'boxMedian',
      'boxMax',
      'whiskerMin',
      'whiskerMax',
      'outliersCount',
    ];
  } else if (isScattermap(chartType)) {
    targetDataOptionKeys = ['size', 'colorBy', 'details'];
  }

  return targetDataOptionKeys
    .flatMap<StyledMeasureColumn>((key) =>
      getChartDataOptionValuesForKey<StyledMeasureColumn>(dataOptions, key),
    )
    .filter(isMeasureColumn);
}

/**
 * Lists the attributes a chart queries, from the same keys as {@link getStyledDimensionColumns}.
 *
 * @param dataOptions - Internal data options.
 * @param chartType - The chart type, which decides the keys to read.
 * @returns The attributes, without their styles.
 */
export function getAttributes(
  dataOptions: ChartDataOptionsInternal,
  chartType: ChartType,
): Attribute[] {
  return getStyledDimensionColumns(dataOptions, chartType).map(
    ({ column: attribute }) => attribute as Attribute,
  );
}

/**
 * Lists the measures a chart queries, from the same keys as {@link getStyledMeasureColumns}.
 *
 * @param dataOptions - Internal data options.
 * @param chartType - The chart type, which decides the keys to read.
 * @returns The measures, without their styles.
 */
export function getMeasures(
  dataOptions: ChartDataOptionsInternal,
  chartType: ChartType,
): Measure[] {
  return getStyledMeasureColumns(dataOptions, chartType).map(
    ({ column: measure }) => measure as Measure,
  );
}

/**
 * Translates public {@link TableDataOptions} into the internal shape.
 *
 * @param dataOptions - The table data options to translate.
 * @param options - When `includeTrendAndForecast` is `true` (the default), any measure column
 * carrying `.trend`/`.forecast` is expanded into its base measure plus Trend/Forecast companion
 * columns (reusing {@link adaptMeasuresForQuery} — the same synthesis the narrative path uses).
 * Pass `includeTrendAndForecast: false` to leave `.trend`/`.forecast` unexpanded, e.g. for a
 * caller that wants to decide separately whether/how to expand them.
 *
 * @returns The internal table data options.
 */
export function translateTableDataOptions(
  dataOptions: TableDataOptions,
  options?: AdaptMeasuresForQueryOptions,
): TableDataOptionsInternal {
  const normalized: TableDataOptionsInternal = {
    columns: dataOptions.columns
      .map((c) => normalizeAnyColumn(c))
      .map(updateStyledColumnSortForTable),
  };
  return options?.includeTrendAndForecast === false
    ? normalized
    : withTrendForecastColumns(normalized);
}

/**
 * Returns a shallow copy of the table data options whose measure columns carry
 * unique alias names, paired with the mapping from each unique name to the original name.
 *
 * Pure: neither the input data options nor the user's measure refs are
 * mutated. Each renamed column wraps a fresh measure clone whose prototype is
 * the original measure (so methods like `jaql()` keep working).
 *
 * @param dataOptions - Internal table data options.
 * @returns The new data options, and the mapping of alias names back to the original names.
 */
export function withUniqueMeasureNames(dataOptions: TableDataOptionsInternal): {
  dataOptions: TableDataOptionsInternal;
  mapping: DataColumnNamesMapping;
} {
  const isAliasableMeasureColumn = (
    c: TableDataOptionsInternal['columns'][number],
  ): c is StyledMeasureColumn => !isDerivedResultColumn(c) && isMeasureColumn(c);

  const measureColumns = dataOptions.columns.filter(isAliasableMeasureColumn);
  const { measures: uniqueMeasures, mapping } = applyUniqueDataColumnsNames(
    measureColumns.map(translateColumnToMeasure),
  );

  let measureIdx = 0;
  const columns = dataOptions.columns.map((c) =>
    isAliasableMeasureColumn(c) ? { ...c, column: uniqueMeasures[measureIdx++] } : c,
  );

  return { dataOptions: { ...dataOptions, columns }, mapping };
}

/**
 * Translates pivot table data options to the internal structure.
 *
 * @param dataOptions - Pivot table data options as the user passed them.
 * @returns The internal pivot data options, with every column normalized.
 */
export function translatePivotTableDataOptions(
  dataOptions: PivotTableDataOptions,
): PivotTableDataOptionsInternal {
  return {
    rows: dataOptions.rows?.map((c) => normalizeColumn(c)),
    columns: dataOptions.columns?.map((c) => normalizeColumn(c)),
    values: dataOptions.values?.map((c) => normalizeMeasureColumn(c)),
    grandTotals: dataOptions.grandTotals,
  };
}
