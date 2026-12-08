import isString from 'lodash-es/isString';

import { seriesSliceWarning } from '@/shared/utils/data-limit-warning';
import { categoriesSliceWarning } from '@/shared/utils/data-limit-warning';

import type { BuildContext } from '../../types.js';
import type { CartesianChartTypes } from '../types.js';

/**
 * Builds the data-limit warnings shared by cartesian charts: one when there are more x-axis
 * categories than the design options allow, and one when there are more series.
 *
 * @param ctx - The build context; its chart data is checked against its design options' data limits.
 * @returns The warning messages, empty when the data fits.
 */
export const getCommonCartesianAlerts = (ctx: BuildContext<CartesianChartTypes>): string[] => {
  const { chartData, designOptions } = ctx;
  const { seriesCapacity, categoriesCapacity } = designOptions.dataLimits;

  const xAxisWarning =
    chartData.xValues.length > categoriesCapacity
      ? categoriesSliceWarning('x', chartData.xValues.length, categoriesCapacity)
      : null;

  const seriesWarning =
    chartData.series.length > seriesCapacity
      ? seriesSliceWarning(chartData.series.length, seriesCapacity)
      : null;

  return [xAxisWarning, seriesWarning].filter(isString);
};
