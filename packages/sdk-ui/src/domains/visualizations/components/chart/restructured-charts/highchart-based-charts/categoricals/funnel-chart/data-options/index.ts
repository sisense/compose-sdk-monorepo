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
import type { FunnelChartDataOptions, FunnelChartDataOptionsInternal } from '../types.js';

/**
 * Data options translators for funnel charts.
 */
export const dataOptionsTranslators = {
  /**
   * Translates funnel chart data options to internal format.
   *
   * @param dataOptions - Public funnel chart data options. When there is a category, only the
   *   first category and the first value are kept; without one, every value is kept.
   * @returns The internal categorical data options.
   */
  translateDataOptionsToInternal: (
    dataOptions: FunnelChartDataOptions,
  ): FunnelChartDataOptionsInternal => {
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
   * Gets attributes from funnel chart data options.
   *
   * @param internalDataOptions - Internal funnel chart data options.
   * @returns The attributes of the category columns, used to build the query.
   */
  getAttributes: (internalDataOptions: FunnelChartDataOptionsInternal): Attribute[] => {
    return getCategoricalAttributes(internalDataOptions);
  },

  /**
   * Gets measures from funnel chart data options.
   *
   * @param internalDataOptions - Internal funnel chart data options.
   * @returns The measures of the value columns, used to build the query.
   */
  getMeasures: (internalDataOptions: FunnelChartDataOptionsInternal): Measure[] => {
    return getCategoricalMeasures(internalDataOptions);
  },

  /**
   * Type guard to check if data options are funnel chart data options.
   *
   * @param dataOptions - Public chart data options of any chart type.
   * @returns `true` when the data options have the categorical shape (`category` and `value`
   *   arrays).
   */
  isCorrectDataOptions: (dataOptions: ChartDataOptions): dataOptions is FunnelChartDataOptions => {
    return isCategoricalChartDataOptions(dataOptions);
  },

  /**
   * Type guard to check if internal data options are funnel chart data options.
   *
   * @param dataOptions - Internal chart data options of any chart type.
   * @returns `true` when the internal data options have the categorical shape (`y` measure
   *   columns and `breakBy` columns).
   */
  isCorrectDataOptionsInternal: (
    dataOptions: ChartDataOptionsInternal,
  ): dataOptions is FunnelChartDataOptionsInternal => {
    return isCategoricalChartDataOptionsInternal(dataOptions);
  },
};
