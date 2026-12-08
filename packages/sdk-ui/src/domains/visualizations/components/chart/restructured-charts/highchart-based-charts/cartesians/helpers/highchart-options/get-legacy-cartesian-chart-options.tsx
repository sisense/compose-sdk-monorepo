import { getCartesianChartOptions } from '@/domains/visualizations/core/chart-options-processor/cartesian/cartesian-chart-options.js';
import type { HighchartsOptionsInternal } from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';

import type { BuildContext } from '../../../types.js';
import type { CartesianChartTypes } from '../../types.js';

/**
 * Builds the full Highcharts options of a cartesian chart through the legacy chart options
 * processor. Chart builders use it for the sections they have not moved to their own code yet.
 *
 * @param ctx - The build context.
 * @param chartType - The cartesian chart type to build.
 * @returns The Highcharts options.
 */
export const getLegacyCartesianChartOptions = (
  ctx: BuildContext<CartesianChartTypes>,
  chartType: CartesianChartTypes,
): HighchartsOptionsInternal => {
  const cartesianChartOptions = getCartesianChartOptions(
    ctx.chartData,
    chartType,
    ctx.designOptions,
    ctx.dataOptions,
    ctx.extraConfig.translate,
    ctx.extraConfig.themeSettings,
    ctx.extraConfig.dateFormatter,
  );

  return cartesianChartOptions.options;
};
