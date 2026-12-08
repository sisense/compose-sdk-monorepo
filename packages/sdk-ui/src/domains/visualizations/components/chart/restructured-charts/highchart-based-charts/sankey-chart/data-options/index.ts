import type { Attribute, Measure } from '@sisense/sdk-data';

import type {
  ChartDataOptions,
  ChartDataOptionsInternal,
  SankeyChartDataOptions,
  SankeyChartDataOptionsInternal,
} from '@/domains/visualizations/core/chart-data-options/types';
import {
  isStyledColumn,
  normalizeColumn,
  normalizeMeasureColumn,
  translateColumnToAttribute,
  translateColumnToMeasure,
} from '@/domains/visualizations/core/chart-data-options/utils';

/**
 * Translates public Sankey data options to the internal format.
 *
 * @param dataOptions - Public Sankey data options.
 * @returns Internal data options with every category column and the value column normalized to
 *   styled columns, and `seriesToColorMap` passed through unchanged.
 */
function translateDataOptionsToInternal(
  dataOptions: SankeyChartDataOptions,
): SankeyChartDataOptionsInternal {
  return {
    category: dataOptions.category.map((c) => normalizeColumn(c)),
    value: normalizeMeasureColumn(dataOptions.value),
    seriesToColorMap: dataOptions.seriesToColorMap,
  };
}

/**
 * Returns all category columns as query attributes.
 *
 * @param internalDataOptions - Internal Sankey data options.
 * @returns One attribute per category column, in stage order, skipping columns that do not
 *   translate to an attribute.
 */
function getAttributes(internalDataOptions: SankeyChartDataOptionsInternal): Attribute[] {
  return internalDataOptions.category.map((c) => translateColumnToAttribute(c)).filter(Boolean);
}

/**
 * Returns the value column as a query measure.
 *
 * @param internalDataOptions - Internal Sankey data options.
 * @returns A single-item list with the measure that sets the link weights.
 */
function getMeasures(internalDataOptions: SankeyChartDataOptionsInternal): Measure[] {
  return [translateColumnToMeasure(internalDataOptions.value)];
}

/**
 * Type guard: checks if data options are SankeyChartDataOptions (public).
 * Key distinction: `value` is a single measure (not an array), `category` has at least two columns
 * (flow stages), and the shape is not Cartesian (`breakBy` is absent).
 *
 * @param dataOptions - Public data options of any chart type.
 * @returns `true` when the data options have the Sankey shape.
 */
function isCorrectDataOptions(
  dataOptions: ChartDataOptions,
): dataOptions is SankeyChartDataOptions {
  if (!('category' in dataOptions && 'value' in dataOptions)) {
    return false;
  }
  if ('breakBy' in dataOptions) {
    return false;
  }
  const { category, value } = dataOptions;
  if (!Array.isArray(category) || Array.isArray(value)) {
    return false;
  }
  if (category.length < 2) {
    return false;
  }
  const isObjectColumn = (col: unknown) =>
    col !== null && col !== undefined && typeof col === 'object' && !Array.isArray(col);
  return category.every(isObjectColumn) && isObjectColumn(value);
}

/**
 * Type guard: checks if internal data options are SankeyChartDataOptionsInternal.
 *
 * @param dataOptions - Internal data options of any chart type.
 * @returns `true` when `category` is a list of styled columns and `value` a single styled column.
 *   Unlike the public guard, it does not require two or more categories.
 */
function isCorrectDataOptionsInternal(
  dataOptions: ChartDataOptionsInternal,
): dataOptions is SankeyChartDataOptionsInternal {
  if (!('category' in dataOptions && 'value' in dataOptions)) {
    return false;
  }
  const { category, value } = dataOptions;
  if (!Array.isArray(category) || Array.isArray(value)) {
    return false;
  }
  return category.every((c) => isStyledColumn(c)) && isStyledColumn(value);
}

/** Translator bundle for converting between public and internal Sankey data options. */
export const dataOptionsTranslators = {
  translateDataOptionsToInternal,
  getAttributes,
  getMeasures,
  isCorrectDataOptions,
  isCorrectDataOptionsInternal,
};
