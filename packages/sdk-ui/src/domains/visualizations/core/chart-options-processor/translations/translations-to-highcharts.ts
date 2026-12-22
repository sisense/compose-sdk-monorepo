/* eslint-disable @typescript-eslint/no-use-before-define */
import type { PlotSunburstLevelsOptions, PlotTreemapLevelsOptions } from '@sisense/sisense-charts';

import { colorChineseSilver } from '@/domains/visualizations/core/chart-data-options/coloring/consts';
import { TranslatableError } from '@/infra/translation/translatable-error';

import type { ChartType, TotalLabels, ValueToColorMap } from '../../../../../types';
import type {
  CartesianChartDataOptionsInternal,
  CategoricalChartDataOptionsInternal,
  ChartDataOptionsInternal,
  StyledMeasureColumn,
} from '../../chart-data-options/types';
import { legendColor } from '../../chart-data/data-coloring';
import type {
  CartesianChartData,
  CategoricalSeriesValues,
  ChartData,
  SeriesValueData,
} from '../../chart-data/types';
import {
  getNextContinuousDate,
  isCalendarContinuousGranularity,
} from '../cartesian/utils/axis/date-utils.js';
import type { Stacking } from '../chart-options-service';
import type { AxisMinMax, AxisSettings } from './axis-section';
import type { PolarChartDesignOptions, StackableChartDesignOptions } from './design-options';
import { isPolarChartDesignOptions } from './design-options';
import type { DesignOptions } from './types';
import { isPolar } from './types';

/** Line shape of a line or area chart: straight segments, or a smoothed spline. */
export type LineType = 'straight' | 'smooth';
/**
 * Stacking of a bar, column or area chart: side by side (`'classic'`), stacked, or stacked to
 * 100%.
 */
export type StackType = 'classic' | 'stacked' | 'stack100';

/**
 * Highcharts series type a chart is drawn with: a Compose SDK chart type, or one of the
 * Highcharts types some of them map to (see {@link determineHighchartsChartType}).
 */
export type HighchartsType = ChartType | 'spline' | 'areaspline' | 'bubble' | 'heatmap';
/** One Highcharts series: its name, its points, and the level options of hierarchical charts. */
export type HighchartsSeriesValues = {
  name: string;
  data: SeriesPointStructure[];
  levels?: ReadonlyArray<PlotTreemapLevelsOptions | PlotSunburstLevelsOptions>;
};

/** One Highcharts series point, with the custom values Compose SDK attaches to it. */
export type SeriesPointStructure = {
  name?: string;
  y?: number | null;
  x?: number | null;
  z?: number | null;
  color?: string;
  marker?: {
    enabled?: boolean;
    isIsolatedPoint?: boolean;
    lineColor?: string;
    lineWidth?: number;
  };
  selected?: boolean;
  sliced?: boolean;
  custom?: {
    number1?: number;
    string1?: string;
    level?: number;
    maskedBreakByPoint?: string;
    maskedBreakByColor?: string;
    [k: string]: unknown;
  };
  value?: number | null;
  id?: string;
  drilldown?: string;
  parent?: string;
  // range charts specific
  low?: number | null;
  high?: number | null;
  trend?: {
    min: number;
    max: number;
    median: number;
    average: number;
  };
};

/**
 * Whether the user set an explicit minimum or maximum on a Y-axis, so the bounds must not be
 * moved to fit the data.
 */
export type AxisClipped = { minClipped: boolean; maxClipped: boolean };

/**
 * Translate public-facing chart type and chart design options to internal highcharts chart type.
 *
 * @param chartType - Public-facing chart type.
 * @param designOptions - Public-facing chart design options.
 * @returns Internal highcharts chart type.
 */
