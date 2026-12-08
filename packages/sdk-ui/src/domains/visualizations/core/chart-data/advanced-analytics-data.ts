import {
  getDataOptionTitle,
  safeMerge,
} from '@/domains/visualizations/core/chart-data-options/utils';
import {
  isForecastSeries,
  isTrendSeries,
  rangeTitle,
} from '@/domains/visualizations/core/chart-options-processor/advanced-chart-options';

import type {
  CartesianChartDataOptionsInternal,
  RangeChartDataOptionsInternal,
  StyledMeasureColumn,
} from '../chart-data-options/types';
import type { DataTable } from '../chart-data-processor/table-processor';
import { rangeData } from './range-data.js';
import type { CartesianChartData } from './types.js';

/**
 * Checks whether cartesian data options include a forecast series that still needs its
 * confidence range added. Options that already carry range values do not count.
 *
 * @param dataOptions - The internal cartesian chart data options.
 * @returns `true` when a y column's title marks it as a forecast series.
 */
export const isForecastChart = (dataOptions: CartesianChartDataOptionsInternal) => {
  const rangeOptions = dataOptions as unknown as RangeChartDataOptionsInternal;
  if (rangeOptions.rangeValues) return false;
  return dataOptions.y.some((v) => isForecastSeries(getDataOptionTitle(v)));
};

/**
 * Checks whether cartesian data options include a trend series. Options that already carry range
 * values do not count.
 *
 * @param dataOptions - The internal cartesian chart data options.
 * @returns `true` when a y column's title marks it as a trend series.
 */
export const isTrendChart = (dataOptions: CartesianChartDataOptionsInternal) => {
  const rangeOptions = dataOptions as unknown as RangeChartDataOptionsInternal;
  if (rangeOptions.rangeValues) return false;
  return dataOptions.y.some((v) => isTrendSeries(getDataOptionTitle(v)));
};

/**
 * Turns cartesian data options with forecast series into range data options. Each forecast
 * series gets a lower and an upper bound column, named after it with `_lower` and `_upper`
 * suffixes and titled as its range. The input is not mutated.
 *
 * @param dataOptions - The internal cartesian chart data options.
 * @returns The options with `rangeValues` (one `[lower, upper]` pair per forecast series),
 *   `seriesValues` (the original y columns), and `y` listing the bound columns before the
 *   original ones.
 */
export const createForecastDataOptions = (dataOptions: CartesianChartDataOptionsInternal) => {
  const rangeValues = dataOptions.y
    .filter((v) => isForecastSeries(getDataOptionTitle(v)))
    .map((f) => {
      const upper: StyledMeasureColumn = {
        ...f,
        column: safeMerge(f.column, {
          title: f.column.title && rangeTitle(f.column.title),
          name: `${f.column.name}_upper`,
        }),
      };
      const lower: StyledMeasureColumn = {
        ...f,
        column: safeMerge(f.column, {
          title: f.column.title && rangeTitle(f.column.title),
          name: `${f.column.name}_lower`,
        }),
      };
      return [lower, upper];
    });

  const y = rangeValues.concat(dataOptions.y);
  const cartesianValues = y.flat();
  const seriesValues = dataOptions.y;
  return {
    ...dataOptions,
    rangeValues: rangeValues,
    seriesValues: seriesValues,
    y: cartesianValues,
  };
};

/**
 * Creates the data of a cartesian chart with forecast series, including the confidence range
 * of each forecast.
 *
 * @param dataOptions - The internal cartesian chart data options.
 * @param dataTable - The data table to read.
 * @returns Range chart data typed as cartesian chart data, so that it is rendered as a cartesian
 *   chart.
 */
export const advancedAnalyticsData = (
  dataOptions: CartesianChartDataOptionsInternal,
  dataTable: DataTable,
) => {
  const rangeChartDataOptionsInternal = createForecastDataOptions(dataOptions);
  return {
    ...rangeData(rangeChartDataOptionsInternal, dataTable),
    type: 'cartesian',
  } as unknown as CartesianChartData;
};
