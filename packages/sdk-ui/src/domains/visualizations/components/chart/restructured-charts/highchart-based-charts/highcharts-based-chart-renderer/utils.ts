import type { ChartType } from '@/types';

import type { HighchartBasedChartTypes } from '../types.js';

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