export const determineHighchartsChartType = (
  chartType: ChartType,
  designOptions: DesignOptions,
): HighchartsType => {
  if (chartType === 'line' && designOptions.lineType === 'smooth') {
    return 'spline';
  } else if (chartType === 'area' && designOptions.lineType === 'smooth') {
    return 'areaspline';
  } else if (chartType === 'polar') {
    return (designOptions as PolarChartDesignOptions).polarType;
  } else if (chartType === 'scatter') {
    // instead of scatter chart, bubble chart is used so size can be encoded to bubble size
    return 'bubble';
  } else {
    return chartType;
  }
};

/**
 * Resolves the Highcharts `stacking` mode and the total labels of a chart from its stack type.
 * Only area, bar, column and polar charts stack; a polar chart stacks when it draws columns or
 * areas, and never shows total labels.
 *
 * @param chartType - The chart type.
 * @param designOptions - The design options: polar design options for a polar chart, stackable
 *   design options otherwise.
 * @returns `'normal'` stacking for a stacked chart, `'percent'` for a chart stacked to 100%, no
 *   stacking otherwise; total labels are disabled unless set on a stacked chart.
 * @throws `TranslatableError` when a polar chart gets non-polar design options, or another
 *   stackable chart gets polar design options.
 */
export const addStackingIfSpecified = (
  chartType: ChartType,
  designOptions: StackableChartDesignOptions | PolarChartDesignOptions,
): { stacking?: Stacking; totalLabels?: TotalLabels } => {
  const defaultStackLabels = { totalLabels: { enabled: false } };
  if (
    chartType !== 'area' &&
    chartType !== 'bar' &&
    chartType !== 'column' &&
    chartType !== 'polar'
  ) {
    return defaultStackLabels;
  }

  if (chartType === 'polar') {
    if (isPolarChartDesignOptions(designOptions)) {
      return {
        stacking:
          designOptions.polarType === 'column' || designOptions.polarType === 'area'
            ? 'normal'
            : undefined,
        totalLabels: { enabled: false },
      };
    }
    throw new TranslatableError('errors.polarChartDesignOptionsExpected');
  }

  if (isPolarChartDesignOptions(designOptions)) {
    throw new TranslatableError('errors.polarChartDesignOptionsNotExpected');
  }

  switch (designOptions.stackType) {
    case 'stacked':
      return {
        stacking: 'normal',
        totalLabels: designOptions.totalLabels ?? defaultStackLabels.totalLabels,
      };
    case 'stack100':
      return {
        stacking: 'percent',
        totalLabels: designOptions.totalLabels ?? defaultStackLabels.totalLabels,
      };
    default:
      return defaultStackLabels;
  }
};

/**
 * In cartesian charts when a chart has only Y columns and since we for each Y column build a separate series
 * to match the legend correctly in order to correctly map x-axis labels
 * This method returns the indexMap for the series with the index
 * for a series with one data, index map has -1 for all x-axis locations except where the series lands.
 *
 * @param categories - The X-axis categories.
 * @param index - The index of the category this series is shown at.
 * @returns The index map: `0` (the only data point of the series) at `index`, `-1` elsewhere.
 */
export const indexMapWhenOnlyY = (categories: string[], index: number) =>
  categories.map((c, categoryIndex) => (index === categoryIndex ? 0 : -1));

/**
 * Formats a series for a continuous datetime X-axis, inserting placeholder points
 * for periods that have no data so the timeline stays evenly spaced.
 *
 * @param series - Series values to format.
 * @param indexMap - Maps each X-axis position to an index in the series data, or -1 when empty.
 * @param treatNullDataAsZeros - Whether missing values render as zero instead of null.
 * @param interval - Distance between X-axis ticks, in milliseconds.
 * @param maxCategories - Upper bound on the number of placeholder points to insert.
 * @param dateFormatter - Formats a timestamp into the display value of a placeholder point.
 * @param yAxisSettings - Y-axis settings, adjusted when placeholder zeros fall outside the range.
 * @param axisClipped - Flags describing whether the Y-axis range was clipped by the user.
 * @param granularity - Date granularity of the X-axis. Month, quarter, and year granularities
 * advance by calendar period so placeholder points stay on period boundaries.
 * @param formatDisplayFromX - Whether the display value of each point with data is formatted
 * from its timestamp with `dateFormatter`, like the axis labels and the placeholder points,
 * instead of taken from its cell text, which can name another day or time.
 * @returns The series with placeholder points inserted for empty periods.
 */
