import type { Measure } from '@sisense/sdk-data';
import { FORECAST_PREFIX, measureFactory, TREND_PREFIX } from '@sisense/sdk-data';

import {
  isCategoryStyle,
  isStyledColumn,
} from '@/domains/visualizations/core/chart-data-options/utils';

import type { CartesianChartDataOptions, StyledMeasureColumn } from '../../../..';
import type { SeriesType } from './chart-options-service';
import type { AxisPlotBand, AxisSettings } from './translations/axis-section';

/**
 * Checks whether a series is a forecast series, by its name prefix.
 *
 * @param name - The series name.
 * @returns `true` when the name starts with the forecast prefix.
 */
export const isForecastSeries = (name: string) => name.startsWith(FORECAST_PREFIX);
/**
 * Checks whether a series is a trend series, by its name prefix.
 *
 * @param name - The series name.
 * @returns `true` when the name starts with the trend prefix.
 */
export const isTrendSeries = (name: string) => name.startsWith(TREND_PREFIX);

/**
 * Builds the name of the confidence-range series that belongs to a series.
 *
 * @param title - The series name.
 * @returns The name with the ` $range` suffix.
 */
export const rangeTitle = (title: string) => `${title} $range`;

/**
 * Turns a forecast series into a dashed line in the color of the measure it forecasts, hidden
 * from the legend, and copies the upper and lower bounds of its range onto each point as `high`
 * and `low`. Its first point before the forecast starts takes the measure's value, so the dashed
 * line joins the measure's line. Mutates `s` and its points.
 *
 * @param s - The forecast series.
 * @param lowerSeriesHash - Series by name, used for the lower bound and the forecast measure.
 * @param upperSeriesHash - Series by name, used for the upper bound.
 * @returns The index of the first forecast point, or `-1` when the series has no data or no valid
 *   point.
 */
export const formatForecastSeries = (
  s: SeriesType,
  lowerSeriesHash: {
    [x: string]: SeriesType;
  },
  upperSeriesHash: {
    [x: string]: SeriesType;
  },
) => {
  if (!s?.data) return -1;
  const upperSeries = upperSeriesHash[rangeTitle(s.name)];
  const lowerSeries = lowerSeriesHash[rangeTitle(s.name)];
  const measureName = s.name.substring(FORECAST_PREFIX.length + 1);
  const measure = lowerSeriesHash[measureName];
  const startIndex = s.data.findIndex((d) => !isNaN(d?.y || NaN));
  if (startIndex === -1) {
    console.debug('Forecast data has no valid data points', s.name, s.data);
    return -1;
  }
  s.type = 'line';
  s.showInLegend = false;
  s.data[startIndex - 1].y = measure.data[startIndex - 1].y;
  s.dashStyle = 'ShortDash';
  s.color = measure.color;
  s.statisticalSeriesRelatesToSeries = measureName;
  s.data.forEach((d, index) => {
    d.high = upperSeries.data[index].y;
    d.low = lowerSeries.data[index].y;
  });
  return startIndex;
};

/**
 * Styles a forecast confidence-range series as a faint area in the color of the measure it
 * belongs to, hidden from the legend and from mouse tracking. Mutates `s`.
 *
 * @param s - The forecast range series.
 * @param seriesHash - Series by name, used to find the forecast measure.
 */
export const formatForecastRangeSeries = (
  s: SeriesType,
  seriesHash: {
    [x: string]: SeriesType;
  },
) => {
  s.showInLegend = false;
  s.enableMouseTracking = false;
  const measureName = s.name.substring(FORECAST_PREFIX.length + 1, s.name.length - 7);
  const measure = seriesHash[measureName];
  s.statisticalSeriesRelatesToSeries = measureName;
  s.color = measure.color;
  s.fillOpacity = 0.15;
  s.lineWidth = 0.0;
};

/**
 * Starts a forecast range at the measure's last actual value: the point before the first range
 * point gets the measure's value as both `low` and `high`. Mutates `s`; does nothing when the
 * series has no data or no valid range point.
 *
 * @param s - The forecast range series.
 * @param seriesHash - Series by name, used to find the forecast measure.
 */
export const formatForecastAdjustRangeStart = (
  s: SeriesType,
  seriesHash: {
    [x: string]: SeriesType;
  },
) => {
  if (!s.data) return;
  const measureName = s.name.substring(10, s.name.length - 7);
  const measure = seriesHash[measureName];
  const startIndex = s.data.findIndex((d) => !isNaN(d?.low || NaN));
  if (startIndex === -1) {
    console.debug('Forecast range data has no valid data points', s.name, s.data);
    return;
  }
  s.data[startIndex - 1].low = measure.data[startIndex - 1].y;
  s.data[startIndex - 1].high = measure.data[startIndex - 1].y;
  s.statisticalSeriesRelatesToSeries = measureName;
};

/**
 * Shades the forecast period on each x-axis with a light plot band, from the point before the
 * forecast starts to the last tick. Replaces any plot bands the axes had. Mutates `xAxis`.
 *
 * @param xAxis - The x-axis settings to update.
 * @param forecastStartIndex - The index of the first forecast point.
 * @param lastTickIndex - The index of the last x-axis tick.
 */
export const formatForecastPlotBands = (
  xAxis: AxisSettings[],
  forecastStartIndex: number,
  lastTickIndex: number,
) => {
  xAxis.forEach(
    (x) =>
      (x.plotBands = [
        {
          color: '#F7F7FA',
          borderWidth: 0,
          from: forecastStartIndex - 1,
          to: lastTickIndex,
        } as AxisPlotBand,
      ]),
  );
};

