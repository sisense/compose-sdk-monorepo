import flow from 'lodash-es/flow';

import type { SisenseChartDataPointsEventHandler } from '@/domains/visualizations/components/chart/components/sisense-chart/types.js';
import type { SisenseChartDataPointEventHandler } from '@/domains/visualizations/components/chart/components/sisense-chart/types.js';
import { withEventHandlers } from '@/domains/visualizations/core/chart-options-processor/apply-event-handlers.js';
import type { HighchartsOptionsInternal } from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';
import { withCommonHighchartsOptions } from '@/domains/visualizations/core/chart-options-processor/common-highcharts-option-service.js';
import { withThemeOptions } from '@/domains/visualizations/core/chart-options-processor/theme-option-service.js';
import type { BeforeRenderHandler } from '@/props';

import type { TypedDataOptionsInternal, TypedDesignOptions } from '../../types.js';
import type { TypedChartData } from '../../types.js';
import type { BuildContext, HighchartBasedChartTypes, HighchartsOptionsBuilder } from '../types.js';

/**
 * Inputs of {@link buildHighchartsOptions}.
 */
type BuildHighchartsOptionsParams<CT extends HighchartBasedChartTypes> = {
  highchartsOptionsBuilder: HighchartsOptionsBuilder<CT>;
  chartData: TypedChartData<CT>;
  dataOptions: TypedDataOptionsInternal<CT>;
  designOptions: TypedDesignOptions<CT>;
  dataPointsEventHandlers: {
    onDataPointClick?: SisenseChartDataPointEventHandler;
    onDataPointContextMenu?: SisenseChartDataPointEventHandler;
    onDataPointsSelected?: SisenseChartDataPointsEventHandler;
  };
  extraConfig: BuildContext<CT>['extraConfig'];
  onBeforeRender?: BeforeRenderHandler;
};

/**
 * Builds the final Highcharts options of a Highcharts-based chart.
 *
 * Each section comes from the chart type's options builder (`chart`, `series`, axes, `legend`,
 * `plotOptions`, `tooltip` and the extras); the result then gets the common options, the data
 * point event handlers, the theme options and, last, the user's `onBeforeRender` customization.
 *
 * @param params - Build inputs: the chart type's `highchartsOptionsBuilder`; the `chartData`,
 *   internal `dataOptions` and `designOptions` it reads; the `extraConfig` (theme, translation,
 *   date formatting, accessibility and number formatting settings); the
 *   `dataPointsEventHandlers` to attach; and the optional `onBeforeRender` customization.
 * @returns The Highcharts options ready to render, before the container size is applied.
 */
export const buildHighchartsOptions = <CT extends HighchartBasedChartTypes>(
  params: BuildHighchartsOptionsParams<CT>,
): HighchartsOptionsInternal => {
  const {
    highchartsOptionsBuilder: builder,
    chartData,
    dataOptions,
    designOptions,
    extraConfig,
    dataPointsEventHandlers,
    onBeforeRender,
  } = params;
  const builderContext: BuildContext<CT> = {
    chartData,
    dataOptions,
    designOptions,
    extraConfig,
  };

  return flow(
    withCommonHighchartsOptions(extraConfig.themeSettings, extraConfig.accessibilityEnabled),
    withEventHandlers(dataOptions, dataPointsEventHandlers),
    withThemeOptions(extraConfig.themeSettings),
    withUserCustomizations(onBeforeRender),
  )({
    chart: builder.getChart(builderContext),
    series: builder.getSeries(builderContext),
    ...builder.getAxes(builderContext),
    legend: builder.getLegend(builderContext),
    plotOptions: builder.getPlotOptions(builderContext),
    tooltip: builder.getTooltip(builderContext),
    ...builder.getExtras(builderContext),
  });
};

/**
 * Returns a function that applies user customizations to the chart options.
 * Configurable with user's `onBeforeRender` function.
 *
 * @param onBeforeRender - The user customizations function.
 * @returns A function that applies user customizations to the chart options.
 */
function withUserCustomizations(
  onBeforeRender?: BeforeRenderHandler,
): (chartOptions: HighchartsOptionsInternal) => HighchartsOptionsInternal {
  return (
    (onBeforeRender as (chartOptions: HighchartsOptionsInternal) => HighchartsOptionsInternal) ||
    ((chartOptions) => chartOptions) // Default to no-op if no customizations are provided
  );
}