export const formatSeriesContinuousXAxis = (
  series: CategoricalSeriesValues,
  indexMap: number[],
  treatNullDataAsZeros: boolean,
  interval: number,
  maxCategories: number,
  dateFormatter: (time: number) => string,
  yAxisSettings: AxisSettings,
  axisClipped: AxisClipped,
  granularity?: string,
  formatDisplayFromX?: boolean,
): HighchartsSeriesValues => {
  const input = formatData(series, treatNullDataAsZeros);
  const { title, ...seriesWithoutTitle } = series;
  return {
    ...seriesWithoutTitle,
    name: title ?? series.name,

    data: translateNumbersContinuousXAxis(
      input,
      indexMap,
      interval,
      maxCategories,
      treatNullDataAsZeros,
      dateFormatter,
      yAxisSettings,
      axisClipped,
      granularity,
      formatDisplayFromX,
    ),
  };
};

const adjustAxis = (yAxisSettings: AxisSettings, axisClipped: AxisClipped) => {
  if (!axisClipped.minClipped && yAxisSettings?.min && yAxisSettings?.min > 0) {
    yAxisSettings.min = 0;
  }
  if (!axisClipped.maxClipped && yAxisSettings?.max && yAxisSettings?.max < 0) {
    yAxisSettings.max = 0;
  }
};

const translateNumbersContinuousXAxis = (
  input: SeriesValueData[],
  indexMap: number[],
  interval: number,
  maxCategories: number,
  treatNullDataAsZeros: boolean,
  dateFormatter: (time: number) => string,
  yAxisSettings: AxisSettings,
  axisClipped: AxisClipped,
  granularity?: string,
  formatDisplayFromX?: boolean,
): SeriesPointStructure[] => {
  const seriesData = indexMap.map((index: number, indexOfIndex: number): SeriesPointStructure => {
    if (index < 0) {
      return { y: null };
    }
    const { value, blur, color, rawValue, xValue, xDisplayValue, xCompareValue } = input[index];
    const shouldShowIsolatedPoint = isIsolatedPoint(input, indexMap, index, indexOfIndex);
    const hasMarker = shouldShowIsolatedPoint || blur;
    const marker = {
      enabled: !blur,
      isIsolatedPoint: shouldShowIsolatedPoint,
    };

    const x = xCompareValue ? (xCompareValue[0] as number) : NaN;
    const displayValue =
      formatDisplayFromX && Number.isFinite(x) ? [dateFormatter(x)] : xDisplayValue || xValue;
    return {
      x,
      y: value,
      selected: !!blur,
      ...(hasMarker && { marker }),
      ...(color && { color }),
      custom: { rawValue, xValue, xDisplayValue: displayValue },
    };
  });

  const seriesDataWithNulls: SeriesPointStructure[] = [];
  const halfInterval = interval / 2.0;
  let addedTickCount = 0;

  const pushGapPoint = (ticValue: number) => {
    seriesDataWithNulls.push({
      custom: { xDisplayValue: dateFormatter(ticValue) },
      x: ticValue,
      y: treatNullDataAsZeros ? 0 : null,
    });
    if (treatNullDataAsZeros && yAxisSettings?.min && yAxisSettings?.min > 0) {
      adjustAxis(yAxisSettings, axisClipped);
    }
  };

  // Months, quarters, and years vary in length, so advance by calendar period instead of
  // by a fixed number of milliseconds. Fixed steps accumulate drift and eventually place a
  // period's data next to the neighbouring period's label.
  if (granularity && isCalendarContinuousGranularity(granularity)) {
    let expectedNext: number | undefined;
    seriesData.forEach((s) => {
      const x = typeof s.x === 'number' && Number.isFinite(s.x) ? s.x : undefined;
      if (x !== undefined && expectedNext !== undefined) {
        let cursor = expectedNext;
        while (cursor < x - halfInterval) {
          addedTickCount++;
          if (addedTickCount > maxCategories) break;
          pushGapPoint(cursor);
          const next = getNextContinuousDate(cursor, granularity);
          if (next <= cursor) break;
          cursor = next;
        }
      }
      seriesDataWithNulls.push(s);
      if (x !== undefined) {
        expectedNext = getNextContinuousDate(x, granularity);
      }
    });

    return handleIsolatedYAxisPointsMarker(seriesDataWithNulls);
  }

  let nextTick = -1;
  seriesData.forEach((s) => {
    if (s.x && nextTick === -1) {
      nextTick = s.x + halfInterval;
    }

    if (s.x && s.x > nextTick) {
      let missingTicks = Math.round((s.x - (nextTick - halfInterval)) / interval);
      while (missingTicks > 0) {
        addedTickCount++;
        if (addedTickCount > maxCategories) break;
        pushGapPoint(s.x - interval * missingTicks);

        missingTicks--;
        nextTick += interval;
      }
    }
    seriesDataWithNulls.push(s);
    if (s.x) {
      nextTick = s.x + interval + halfInterval;
    } else {
      // if null data then just increment
      nextTick += interval;
    }
  });

  return handleIsolatedYAxisPointsMarker(seriesDataWithNulls);
};

