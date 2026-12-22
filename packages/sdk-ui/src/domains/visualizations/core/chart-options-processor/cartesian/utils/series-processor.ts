import {
  getDataOptionGranularity,
  hasDateFormatOrGranularity,
} from '@/domains/visualizations/core/chart-data-options/utils';
import { prepareDataLabelsOptions } from '@/domains/visualizations/core/chart-options-processor/series-labels';

import type { ChartType, CompleteThemeSettingsInternal } from '../../../../../../types';
import { getPaletteColor } from '../../../chart-data-options/coloring/utils';
import type { CartesianChartDataOptionsInternal } from '../../../chart-data-options/types';
import type { CategoricalSeriesValues } from '../../../chart-data/types';
import { onlyY } from '../../../chart-data/utils';
import type { AxisSettings } from '../../translations/axis-section';
import type {
  CartesianChartDesignOptions,
  LineChartDesignOptions,
} from '../../translations/design-options';
import { getMarkerSettings } from '../../translations/marker-section';
import type { AxisClipped } from '../../translations/translations-to-highcharts';
import {
  formatSeries,
  formatSeriesContinuousXAxis,
  getColorSetting,
  indexMapWhenOnlyY,
} from '../../translations/translations-to-highcharts';
import type { ChartDesignOptions, SeriesDesignOptions } from '../../translations/types';
import { createDataLabelsFormatter } from '../../translations/value-label-section';
import { getDateFormatter } from './axis/axis-utils';

/**
 * Configuration for series processing.
 */
interface SeriesProcessingConfig {
  chartData: {
    series: CategoricalSeriesValues[];
  };
  chartType: ChartType;
  chartDesignOptions: ChartDesignOptions;
  dataOptions: CartesianChartDataOptionsInternal;
  continuousDatetimeXAxis: boolean;
  indexMap: number[];
  categories: string[];
  treatNullDataAsZeros: boolean;
  yTreatNullDataAsZeros: boolean[];
  yConnectNulls: boolean[];
  yAxisSide: number[];
  yAxisChartType: (string | undefined)[];
  yAxisSettings: AxisSettings[];
  axisClipped: AxisClipped[];
  xAxisSettings: AxisSettings[];
  stacking?: string;
  themeSettings?: CompleteThemeSettingsInternal;
  dateFormatter?: (date: Date, format: string, timeZone?: string) => string;
}

/**
 * Process and format series data for the chart.
 *
 * @param config - The chart data, type, data and design options, and the x / y axis metadata
 *   already built for the chart.
 * @returns The Highcharts `series` entries, one per data series up to the series capacity, with
 *   data points, color, y-axis, data labels and per-series line and marker options set.
 */
export function processSeries(config: SeriesProcessingConfig) {
  const {
    chartData,
    chartType,
    chartDesignOptions,
    dataOptions,
    continuousDatetimeXAxis,
    indexMap,
    categories,
    treatNullDataAsZeros,
    yTreatNullDataAsZeros,
    yConnectNulls,
    yAxisSide,
    yAxisChartType,
    yAxisSettings,
    axisClipped,
    xAxisSettings,
    stacking,
    themeSettings,
    dateFormatter,
  } = config;

  const { seriesCapacity } = chartDesignOptions.dataLimits;

  const mappedSeries = chartData.series
    .slice(0, seriesCapacity)
    .map((seriesValue: CategoricalSeriesValues, index: number) => {
      const dataOption = getDataOptionForSeries(dataOptions, seriesValue.name);
      const seriesId = dataOption?.column.name;
      const seriesDesignOptions = getSeriesDesignOptions(chartDesignOptions, seriesId);

      const formattedSeriesData = formatSeriesData({
        seriesValue,
        continuousDatetimeXAxis,
        indexMap,
        categories,
        treatNullDataAsZeros,
        yTreatNullDataAsZeros,
        index,
        stacking,
        dataOptions,
        chartDesignOptions,
        xAxisSettings,
        yAxisSettings,
        axisClipped,
        dateFormatter,
      });

      return {
        ...formattedSeriesData,
        showInNavigator: true,
        stickyTracking: false,
        boostThreshold: 0,
        turboThreshold: 0,
        color: getSeriesColor(dataOptions, seriesValue.name, themeSettings, index),
        yAxis: yAxisSide[index],
        ...(yAxisChartType[index] && { type: yAxisChartType[index] }),
        dataLabels: {
          ...prepareDataLabelsOptions(chartDesignOptions.seriesLabels),
          formatter: createDataLabelsFormatter(
            dataOption?.numberFormatConfig,
            chartDesignOptions.seriesLabels,
          ),
        },
        connectNulls: yConnectNulls[index],
        marker: getMarkerSettings(seriesDesignOptions.marker),
        ...(seriesDesignOptions.line?.width !== undefined && {
          lineWidth: seriesDesignOptions.line?.width,
        }),
        ...(seriesDesignOptions.line?.dashStyle !== undefined && {
          dashStyle: seriesDesignOptions.line?.dashStyle,
        }),
        ...(seriesDesignOptions.line?.endCap !== undefined && {
          linecap: seriesDesignOptions.line?.endCap?.toLowerCase(),
        }),
        ...(seriesDesignOptions.line?.shadow !== undefined && {
          shadow: seriesDesignOptions.line?.shadow,
        }),
        ...('itemPadding' in chartDesignOptions &&
          chartDesignOptions.itemPadding !== undefined && {
            pointPadding: chartDesignOptions.itemPadding,
          }),
        ...('groupPadding' in chartDesignOptions &&
          chartDesignOptions.groupPadding !== undefined && {
            groupPadding: chartDesignOptions.groupPadding,
          }),
        ...('borderRadius' in chartDesignOptions &&
          chartDesignOptions.borderRadius !== undefined && {
            borderRadius: chartDesignOptions.borderRadius,
          }),
      };
    });

  return chartType === 'line'
    ? applySeriesTypeSpecificOptions(mappedSeries, chartType, chartDesignOptions)
    : mappedSeries;
}

