import type { CompleteThemeSettingsInternal, OptionsWithAlerts } from '../../../../../types';
import type { CategoricalChartDataOptionsInternal } from '../../chart-data-options/types';
import type { CategoricalChartData } from '../../chart-data/types';
import type { HighchartsOptionsInternal } from '../chart-options-service';
import { getCategoryTooltipSettings } from '../tooltip';
import type { FunnelChartDesignOptions } from '../translations/design-options';
import { getFunnelPlotOptions } from '../translations/funnel-plot-options';
import { formatFunnelChartData } from '../translations/funnel-series';
import { getLegendSettings } from '../translations/legend-section';
import { determineHighchartsChartType } from '../translations/translations-to-highcharts';

/**
 * Convert intermediate chart data, data options, and design options
 * into pure highcharts config data for funnel charts.
 *
 * @param chartData - The data for the chart in an intermediate format.
 * @param chartDesignOptions - Funnel chart specific design options.
 * @param dataOptions - Chart data options.
 * @param themeSettings - Theme settings.
 * @returns The Highcharts options (series, legend, `plotOptions.funnel` and tooltip), with alerts
 *   raised when the data is sliced to the series capacity.
 */
export const getFunnelChartOptions = (
  chartData: CategoricalChartData,
  chartDesignOptions: FunnelChartDesignOptions,
  dataOptions: CategoricalChartDataOptionsInternal,
  themeSettings?: CompleteThemeSettingsInternal,
): OptionsWithAlerts<HighchartsOptionsInternal> => {
  const alerts: OptionsWithAlerts<HighchartsOptionsInternal>['alerts'] = [];
  const sisenseChartType = determineHighchartsChartType('funnel', chartDesignOptions);

  const { series: funnelSeries, alerts: funnelSeriesAlerts } = formatFunnelChartData(
    chartData,
    dataOptions,
    chartDesignOptions,
    themeSettings,
  );
  alerts.push(...funnelSeriesAlerts);

  const funnelOptions = {
    title: { text: null },
    chart: {
      type: sisenseChartType,
      spacing: [30, 30, 30, 30],
      alignTicks: false,
      polar: false,
    },
    xAxis: [],
    yAxis: [],
    // The series level animation disables all animations, the chart
    // level animation only disables initial or subsequent paints
    legend: getLegendSettings(chartDesignOptions.legend),
    series: funnelSeries,
    plotOptions: getFunnelPlotOptions(chartDesignOptions, dataOptions),
    tooltip: getCategoryTooltipSettings(
      chartDesignOptions.seriesLabels?.showPercentDecimals,
      dataOptions,
    ),
  };

  return { options: funnelOptions, alerts };
};