/**
 * Formats one series of values into a Highcharts series, placing each point at its X-axis
 * position. Without categories, isolated points get a visible marker so they are not hidden
 * between gaps.
 *
 * @param series - The series values.
 * @param indexMap - Maps each X-axis position to an index in the series data, or `-1` for an
 *   empty position, which becomes a `null` point.
 * @param treatNullDataAsZeros - Whether missing values render as zero instead of a gap.
 * @param categories - The category name of each data index, for charts that name their points
 *   (such as pie and funnel); highlighted points are then marked as selected.
 * @param categoryColors - The color of each data index, used when a value has no color of its own.
 * @param convertValuesToAbsolute - Whether negative values are turned positive, as a pie needs.
 * @returns The Highcharts series, named by the series title when there is one.
 */
export const formatSeries = (
  series: CategoricalSeriesValues,
  indexMap: number[],
  treatNullDataAsZeros: boolean,
  categories?: string[],
  categoryColors?: string[],
  convertValuesToAbsolute?: boolean,
): HighchartsSeriesValues => {
  const input = formatData(series, treatNullDataAsZeros, convertValuesToAbsolute);
  const { title, ...seriesWithoutTitle } = series;
  return {
    ...seriesWithoutTitle,
    name: title ?? series.name,
    data: translateNumbersToSeriesPointStructure(input, indexMap, categories, categoryColors),
  };
};

const isIsolatedPoint = (
  input: SeriesValueData[],
  indexMap: number[],
  index: number,
  indexOfIndex: number,
) => {
  const prevIsNull =
    indexOfIndex === 0 ||
    indexMap[indexOfIndex - 1] < 0 ||
    isNaN(input[indexMap[indexOfIndex - 1]].value);
  const nextIsNull =
    indexOfIndex + 1 === indexMap.length ||
    indexMap[indexOfIndex + 1] < 0 ||
    isNaN(input[indexMap[indexOfIndex + 1]].value);
  return prevIsNull && nextIsNull;
};

const formatData = (
  seriesValues: CategoricalSeriesValues,
  treatNullDataAsZeros: boolean,
  convertValuesToAbsolute?: boolean,
): SeriesValueData[] =>
  seriesValues.data.map(({ value, ...restData }) => ({
    value:
      treatNullDataAsZeros && Number.isNaN(value)
        ? 0
        : convertValuesToAbsolute
        ? Math.abs(value)
        : value,
    ...restData,
  }));

