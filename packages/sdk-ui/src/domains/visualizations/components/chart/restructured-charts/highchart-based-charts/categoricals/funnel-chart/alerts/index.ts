import { getAlerts } from '@/domains/visualizations/core/chart-options-processor/translations/funnel-series.js';

import type { BuildContext } from '../../../types.js';

/**
 * Funnel-specific alerts function that extracts alerts from the funnel series formatting.
 *
 * @param ctx - Build context; its chart data and `designOptions.dataLimits.seriesCapacity` drive
 *   the check.
 * @returns A slice warning when the funnel has more points (categories, or series when there is
 *   no category) than the series capacity, otherwise an empty array.
 */
export const getFunnelChartAlerts = (ctx: BuildContext<'funnel'>): string[] => {
  return getAlerts(ctx.chartData, ctx.designOptions);
};