/**
 * Turns a trend series into a dotted line in the color of its measure, hidden from the legend,
 * and attaches the measure's min, max, median and average to each trend point for the tooltip.
 * Mutates `series` and its points.
 *
 * @param series - The trend series.
 * @param seriesHash - Series by name, used to find the trend's measure.
 */
export const formatTrendSeries = (
  series: SeriesType,
  seriesHash: {
    [x: string]: SeriesType;
  },
) => {
  series.type = 'line';
  const measureName = series.name.substring(TREND_PREFIX.length + 1);
  const measure = seriesHash[measureName];
  series.statisticalSeriesRelatesToSeries = measureName;
  series.showInLegend = false;
  series.dashStyle = 'ShortDot';
  series.color = measure.color;

  let highestValue = 0;
  let lowestValue = Number.MAX_VALUE;

  const trendDataValues: number[] = measure.data
    .filter((dataPoint) => dataPoint.y)
    .map((dataPoint) => {
      highestValue = Math.max(highestValue, dataPoint.y || 0);
      lowestValue = Math.min(lowestValue, dataPoint.y || 0);
      return dataPoint.y!;
    });

  // if (trendDataValues.length === 0) {
  //   console.warn('No valid data points available to calculate trend data.');
  //   return;
  // }

  // Calculate the min, max, average, and median
  const min = lowestValue; // lowest value of the series
  const max = highestValue; // highest value of the series
  const average = trendDataValues.reduce((acc, val) => acc + val, 0) / trendDataValues.length; // average value of the series

  const sortedData = [...trendDataValues].sort((a, b) => a - b);
  const middle = Math.floor(sortedData.length / 2);
  const median =
    sortedData.length % 2 !== 0
      ? sortedData[middle]
      : (sortedData[middle - 1] + sortedData[middle]) / 2;

  const trendData = {
    min,
    max,
    median,
    average,
  };

  // Apply trend data to each data point
  series.data.forEach((dataPoint) => {
    dataPoint.trend = trendData;
  });

  // this line is causing issues in tooltip as tooltip finds dataOption through name and name is changed here
  // this line mainly makes the legend name to include the addition trend information
  // measure.name = `${measure.name} (+${translate('advanced.tooltip.trend')})`;
};

/**
 * Formats every trend series in a chart's series list. See {@link formatTrendSeries}.
 *
 * @param series - All series of the chart. Trend series in it are mutated.
 */
export const formatAdvancedAnalyticsSeries = (series: SeriesType[]) => {
  // post process advanced analytics
  const seriesDataLookup: {
    [x: string]: SeriesType;
  } = {};
  series.forEach((s) => {
    seriesDataLookup[s.name] = s;
  });

  series.forEach((s) => {
    if (isTrendSeries(s.name)) {
      formatTrendSeries(s, seriesDataLookup);
    }
  });
};

/**
 * Validates if the data options are suitable for advanced analytics (trend or forecast).
 *
 * @param dataOptions - The Cartesian chart data options.
 * @returns True if valid, false otherwise.
 */
const isValidForAdvancedAnalytics = (dataOptions: CartesianChartDataOptions): boolean => {
  const { breakBy } = dataOptions;
  if (breakBy.length > 0) {
    return false;
  }

  const enabledCategories = dataOptions.category.filter((c) => !('enabled' in c) || c.enabled);

  if (enabledCategories.length !== 1) {
    return false;
  }

  const [category] = enabledCategories;
  let isCategoryDateLevel = false;
  if (isStyledColumn(category)) {
    isCategoryDateLevel = category.column.type === 'datelevel';
  } else if (isCategoryStyle(category)) {
    isCategoryDateLevel = category.type === 'datelevel';
  }

  return isCategoryDateLevel;
};

/**
 * Extracts trend measures from data options if applicable.
 *
 * @param dataOptions - The Cartesian chart data options.
 * @returns An array of trend measures.
 */
export const extractTrendMeasures = (
  dataOptions: CartesianChartDataOptions,
): StyledMeasureColumn[] => {
  if (!isValidForAdvancedAnalytics(dataOptions)) {
    return [];
  }

  return dataOptions.value
    .filter(
      (measure): measure is StyledMeasureColumn =>
        (measure as StyledMeasureColumn)?.trend !== undefined,
    )
    .map((measure) => {
      return {
        column: measureFactory.trend(
          measure.column as Measure,
          `${TREND_PREFIX}_${measure.column.name}`,
          measure.trend,
        ),
        numberFormatConfig: measure.numberFormatConfig,
      };
    });
};

/**
 * Extracts forecast measures from data options if applicable.
 *
 * @param dataOptions - The Cartesian chart data options.
 * @returns An array of forecast measures.
 */
export const extractForecastMeasures = (
  dataOptions: CartesianChartDataOptions,
): StyledMeasureColumn[] => {
  if (!isValidForAdvancedAnalytics(dataOptions)) {
    return [];
  }

  return dataOptions.value
    .filter(
      (measure): measure is StyledMeasureColumn =>
        (measure as StyledMeasureColumn)?.forecast !== undefined,
    )

    .map((measure) => {
      return {
        column: measureFactory.forecast(
          measure.column as Measure,
          `${FORECAST_PREFIX}_${measure.column.name}`,
          measure.forecast,
        ),
        numberFormatConfig: measure.numberFormatConfig,
      };
    });
};