const translateNumbersToSeriesPointStructure = (
  input: SeriesValueData[],
  indexMap: number[],
  categories?: string[],
  categoryColors?: string[],
): SeriesPointStructure[] => {
  const hasHighlighted = input.some((v) => v.blur !== undefined);

  return indexMap.map((index: number, indexOfIndex: number): SeriesPointStructure => {
    if (index < 0) {
      return { y: null };
    }

    const { value, blur, color, rawValue, xValue, xDisplayValue } = input[index];
    if (categories) {
      return {
        name: categories[index],
        y: value,
        color: color ?? categoryColors?.[index],
        ...(hasHighlighted && !blur && { selected: true }),
        custom: { rawValue, xValue, xDisplayValue: xDisplayValue || xValue },
      };
    } else {
      const shouldShowIsolatedPoint = isIsolatedPoint(input, indexMap, index, indexOfIndex);
      const hasMarker = shouldShowIsolatedPoint || hasHighlighted;
      const marker = {
        enabled: !blur,
        isIsolatedPoint: shouldShowIsolatedPoint,
      };
      return {
        y: isNaN(+value) ? value : +value,
        selected: !!blur,
        ...(hasMarker && { marker }),
        ...(color && { color }),
        custom: { rawValue, xValue, xDisplayValue: xDisplayValue || xValue },
      };
    }
  });
};

/**
 * Adds extra space to the min and max values to display totals.
 *
 * @param min - The axis minimum.
 * @param max - The axis maximum.
 * @param minPadding - The extra space as a fraction of the axis range, half of it added on each
 *   side.
 * @returns The padded bounds: a negative minimum is lowered and a non-negative maximum raised.
 */
const addPaddingForValueLabels = (min: number, max: number, minPadding = 0.1) => {
  const range = Math.abs(max - min);
  const shift = (range * minPadding) / 2;

  return {
    min: min < 0 ? min - shift : min,
    max: max >= 0 ? max + shift : max,
  };
};

/**
 * Moves the automatic Y-axis bounds so they stay valid next to an explicit bound: when the
 * explicit minimum is at or above the automatic maximum, the maximum is moved past it, and when
 * the explicit maximum is at or below the automatic minimum, the minimum is moved below it. An
 * explicit bound of `0` is ignored.
 *
 * @param explicitAxis - The bounds set on the axis by the user.
 * @param autoMinMax - The bounds computed from the data.
 * @returns A copy of the automatic bounds, adjusted where needed.
 */
export const adjustMinMaxWhenInvalid = (explicitAxis: AxisMinMax, autoMinMax: AxisMinMax) => {
  const adjustedAutoMinMax = { ...autoMinMax };
  // adjust so that min will not greater or equal to max
  if (explicitAxis.min && explicitAxis.min >= adjustedAutoMinMax.max) {
    adjustedAutoMinMax.max = explicitAxis.min * (explicitAxis.min >= 0 ? 2 : 0.5);
  }
  if (explicitAxis.max && explicitAxis.max <= adjustedAutoMinMax.min) {
    adjustedAutoMinMax.min = explicitAxis.max * (explicitAxis.max >= 0 ? 0.5 : 2);
  }
  return adjustedAutoMinMax;
};

/**
 * Starts the Y-axis of a column or bar chart at zero when all its values are positive, so bars
 * keep their true length.
 *
 * @param chartType - The chart type.
 * @param autoMinMax - The bounds computed from the data.
 * @returns A copy of the bounds, with the minimum set to `0` for a column or bar chart whose
 *   minimum is above zero.
 */
export const adjustMinWhenColumnBar = (chartType: ChartType, autoMinMax: AxisMinMax) => {
  const adjustedAutoMinMax = { ...autoMinMax };

  // only adjust min to zero when data are positive values
  if (adjustedAutoMinMax.min <= 0) {
    return adjustedAutoMinMax;
  }

  // for column or bar, auto min is always zero
  if (chartType === 'column' || chartType === 'bar') {
    adjustedAutoMinMax.min = 0;
  }
  return adjustedAutoMinMax;
};

