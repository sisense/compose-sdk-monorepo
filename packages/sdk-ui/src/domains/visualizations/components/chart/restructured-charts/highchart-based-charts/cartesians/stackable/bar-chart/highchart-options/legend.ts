import type { LegendSettings } from '@/domains/visualizations/core/chart-options-processor/translations/legend-section.js';
import { isLegendOnRight } from '@/domains/visualizations/core/chart-options-processor/translations/legend-section.js';

import type { BuildContext } from '../../../../types.js';
import { getBasicCartesianLegend } from '../../../helpers/highchart-options/legend.js';

/**
 * Builds the `legend` section of a bar chart: the basic cartesian legend, with a right margin when
 * it is on the right and the chart has more than one x-axis column.
 *
 * @param ctx - The build context.
 * @returns The legend settings.
 */
export const getLegend = (ctx: BuildContext<'bar'>): LegendSettings => {
  return withRightMargin(ctx)(getBasicCartesianLegend(ctx.designOptions.legend));
};

/**
 * Add right margin to legend if the chart has multiple x-axis values and the legend is on the right.
 * Needed to avoid overlapping of legend with the chart.
 *
 * @param ctx - The build context; its data options and legend design options are checked.
 * @returns A transformer that sets the legend `margin` to the legend options' margin, or 80 pixels.
 */
function withRightMargin(ctx: BuildContext<'bar'>): (legend: LegendSettings) => LegendSettings {
  const LEGEND_RIGHT_MARGIN = 80;

  return (legend: LegendSettings) => {
    if (ctx.dataOptions.x.length > 1 && isLegendOnRight(ctx.designOptions.legend)) {
      return { ...legend, margin: ctx.designOptions.legend?.margin ?? LEGEND_RIGHT_MARGIN };
    }
    return legend;
  };
}
