import { getPieAlerts } from '@/domains/visualizations/core/chart-options-processor/translations/pie-series.js';

import type { BuildContext } from '../../../types.js';

/**
 * Pie-specific alerts function that uses the specialized pie alerts logic.
 *
 * @param ctx - Build context; its chart data and `designOptions.dataLimits.seriesCapacity` drive
 *   the check.
 * @returns A slice warning when the pie has more slices (categories, or series when there is no
 *   category) than the series capacity, otherwise an empty array.
 */
export const getPieChartAlerts = (ctx: BuildContext<'pie'>): string[] => {
  const { seriesCapacity } = ctx.designOptions.dataLimits;
  return getPieAlerts(ctx.chartData, seriesCapacity);
};
