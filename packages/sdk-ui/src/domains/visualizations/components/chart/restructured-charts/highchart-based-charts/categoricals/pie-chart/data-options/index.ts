import type { Attribute, Measure } from '@sisense/sdk-data';

import type {
  ChartDataOptions,
  ChartDataOptionsInternal,
} from '@/domains/visualizations/core/chart-data-options/types.js';

import {
  getCategoricalAttributes,
  getCategoricalMeasures,
  isCategoricalChartDataOptions,
  isCategoricalChartDataOptionsInternal,
  translateCategoricalDataOptionsToInternal,
  withDataOptionsLimitations,
} from '../../helpers/data-options.js';
import type { PieChartDataOptions, PieChartDataOptionsInternal } from '../types.js';

/**
 * Data options translators for pie charts.
 */
export const dataOptionsTranslators = {
  /**
   * Translates pie chart data options to internal format.
   *
   * @param dataOptions - Public pie chart data options. When there is a category, only the
   *   first category and the first value are kept; without one, every value is kept.
   * @returns The internal categorical data options.
   */
  translateDataOptionsToInternal: (
    dataOptions: PieChartDataOptions,
  ): PieChartDataOptionsInternal => {
    // [categories:1, values:1] || [categories:0, values:any]
    const limitedDataOptions =
      dataOptions.category.length > 0
        ? withDataOptionsLimitations({
            maxCategories: 1,
            maxValues: 1,
          })(dataOptions)
        : dataOptions;
    return translateCategoricalDataOptionsToInternal(limitedDataOptions);
  },

  /**
   * Gets attributes from pie chart data options.
   *
   * @param internalDataOptions - Internal pie chart data options.
   * @returns The attributes of the category columns, used to build the query.
   */
  getAttributes: (internalDataOptions: PieChartDataOptionsInternal): Attribute[] => {
    return getCategoricalAttributes(internalDataOptions);
  },

  /**
   * Gets measures from pie chart data options.
   *
   * @param internalDataOptions - Internal pie chart data options.
   * @returns The measures of the value columns, used to build the query.
   */
  getMeasures: (internalDataOptions: PieChartDataOptionsInternal): Measure[] => {
    return getCategoricalMeasures(internalDataOptions);
  },

  /**
   * Type guard to check if data options are pie chart data options.
   *
   * @param dataOptions - Public chart data options of any chart type.
   * @returns `true` when the data options have the categorical shape (`category` and `value`
   *   arrays).
   */
  isCorrectDataOptions: (dataOptions: ChartDataOptions): dataOptions is PieChartDataOptions => {
    return isCategoricalChartDataOptions(dataOptions);
  },

  /**
   * Type guard to check if internal data options are pie chart data options.
   *
   * @param dataOptions - Internal chart data options of any chart type.
   * @returns `true` when the internal data options have the categorical shape (`y` measure
   *   columns and `breakBy` columns).
   */
  isCorrectDataOptionsInternal: (
    dataOptions: ChartDataOptionsInternal,
  ): dataOptions is PieChartDataOptionsInternal => {
    return isCategoricalChartDataOptionsInternal(dataOptions);
  },
};
