import { areamapChartBuilder } from './areamap-chart/areamap-chart-builder.js';
import { calendarHeatmapChartBuilder } from './highchart-based-charts/calendar-heatmap-chart/calendar-heatmap-chart-builder.js';
import { lineChartBuilder } from './highchart-based-charts/cartesians/line-chart/line-chart-builder.js';
import { polarChartBuilder } from './highchart-based-charts/cartesians/polar-chart/polar-chart-builder.js';
import { areaChartBuilder } from './highchart-based-charts/cartesians/stackable/area-chart/area-chart-builder.js';
import { barChartBuilder } from './highchart-based-charts/cartesians/stackable/bar-chart/bar-chart-builder.js';
import { columnChartBuilder } from './highchart-based-charts/cartesians/stackable/column-chart/column-chart-builder.js';
import { streamgraphChartBuilder } from './highchart-based-charts/cartesians/stackable/streamgraph-chart/streamgraph-chart-builder.js';
import { funnelChartBuilder } from './highchart-based-charts/categoricals/funnel-chart/funnel-chart-builder.js';
import { pieChartBuilder } from './highchart-based-charts/categoricals/pie-chart/pie-chart-builder.js';
import { sunburstChartBuilder } from './highchart-based-charts/categoricals/sunburst-chart/sunburst-chart-builder.js';
import { treemapChartBuilder } from './highchart-based-charts/categoricals/treemap-chart/treemap-chart-builder.js';
import { sankeyChartBuilder } from './highchart-based-charts/sankey-chart/sankey-chart-builder.js';
import { kpiChartBuilder } from './kpi-chart/kpi-chart-builder.js';
import type { ChartBuilder, SupportedChartType } from './types.js';

export const chartBuildersMap: { [K in SupportedChartType]: ChartBuilder<K> } = {
  areamap: areamapChartBuilder,
  area: areaChartBuilder,
  column: columnChartBuilder,
  bar: barChartBuilder,
  line: lineChartBuilder,
  polar: polarChartBuilder,
  streamgraph: streamgraphChartBuilder,
  pie: pieChartBuilder,
  funnel: funnelChartBuilder,
  treemap: treemapChartBuilder,
  sunburst: sunburstChartBuilder,
  'calendar-heatmap': calendarHeatmapChartBuilder,
  sankey: sankeyChartBuilder,
  kpi: kpiChartBuilder,
};

/**
 * Gets the chart builder of a restructured chart type.
 *
 * @param chartType - The chart type.
 * @returns The chart type's builder.
 * @throws When the chart type has no builder.
 */
export function getChartBuilder<CT extends SupportedChartType>(chartType: CT): ChartBuilder<CT> {
  const chartBuilder = chartBuildersMap[chartType];
  if (chartBuilder) {
    return chartBuilder;
  }
  throw new Error(`Unsupported chart type: ${chartType}`);
}
