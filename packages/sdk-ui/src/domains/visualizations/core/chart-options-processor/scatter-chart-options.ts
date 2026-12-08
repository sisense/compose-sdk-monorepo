import { categoriesSliceWarning } from '@/shared/utils/data-limit-warning';

import type {
  ChartType,
  CompleteThemeSettingsInternal,
  LegendOptions,
  OptionsWithAlerts,
} from '../../../../types';
import type {
  ChartDataOptionsInternal,
  ScatterChartDataOptionsInternal,
} from '../chart-data-options/types';
import { createCategoriesMap } from '../chart-data/scatter-data';
import type { ScatterChartData } from '../chart-data/types';
import type { HighchartsOptionsInternal } from './chart-options-service';
import type { LegendSettings } from './translations/legend-section';
import { getLegendSettings } from './translations/legend-section';
import { getScatterXAxisSettings, getScatterYAxisSettings } from './translations/scatter-axis';
import { getScatterPlotOptions } from './translations/scatter-plot-options';
import { buildScatterSeries } from './translations/scatter-series';
import { getScatterTooltipSettings } from './translations/scatter-tooltip';
import { determineHighchartsChartType } from './translations/translations-to-highcharts';
import type { ChartDesignOptions } from './translations/types';

const SPACING = 20;
const MARGIN_TOP = 30;

/**
 * Builds the legend settings of a scatter chart: the common legend settings with 12px symbols and
 * no item margins.
 *
 * @param legend - The legend options from the design options. Optional.
 * @returns The Highcharts legend settings.
 */
export const getScatterLegendSettings = (legend?: LegendOptions): LegendSettings => ({
  symbolHeight: 12,
  symbolWidth: 12,
  itemMarginBottom: 0,
  itemMarginTop: 0,
  ...getLegendSettings(legend),
});

/**
 * Convert intermediate chart data, data options, and design options
 * into pure highcharts config data.
 *
 * @param chartData - The data for the chart in an intermediate format.
 * @param chartType - The chart type.
 * @param designOptions - The resolved design options of the chart.
 * @param dataOptions - The internal data options of the chart.
 * @param themeSettings - The theme, for colors and fonts. Optional.
 * @returns The Highcharts options, with alerts for sliced categories and series problems.
 */
export const getScatterChartOptions = (
  chartData: ScatterChartData,
  chartType: ChartType,
  designOptions: ChartDesignOptions,
  dataOptions: ChartDataOptionsInternal,
  themeSettings?: CompleteThemeSettingsInternal,
): OptionsWithAlerts<HighchartsOptionsInternal> => {
  const alerts: OptionsWithAlerts<HighchartsOptionsInternal>['alerts'] = [];
  const sisenseChartType = determineHighchartsChartType(chartType, designOptions);

  const scatterDataOptions = dataOptions as ScatterChartDataOptionsInternal;
  const { scatterDataTable } = chartData;
  const { seriesCapacity, categoriesCapacity } = designOptions.dataLimits;

  let { xCategories, yCategories } = chartData;

  if (xCategories && xCategories.length > categoriesCapacity) {
    alerts.push(categoriesSliceWarning('x', xCategories.length, categoriesCapacity));
    xCategories = xCategories.slice(0, categoriesCapacity);
  }

  if (yCategories && yCategories.length > categoriesCapacity) {
    alerts.push(categoriesSliceWarning('y', yCategories.length, categoriesCapacity));
    yCategories = yCategories.slice(0, categoriesCapacity);
  }

  const { series, alerts: scatterSeriesErrors } = buildScatterSeries(
    scatterDataTable,
    createCategoriesMap(xCategories, yCategories),
    scatterDataOptions,
    designOptions,
    themeSettings,
    seriesCapacity,
  );
  alerts.unshift(...scatterSeriesErrors);

  const options = {
    title: { text: null },
    subtitle: { text: null },
    chart: {
      type: sisenseChartType,
      spacing: [SPACING, SPACING, SPACING, SPACING],
      marginTop: MARGIN_TOP,
      alignTicks: false,
      polar: false,
    },
    xAxis: getScatterXAxisSettings(
      designOptions.xAxis,
      xCategories?.slice(0, categoriesCapacity),
      scatterDataOptions,
    ),
    yAxis: getScatterYAxisSettings(
      designOptions.yAxis,
      yCategories?.slice(0, categoriesCapacity),
      scatterDataOptions,
    ),
    legend: getScatterLegendSettings(designOptions.legend),
    series,
    plotOptions: getScatterPlotOptions(designOptions, scatterDataOptions),
    tooltip: getScatterTooltipSettings(scatterDataOptions),
  };

  return { options, alerts };
};
