import type { BuildContext } from '../../types';
import { SANKEY_LINKS_LIMIT } from '../data/index';

/** Beyond this many stages, labels and links usually become unreadable without stronger filtering. */
const SANKEY_STAGE_SOFT_LIMIT = 6;

/**
 * Returns alert messages for Sankey charts.
 *
 * Side effect: when the chart data was truncated to the links limit, it logs a console warning
 * with the original link count; that case adds no alert.
 *
 * @param ctx - Build context of the Sankey chart; its category data options give the stage count
 *   and its translate function the alert text.
 * @returns The translated alerts: a "too many stages" alert when there are more stages than the
 *   soft limit, otherwise an empty list.
 */
export function getSankeyChartAlerts(ctx: BuildContext<'sankey'>): string[] {
  const { translate } = ctx.extraConfig;
  const alerts: string[] = [];
  const stageCount = ctx.dataOptions.category.length;

  if (stageCount > SANKEY_STAGE_SOFT_LIMIT) {
    alerts.push(
      translate('chart.sankey.alerts.tooManyStages', {
        stageCount: String(stageCount),
        softLimit: String(SANKEY_STAGE_SOFT_LIMIT),
      }),
    );
  }

  if (ctx.chartData.totalLinksBeforeTruncation !== undefined) {
    console.warn(
      `Sankey chart: query returned ${ctx.chartData.totalLinksBeforeTruncation} links; only the first ${SANKEY_LINKS_LIMIT} are displayed.`,
    );
  }

  return alerts;
}
