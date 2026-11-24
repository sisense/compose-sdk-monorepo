import { getCartesianChartOptions } from '@/domains/visualizations/core/chart-options-processor/cartesian/cartesian-chart-options.js';
import type { HighchartsOptionsInternal } from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';

import type { BuildContext } from '../../../types.js';
import type { CartesianChartTypes } from '../../types.js';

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
