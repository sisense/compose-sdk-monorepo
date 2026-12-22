import type { HighchartsOptionsInternal } from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';

import type { BuildContext } from '../../../../types.js';
import { getLegacyCartesianChartOptions } from '../../../helpers/highchart-options/get-legacy-cartesian-chart-options.js';

/**
 * Build plot options for streamgraph charts.
 *
 * Configures series-level defaults including:
 * - Series labels with adaptive sizing.
 * - Accessibility settings.
 * - Streamgraph-specific stacking.
 *
 * @param ctx - Build context; `designOptions.line.width` (default 1) sets the area boundary width
 *   and `designOptions.seriesTitles` the in-stream series labels.
 * @returns The `plotOptions` section: the area chart plot options with the `series` entry
 *   switched to `stream` stacking, full fill opacity and series labels sized from 5 to 15 px.
 */
export const getPlotOptions = (
  ctx: BuildContext<'streamgraph'>,
): HighchartsOptionsInternal['plotOptions'] => {
  // temporary inherit plot options from area chart until it will be refactored and decomposed to reuse common parts
  const areaPlotOptions = getLegacyCartesianChartOptions(ctx, 'area').plotOptions;
  if (!areaPlotOptions) {
    throw new Error('Area chart options have no plot options');
  }

  const lineWidth = ctx.designOptions.line?.width ?? 1;

  return {
    ...areaPlotOptions,
    series: {
      ...areaPlotOptions.series,
      // Streamgraph uses 'stream' stacking mode (Highcharts specific)
      stacking: 'stream',
      // Line style (applies to area boundaries)
      lineWidth,
      fillOpacity: 1, // Full opacity for areas
      label: {
        enabled: ctx.designOptions.seriesTitles?.enabled ?? true,
        minFontSize: 5,
        maxFontSize: 15,
        style: ctx.designOptions.seriesTitles?.textStyle,
      },
    },
  };
};
