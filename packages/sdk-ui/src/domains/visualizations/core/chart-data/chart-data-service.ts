// Given generic data options and source data, translate into an intermediate
// data format that is suitable for translation into renderable options via highcharts
import { TranslatableError } from '@/infra/translation/translatable-error';

import type { ChartType } from '../../../../types';
import type {
  BoxplotChartDataOptionsInternal,
  CartesianChartDataOptionsInternal,
  CategoricalChartDataOptionsInternal,
  ChartDataOptionsInternal,
  IndicatorChartDataOptionsInternal,
  RangeChartDataOptionsInternal,
  ScatterChartDataOptionsInternal,
  ScattermapChartDataOptionsInternal,
} from '../chart-data-options/types';
import type { DataTable } from '../chart-data-processor/table-processor';
import {
  isBoxplot,
  isCartesian,
  isCategorical,
  isIndicator,
  isRange,
  isScatter,
  isScattermap,
} from '../chart-options-processor/translations/types';
import { advancedAnalyticsData, isForecastChart } from './advanced-analytics-data';
import { boxplotData } from './boxplot-data';
import { cartesianData } from './cartesian-data';
import { categoricalData } from './categorical-data';
import { indicatorData } from './indicator-data';
import { rangeData as getRangeData } from './range-data';
import { scatterData } from './scatter-data';
import { scattermapData } from './scattermap-data';
import type { ChartData } from './types';

/**
 * Creates the intermediate chart data of a chart from its data options and data table, using the
 * data builder of the chart's family. A cartesian chart with forecast series also gets the
 * forecast confidence ranges.
 *
 * @param chartType - The chart type, which selects the chart family.
 * @param chartDataOptions - The internal data options of the chart.
 * @param dataTable - The data table to read.
 * @param defaultNumberFormattingEnabled - Whether numeric categories and series names without an
 *   explicit number format get the default one.
 * @returns The chart data of the chart's family.
 * @throws A {@link TranslatableError} when the chart type belongs to no supported family.
 */
export const chartDataService = (
  chartType: ChartType,
  chartDataOptions: ChartDataOptionsInternal,
  dataTable: DataTable,
  defaultNumberFormattingEnabled = true,
): ChartData => {
  if (isCartesian(chartType)) {
    if (isForecastChart(chartDataOptions as CartesianChartDataOptionsInternal)) {
      return advancedAnalyticsData(
        chartDataOptions as CartesianChartDataOptionsInternal,
        dataTable,
      );
    }
    return cartesianData(
      chartDataOptions as CartesianChartDataOptionsInternal,
      dataTable,
      defaultNumberFormattingEnabled,
    );
  } else if (isCategorical(chartType)) {
    return categoricalData(
      chartDataOptions as CategoricalChartDataOptionsInternal,
      dataTable,
      defaultNumberFormattingEnabled,
    );
  } else if (isScatter(chartType)) {
    return scatterData(
      chartDataOptions as ScatterChartDataOptionsInternal,
      dataTable,
      defaultNumberFormattingEnabled,
    );
  } else if (isScattermap(chartType)) {
    return scattermapData(chartDataOptions as ScattermapChartDataOptionsInternal, dataTable);
  } else if (isIndicator(chartType)) {
    return indicatorData(
      chartDataOptions as unknown as IndicatorChartDataOptionsInternal,
      dataTable,
    );
  } else if (isBoxplot(chartType)) {
    return boxplotData(chartDataOptions as BoxplotChartDataOptionsInternal, dataTable);
  } else if (isRange(chartType)) {
    return getRangeData(chartDataOptions as RangeChartDataOptionsInternal, dataTable);
  } else throw new TranslatableError('errors.unexpectedChartType', { chartType });
};