/**
 * Computes the bounds of one Y-axis from the values of the series shown on it. A stacked chart
 * uses the stacked totals of each category (and adds room for value labels when they are on); a
 * chart stacked to 100% always spans 0 to 100.
 *
 * @param chartType - The chart type.
 * @param chartData - The cartesian chart data.
 * @param designOptions - The design options: stacking, the explicit bounds of the Y-axes, and the
 *   value labels.
 * @param yAxisSide - The axis side of each series: `0` for the left axis, `1` for the right one.
 * @param yTreatNullDataAsZeros - Whether each series renders missing values as zero.
 * @param side - The axis to compute: `0` for the left axis, `1` for the right one.
 * @returns The axis bounds; infinite when the axis has no values and is not stacked.
 */
export const autoCalculateYAxisMinMax = (
  chartType: ChartType,
  chartData: CartesianChartData,
  designOptions: DesignOptions,
  yAxisSide: number[],
  yTreatNullDataAsZeros: boolean[],
  side: number,
) => {
  const adjustedSeries = chartData.series
    .map((series, index) => ({
      ...series,
      data: series.data.map(({ value, ...restData }) => ({
        value: isNaN(value) && yTreatNullDataAsZeros[index] ? 0 : value,
        ...restData,
      })),
    }))
    .filter((s, index) => yAxisSide[index] === side);
  const { stacking } = addStackingIfSpecified(
    chartType,
    designOptions as StackableChartDesignOptions,
  );
  const yAxis =
    side === 0
      ? (designOptions.yAxis as AxisMinMax)
      : (designOptions.y2Axis as AxisMinMax) || {
          min: undefined,
          max: undefined,
        };
  const isStackingPolar =
    isPolar(chartType) && (designOptions as PolarChartDesignOptions).polarType !== 'line';

  if (stacking === 'percent') {
    return { min: 0, max: 100 };
  }
  if (stacking === 'normal' || isStackingPolar) {
    // find plus and minus per category then find min max overall
    const axisPlusMinus = Array.from(Array(chartData.xValues.length), () => ({
      plus: 0,
      minus: 0,
    }));

    const stackedPlusMinusByCategory = adjustedSeries.reduce((axisPlusMinus, series) => {
      series.data.forEach(({ value }, index) => {
        if (value < 0) {
          axisPlusMinus[index].minus += value || 0;
        } else {
          axisPlusMinus[index].plus += value || 0;
        }
      });
      return axisPlusMinus;
    }, axisPlusMinus);

    let axisMinMax = stackedPlusMinusByCategory.reduce(
      (axisMinMax, stackedPlusMinus) => {
        return {
          min: Math.min(axisMinMax.min, stackedPlusMinus.minus),
          max: Math.max(axisMinMax.max, stackedPlusMinus.plus),
        };
      },
      { min: Number.MAX_VALUE, max: Number.MIN_VALUE },
    );

    // adjust so that min will not greater than max
    axisMinMax = adjustMinMaxWhenInvalid(yAxis, axisMinMax);

    // set min to zero for bar and column charts
    axisMinMax = adjustMinWhenColumnBar(chartType, axisMinMax);

    // add padding for value labels
    if (designOptions.seriesLabels) {
      axisMinMax = addPaddingForValueLabels(
        yAxis.min || axisMinMax.min,
        yAxis.max || axisMinMax.max,
      );
    }

    return axisMinMax;
  }

  let axisMinMax = adjustedSeries.reduce(
    (axisMinMax, series) => {
      const filteredData = series.data.map(({ value }) => value).filter((d) => !isNaN(d));
      return {
        min: Math.min(axisMinMax.min, ...filteredData),
        max: Math.max(axisMinMax.max, ...filteredData),
      };
    },
    { min: Number.POSITIVE_INFINITY, max: Number.NEGATIVE_INFINITY },
  );

  // adjust so that min will not greater than max
  axisMinMax = adjustMinMaxWhenInvalid(yAxis, axisMinMax);

  // set min to zero for bar and column charts
  axisMinMax = adjustMinWhenColumnBar(chartType, axisMinMax);

  return axisMinMax;
};

