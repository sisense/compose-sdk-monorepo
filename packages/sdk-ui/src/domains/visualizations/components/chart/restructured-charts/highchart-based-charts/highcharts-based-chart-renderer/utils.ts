import type { ChartType } from '@/types';

import type { HighchartBasedChartTypes } from '../types.js';

/**
 * Checks if a chart type is rendered by the Highcharts-based chart renderer.
 *
 * The list must stay in sync with {@link HighchartBasedChartTypes}.
 *
 * @param chartType - Chart type to check.
 * @returns `true` when the chart type is one of the Highcharts-based chart types.
 */
export const isHighchartsBasedChart = (
  chartType: ChartType,
): chartType is HighchartBasedChartTypes => {
  return [
    'column',
    'bar',
    'line',
    'area',
    'polar',
    'pie',
    'funnel',
    'treemap',
    'calendar-heatmap',
    'sunburst',
    'streamgraph',
    'sankey',
  ].includes(chartType);
};