/**
 * Get data option for a specific series.
 *
 * @param dataOptions - The cartesian data options.
 * @param seriesName - The series name, matched against the y column names.
 * @returns The first y data option when the chart has a breakBy (all series share it), else the
 *   y data option whose column name matches, or `undefined` when none does.
 */
function getDataOptionForSeries(
  dataOptions: CartesianChartDataOptionsInternal,
  seriesName: string,
) {
  return dataOptions.breakBy.length
    ? dataOptions.y[0]
    : dataOptions.y.find(({ column: { name } }) => name === seriesName);
}

/**
 * Get design options for a specific series.
 *
 * @param chartDesignOptions - The chart design options.
 * @param seriesId - The series' y column name. Optional.
 * @returns The `designPerSeries` entry for the series, or the chart-level design options when the
 *   series has no entry.
 */
function getSeriesDesignOptions(
  chartDesignOptions: ChartDesignOptions,
  seriesId?: string,
): SeriesDesignOptions {
  const cartesianChartDesignOptions = chartDesignOptions as CartesianChartDesignOptions;
  const seriesSpecificDesignOptions = seriesId
    ? cartesianChartDesignOptions.designPerSeries?.[seriesId]
    : undefined;
  return seriesSpecificDesignOptions || chartDesignOptions;
}

/**
 * Get color for a series.
 *
 * @param dataOptions - The cartesian data options.
 * @param seriesName - The series name.
 * @param themeSettings - The theme, whose palette supplies the fallback color. Optional.
 * @param index - The series position, used to pick the palette color. Defaults to 0.
 * @returns The color set on the series' data option, else the theme palette color at `index`
 *   (the default palette when the theme has none).
 */
function getSeriesColor(
  dataOptions: CartesianChartDataOptionsInternal,
  seriesName: string,
  themeSettings?: CompleteThemeSettingsInternal,
  index?: number,
): string | undefined {
  return (
    getColorSetting(dataOptions, seriesName) ??
    getPaletteColor(themeSettings?.palette?.variantColors, index || 0)
  );
}

/**
 * Format series data based on chart configuration.
 */
interface FormatSeriesDataConfig {
  seriesValue: CategoricalSeriesValues;
  continuousDatetimeXAxis: boolean;
  indexMap: number[];
  categories: string[];
  treatNullDataAsZeros: boolean;
  yTreatNullDataAsZeros: boolean[];
  index: number;
  stacking?: string;
  dataOptions: CartesianChartDataOptionsInternal;
  chartDesignOptions: ChartDesignOptions;
  xAxisSettings: AxisSettings[];
  yAxisSettings: AxisSettings[];
  axisClipped: AxisClipped[];
  dateFormatter?: (date: Date, format: string, timeZone?: string) => string;
}

function formatSeriesData(config: FormatSeriesDataConfig) {
  const {
    seriesValue,
    continuousDatetimeXAxis,
    indexMap,
    categories,
    treatNullDataAsZeros,
    yTreatNullDataAsZeros,
    index,
    stacking,
    dataOptions,
    chartDesignOptions,
    xAxisSettings,
    yAxisSettings,
    axisClipped,
    dateFormatter,
  } = config;

  if (continuousDatetimeXAxis) {
    return formatSeriesContinuousXAxis(
      seriesValue,
      indexMap,
      treatNullDataAsZeros || yTreatNullDataAsZeros[index],
      xAxisSettings[0].tickInterval as number,
      chartDesignOptions.dataLimits.categoriesCapacity,
      getDateFormatter(dataOptions.x[0], dateFormatter),
      yAxisSettings[index],
      axisClipped[index],
      getDataOptionGranularity(dataOptions.x[0]),
      // Name points from x, like the axis labels, when the category says how to name them;
      // otherwise (no formatter, or a raw date column) keep the cell text
      !!dateFormatter && hasDateFormatOrGranularity(dataOptions.x[0]),
    );
  }

  if (onlyY(dataOptions) && !stacking) {
    return formatSeries(
      seriesValue,
      indexMapWhenOnlyY(categories, index),
      treatNullDataAsZeros || yTreatNullDataAsZeros[index],
    );
  }

  return formatSeries(seriesValue, indexMap, treatNullDataAsZeros || yTreatNullDataAsZeros[index]);
}

/**
 * Apply additional series configuration based on chart type.
 *
 * @param series - The Highcharts series entries.
 * @param chartType - The chart type; only `line` adds options.
 * @param chartDesignOptions - The design options; for a line chart, their `step` setting.
 * @returns New series entries; for a line chart each gets `step` (default `false`), other chart
 *   types get unchanged copies.
 */
export function applySeriesTypeSpecificOptions<T extends object>(
  series: readonly T[],
  chartType: ChartType,
  chartDesignOptions: ChartDesignOptions,
) {
  return series.map((seriesItem) => {
    const additionalOptions: { step?: LineChartDesignOptions['step'] | false } = {};

    // Add chart type specific configurations
    if (chartType === 'line') {
      additionalOptions.step = (chartDesignOptions as LineChartDesignOptions).step ?? false;
    }

    return {
      ...seriesItem,
      ...additionalOptions,
    };
  });
}

export type { SeriesProcessingConfig };