/**
 * Determines if chart type should be ignored based on y column configuration.
 *
 * @param yColumns - The Y data options.
 * @returns `true` when there is at most one Y data option, or at most one is enabled, so a
 *   per-value series type has nothing to differ from.
 */
const shouldIgnoreSeriesChartType = (yColumns: readonly StyledMeasureColumn[]): boolean => {
  if (yColumns.length <= 1) {
    return true;
  }

  const enabledCount = yColumns.filter(({ enabled }) => enabled).length;
  return enabledCount <= 1;
};

/**
 * Converts y column chart type to HighchartsType or undefined.
 *
 * @param yColumn - The Y data option.
 * @param shouldIgnoreChartType - Whether per-value series types are ignored for this chart.
 * @returns The series type set on the data option, or `undefined` when it is not set, is
 *   `'auto'`, or is ignored, so the series takes the chart type.
 */
const getSeriesChartType = (
  yColumn: StyledMeasureColumn,
  shouldIgnoreChartType: boolean,
): HighchartsType | undefined => {
  if (!yColumn.chartType || yColumn.chartType === 'auto' || shouldIgnoreChartType) {
    return undefined;
  }
  return yColumn.chartType;
};

/**
 * Determines axis side (0 = left, 1 = right) for a y column.
 *
 * @param showOnRightAxis - Whether the Y data option is shown on the right axis.
 * @returns `1` for the right axis, `0` for the left one.
 */
const getAxisSide = (showOnRightAxis?: boolean): number => (showOnRightAxis ? 1 : 0);

/**
 * Converts boolean flags to strict booleans.
 *
 * @param flag - The optional flag.
 * @returns `false` when the flag is not set, otherwise the flag.
 */
const toBooleanFlag = (flag?: boolean): boolean => !!flag;

/**
 * Creates arrays by repeating a value for each series.
 *
 * @typeParam T - The type of the repeated value.
 * @param value - The value of every entry.
 * @param seriesCount - The number of series, which is the array length.
 * @returns An array holding `value` once per series.
 */
const createSeriesArray = <T>(value: T, seriesCount: number): T[] => Array(seriesCount).fill(value);

/**
 * Handles the case when there are no breakBy values.
 *
 * @param yColumns - The Y data options; each one becomes a series with its own settings.
 * @returns The axis side, series type, null-as-zero flag and connect-nulls flag of each series;
 *   one left-axis series with default settings when there is no Y data option.
 */
const determineYAxisOptionsWithoutBreakBy = (
  yColumns: readonly StyledMeasureColumn[],
): [number[], (HighchartsType | undefined)[], boolean[], boolean[]] => {
  // Handle special case when there are no y values
  if (yColumns.length === 0) {
    return [[0], [undefined], [false], [false]];
  }

  const shouldIgnoreChartType = shouldIgnoreSeriesChartType(yColumns);

  const yAxisSide = yColumns.map(({ showOnRightAxis }) => getAxisSide(showOnRightAxis));
  const yAxisChartType = yColumns.map((yColumn) =>
    getSeriesChartType(yColumn, shouldIgnoreChartType),
  );
  const yTreatNullDataAsZeros = yColumns.map(({ treatNullDataAsZeros }) =>
    toBooleanFlag(treatNullDataAsZeros),
  );
  const yConnectNulls = yColumns.map(({ connectNulls }) => toBooleanFlag(connectNulls));

  return [yAxisSide, yAxisChartType, yTreatNullDataAsZeros, yConnectNulls];
};

