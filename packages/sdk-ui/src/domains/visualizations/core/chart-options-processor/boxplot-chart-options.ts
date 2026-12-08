import type { TFunction } from '@sisense/sdk-common';

import type {
  CompleteThemeSettingsInternal,
  HighchartsSelectEvent,
  OptionsWithAlerts,
} from '../../../../types';
import type { BoxplotChartDataOptionsInternal } from '../chart-data-options/types';
import type { BoxplotChartData } from '../chart-data/types';
import type { HighchartsOptionsInternal } from './chart-options-service';
import { withScrollerEvent } from './translations/axis-section';
import {
  getBoxplotXAxisSettings,
  getBoxplotYAxisSettings,
} from './translations/boxplot/boxplot-axis';
import { getBoxplotPlotOptions } from './translations/boxplot/boxplot-plot-options';
import { buildBoxplotSeries } from './translations/boxplot/boxplot-series';
import { getBoxplotTooltipSettings } from './translations/boxplot/boxplot-tooltip';
import type { BoxplotChartDesignOptions } from './translations/design-options';
import { getLegendSettings } from './translations/legend-section';
import { getNavigator, setInitialScrollerPosition } from './translations/navigator';
import { determineHighchartsChartType } from './translations/translations-to-highcharts';
import type { ChartDesignOptions } from './translations/types';

/**
 * Convert intermediate chart data, data options, and design options
 * into pure highcharts config data for a boxplot chart.
 *
 * @param chartData - The boxplot data in an intermediate format.
 * @param chartDesignOptions - The resolved design options of the chart.
 * @param dataOptions - The internal boxplot data options.
 * @param translate - Translation function, for the tooltip.
 * @param themeSettings - The theme. Optional; its variant colors color the boxes.
 * @returns The Highcharts options, with any alerts raised while building the series.
 */
export const getBoxplotChartOptions = (
  chartData: BoxplotChartData,
  chartDesignOptions: ChartDesignOptions,
  dataOptions: BoxplotChartDataOptionsInternal,
  translate: TFunction,
  themeSettings?: CompleteThemeSettingsInternal,
): OptionsWithAlerts<HighchartsOptionsInternal> => {
  const sisenseChartType = determineHighchartsChartType('boxplot', chartDesignOptions);
  const { series, alerts } = buildBoxplotSeries(
    chartData,
    chartDesignOptions as BoxplotChartDesignOptions,
    themeSettings?.palette.variantColors,
  );
  const categories = chartData.xValues.map((xAxisValue) => xAxisValue.key);

  const baseXAxisSettings = getBoxplotXAxisSettings(
    chartDesignOptions.xAxis,
    categories,
    dataOptions.category,
  );
  const xAxisSettings = withScrollerEvent(chartDesignOptions.autoZoom?.onScrollerChange)(
    baseXAxisSettings,
  );

  const boxplotOptions: HighchartsOptionsInternal = {
    title: { text: null },
    chart: {
      type: sisenseChartType,
      spacing: [25, 20, 20, 20],
      polar: false,
      zooming: {
        type: 'x',
      },
      events: {
        load: function () {
          const chart = this as Highcharts.Chart;
          const chartWidth = chart.chartWidth;

          const navigator = getNavigator(
            sisenseChartType,
            chartDesignOptions.autoZoom.enabled,
            chartData.xValues.length,
            chartWidth,
          );

          if (navigator.enabled && chartDesignOptions.autoZoom?.scrollerLocation) {
            const { min, max } = chartDesignOptions.autoZoom.scrollerLocation;
            if (min >= 0 && max >= min && max < chartData.xValues.length) {
              setInitialScrollerPosition(chart, min, max);
            }
          }

          chart.update({ navigator: navigator as Highcharts.NavigatorOptions }, true);
        },
        // disables default zooming
        selection: (nativeEvent: HighchartsSelectEvent) => {
          nativeEvent.preventDefault();
        },
      },
    },
    legend: getLegendSettings(chartDesignOptions.legend),
    xAxis: xAxisSettings,
    // Note: as we have multiple data options that describe the yAxis,
    // we are just using one of them to get formatting configuration
    yAxis: getBoxplotYAxisSettings(chartDesignOptions.yAxis, chartData, dataOptions.whiskerMax),
    series,
    plotOptions: getBoxplotPlotOptions(chartDesignOptions.seriesLabels),
    tooltip: getBoxplotTooltipSettings(dataOptions, translate),
  };
  return { options: boxplotOptions, alerts };
};
