import type { TFunction } from '@sisense/sdk-common';

import type { HighchartsOptionsInternal } from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';
import type { CompleteThemeSettingsInternal } from '@/types';

import type { TypedChartData, TypedDataOptionsInternal, TypedDesignOptions } from '../types.js';

/**
 * Chart types of the restructured-charts architecture that render with Highcharts.
 */
export type HighchartBasedChartTypes =
  | 'column'
  | 'bar'
  | 'line'
  | 'area'
  | 'streamgraph'
  | 'polar'
  | 'pie'
  | 'funnel'
  | 'treemap'
  | 'calendar-heatmap'
  | 'sunburst'
  | 'sankey';

/**
 * Builds the Highcharts options of one chart type, one getter per options section.
 *
 * `getAxes` fills both `xAxis` and `yAxis`; `getExtras` returns any other top-level options.
 */
export type HighchartsOptionsBuilder<CT extends HighchartBasedChartTypes> = {
  getChart: (ctx: BuildContext<CT>) => HighchartsOptionsInternal['chart'];
  getSeries: (ctx: BuildContext<CT>) => HighchartsOptionsInternal['series'];
  getAxes: (ctx: BuildContext<CT>) => {
    xAxis: HighchartsOptionsInternal['xAxis'];
    yAxis: HighchartsOptionsInternal['yAxis'];
  };
  getLegend: (ctx: BuildContext<CT>) => HighchartsOptionsInternal['legend'];
  getPlotOptions: (ctx: BuildContext<CT>) => HighchartsOptionsInternal['plotOptions'];
  getTooltip: (ctx: BuildContext<CT>) => HighchartsOptionsInternal['tooltip'];
  getExtras: (ctx: BuildContext<CT>) => Partial<HighchartsOptionsInternal>;
};

/**
 * Inputs every {@link HighchartsOptionsBuilder} getter and alerts function receives: the chart
 * data, internal data options and design options of the chart, plus the app-level `extraConfig`.
 */
export type BuildContext<CT extends HighchartBasedChartTypes> = {
  chartData: TypedChartData<CT>;
  dataOptions: TypedDataOptionsInternal<CT>;
  designOptions: TypedDesignOptions<CT>;
  extraConfig: {
    translate: TFunction;
    themeSettings: CompleteThemeSettingsInternal;
    dateFormatter: (date: Date, format: string, timeZone?: string) => string;
    accessibilityEnabled: boolean;
    defaultNumberFormattingEnabled: boolean;
  };
};