/**
 * Handles the case when there are breakBy values.
 *
 * @param yColumns - The Y data options; only the first one is used, as every series belongs to it.
 * @param seriesCount - The number of series, one per break-by value.
 * @returns The axis side, series type (always `undefined`), null-as-zero flag and connect-nulls
 *   flag of each series, all taken from the first Y data option; the flags are `undefined` when
 *   there is no Y data option.
 */
const determineYAxisOptionsWithBreakBy = (
  yColumns: readonly StyledMeasureColumn[],
  seriesCount: number,
): [number[], (HighchartsType | undefined)[], boolean[], boolean[]] => {
  const firstYColumn = yColumns[0];
  const onRightAxis = getAxisSide(firstYColumn?.showOnRightAxis);

  // When no y columns exist, use undefined for boolean flags to match original behavior
  const treatNullDataAsZeros = firstYColumn
    ? toBooleanFlag(firstYColumn.treatNullDataAsZeros)
    : undefined;
  const connectNulls = firstYColumn ? toBooleanFlag(firstYColumn.connectNulls) : undefined;

  return [
    createSeriesArray(onRightAxis, seriesCount),
    createSeriesArray(undefined as HighchartsType | undefined, seriesCount),
    createSeriesArray(treatNullDataAsZeros as boolean, seriesCount),
    createSeriesArray(connectNulls as boolean, seriesCount),
  ];
};

/**
 * Determines Y-axis configuration options for cartesian charts.
 *
 * @param chartData - Chart data containing series information.
 * @param dataOptions - Chart data options containing y columns and breakBy configuration.
 * @returns Tuple containing [yAxisSide, yAxisChartType, yTreatNullDataAsZeros, yConnectNulls].
 */
export const determineYAxisOptions = (
  chartData: ChartData,
  dataOptions: ChartDataOptionsInternal,
): [number[], (HighchartsType | undefined)[], boolean[], boolean[]] => {
  if (chartData.type !== 'cartesian') {
    return [[], [], [], []];
  }

  const cartesianDataOptions = dataOptions as CartesianChartDataOptionsInternal;
  const { y: yColumns, breakBy } = cartesianDataOptions;
  const hasBreakBy = breakBy.length > 0;

  return hasBreakBy
    ? determineYAxisOptionsWithBreakBy(yColumns, chartData.series.length)
    : determineYAxisOptionsWithoutBreakBy(yColumns);
};

/**
 * Looks up the color set for a series. Without a break-by, each Y data option is a series and its
 * color option applies; with a break-by, the color is read from `seriesToColorMap`.
 *
 * @param dataOptions - The chart data options.
 * @param key - The series key: the column name of a Y data option without a break-by, or the
 *   break-by value with one.
 * @returns The series color; silver when there is neither a break-by nor a Y data option;
 *   `undefined` when no color is set for the series.
 */
export const getColorSetting = (
  dataOptions: CartesianChartDataOptionsInternal | CategoricalChartDataOptionsInternal,
  key: string,
) => {
  if (dataOptions.breakBy.length === 0) {
    // handle a special case when there is no break by and no y values
    if (dataOptions.y.length === 0) {
      return colorChineseSilver;
    }
    const colorOpts = dataOptions.y.find((v) => v.column.name === key)?.color;
    return legendColor(colorOpts);
  } else {
    return (dataOptions.seriesToColorMap as ValueToColorMap)?.[key];
  }
};

/**
 * Handles the case when there are isolated points in the y axis.
 * @param series - Series data.
 * @returns Series data with visible marker for isolated points.
 */
function handleIsolatedYAxisPointsMarker(series: SeriesPointStructure[]) {
  return series.map((dataPoint, index) => {
    const previousDataPoint = series[index - 1];
    const nextDataPoint = series[index + 1];
    const isIsolatedPoint =
      (previousDataPoint === undefined || previousDataPoint.y === null) &&
      (nextDataPoint === undefined || nextDataPoint.y === null);

    if (isIsolatedPoint) {
      return { ...dataPoint, marker: { enabled: true, isIsolatedPoint: true } };
    }
    return dataPoint;
  });
}
