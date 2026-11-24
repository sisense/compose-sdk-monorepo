import type { DataSource } from '@sisense/sdk-data';

import { type ChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types.js';
import type { ChartData } from '@/domains/visualizations/core/chart-data/types';
import type { DesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/types';
import { type ChartProps } from '@/props.js';
import { type ChartType } from '@/types.js';

/**
 * Props object to be passed to the chart renderer.
 */
export type ChartRendererProps = {
  dataSource?: DataSource | null;
  chartType?: ChartType;
  chartData: ChartData | null;
  dataOptions: ChartDataOptionsInternal;
  designOptions: DesignOptions;
  onDataPointClick?: ChartProps['onDataPointClick'];
  onDataPointContextMenu?: ChartProps['onDataPointContextMenu'];
  onDataPointsSelected?: ChartProps['onDataPointsSelected'];
  onBeforeRender?: ChartProps['onBeforeRender'];
  /**
   * Paint signal from the active renderer after it finishes painting. Feeds the
   * chart's `ChartBuilder.renderer.isReady` predicate, which decides when `useChartOnReady`
   * fires the consumer `onReady` prop (Fusion `domready`). Highcharts wires this to
   * `chart.events.load` / `render`.
   */
  onReady?: ChartProps['onReady'];
};
