import type { SeriesPieOptions } from '@sisense/sisense-charts';

import { seriesSliceWarning } from '@/shared/utils/data-limit-warning';
import type { ContextfulTransformer } from '@/shared/utils/utility-types/transformer';

import type {
  CompleteThemeSettingsInternal,
  Convolution,
  SeriesWithAlerts,
  ValueToColorMap,
} from '../../../../../types';
import { getPaletteColor } from '../../chart-data-options/coloring/utils';
import type { CategoricalChartDataOptionsInternal } from '../../chart-data-options/types';
import type {
  CategoricalChartData,
  CategoricalSeriesValues,
  CategoricalXValues,
} from '../../chart-data/types';
import type { SeriesType } from '../chart-options-service';
import type { PieChartDesignOptions } from './design-options';
import type { SeriesPointStructure } from './translations-to-highcharts';
import { formatSeries, getColorSetting } from './translations-to-highcharts';

const CONVOLUTION_OTHERS_NAME = 'Other';
const CONVOLUTION_OTHERS_ID = 'Others';
const CONVOLUTION_OTHERS_COLOR = '#525A6B';

type FormattedPieChartData = SeriesWithAlerts<SeriesType[]> & {
  convolutionSeries: SeriesPieOptions[];
};

/**
 * Pure function to sum series point values.
 *
 * @param accumulator - The sum of the points seen so far.
 * @param d - The next point; a point with no value counts as `0`.
 * @returns The sum including the point.
 */
const sumValues = (accumulator: number, d: SeriesPointStructure): number =>
  accumulator + (d.y ?? 0);

/**
 * Pure function to check if a slice should be kept based on percentage.
 *
 * @param d - The slice point; a point with no value counts as `0`.
 * @param total - The sum of all slice values.
 * @param minPercentage - The smallest share of the total a slice must have to stay on its own,
 *   as a fraction (`0.05` for 5%).
 * @returns `true` when the slice is kept, `false` when it goes into the "Other" slice.
 */
const keepSliceByPercentage = (
  d: SeriesPointStructure,
  total: number,
  minPercentage: number,
): boolean => (d.y ?? 0) / total >= minPercentage;

/**
 * Pure function to create convolution series data.
 *
 * @param data - The slices merged into the "Other" slice.
 * @returns A single pie series with id `'Others'`, used as the drilldown of the "Other" slice.
 */
const createConvolutionSeries = (data: readonly SeriesPointStructure[]): SeriesPieOptions[] => [
  {
    name: CONVOLUTION_OTHERS_NAME,
    id: CONVOLUTION_OTHERS_ID,
    data: [...data] as SeriesPieOptions['data'],
    type: 'pie',
  },
];

/**
 * Pure function to create "Other" slice from aggregated data.
 *
 * @param otherSeriesData - The slices merged into the "Other" slice.
 * @returns The "Other" slice: the sum of their values, drilling down into the `'Others'` series.
 */
const createOtherSlice = (
  otherSeriesData: readonly SeriesPointStructure[],
): SeriesPointStructure => ({
  y: otherSeriesData.reduce(sumValues, 0),
  name: CONVOLUTION_OTHERS_NAME,
  color: CONVOLUTION_OTHERS_COLOR,
  sliced: false,
  drilldown: CONVOLUTION_OTHERS_ID,
});

/**
 * Transformer that applies percentage-based convolution to pie series.
 *
 * @param context - The convolution settings; `minimalIndependentSlicePercentage` is the
 *   smallest share, in percent, a slice of the first series must have to stay on its own.
 * @returns A transformer that merges the smaller slices of the first series into one "Other"
 *   slice and returns them as the convolution series; it returns its input unchanged when no
 *   percentage is set, there is no series, or no slice is below it.
 */
const withConvolutionByPercentage: ContextfulTransformer<
  { series: SeriesType[]; convolutionSeries: SeriesPieOptions[] },
  { convolution: Convolution }
> =
  (context) =>
  ({ series, convolutionSeries }) => {
    if (
      context.convolution?.minimalIndependentSlicePercentage === undefined ||
      series.length === 0
    ) {
      return { series, convolutionSeries };
    }

    const minFraction = context.convolution.minimalIndependentSlicePercentage / 100.0;
    const total = series[0].data.reduce(sumValues, 0);

    const keepData = series[0].data.filter((d) => keepSliceByPercentage(d, total, minFraction));
    const otherData = series[0].data.filter((d) => !keepSliceByPercentage(d, total, minFraction));

    if (otherData.length === 0) {
      return { series, convolutionSeries };
    }

    const updatedSeries = [
      {
        ...series[0],
        data: [...keepData, createOtherSlice(otherData)],
      },
      ...series.slice(1),
    ];

    return {
      series: updatedSeries,
      convolutionSeries: createConvolutionSeries(otherData),
    };
  };

/**
 * Transformer that applies count-based convolution to pie series.
 *
 * @param context - The convolution settings; `independentSlicesCount` is how many of the largest
 *   slices of the first series stay on their own.
 * @returns A transformer that merges the other slices of the first series into one "Other"
 *   slice, keeping the original slice order, and returns them as the convolution series; it
 *   returns its input unchanged when no count is set, there is no series, or no slice is left
 *   over.
 */
const withConvolutionBySlicesCount: ContextfulTransformer<
  { series: SeriesType[]; convolutionSeries: SeriesPieOptions[] },
  { convolution: Convolution }
> =
  (context) =>
  ({ series, convolutionSeries }) => {
    if (context.convolution?.independentSlicesCount === undefined || series.length === 0) {
      return { series, convolutionSeries };
    }

    const sliceCount = context.convolution.independentSlicesCount;
    const sortedWithIndex = series[0].data
      .map((d, index) => ({ ...d, index }))
      .sort((a, b) => (b.y ?? 0) - (a.y ?? 0));

    const keepSlices = sortedWithIndex.slice(0, sliceCount);
    const otherSlices = sortedWithIndex.slice(sliceCount);

    if (otherSlices.length === 0) {
      return { series, convolutionSeries };
    }

    const keepIndices = new Set(keepSlices.map((s) => s.index));
    const keepData = series[0].data.filter((_, index) => keepIndices.has(index));
    const otherData = series[0].data.filter((_, index) => !keepIndices.has(index));

    const updatedSeries = [
      {
        ...series[0],
        data: [...keepData, createOtherSlice(otherData)],
      },
      ...series.slice(1),
    ];

    return {
      series: updatedSeries,
      convolutionSeries: createConvolutionSeries(otherData),
    };
  };

/**
 * Pure function that generates alerts for data limit warnings based on series capacity.
 *
 * @param chartData - The categorical chart data: slices are its values when it has no category,
 *   otherwise its categories.
 * @param seriesCapacity - The largest number of slices the chart shows.
 * @returns One warning when there are more slices than the capacity, otherwise an empty array.
 */
export const getPieAlerts = (
  chartData: CategoricalChartData,
  seriesCapacity: number,
): SeriesWithAlerts<SeriesType[]>['alerts'] => {
  const alerts: SeriesWithAlerts<SeriesType[]>['alerts'] = [];

  if (chartData.xAxisCount === 0) {
    if (chartData.series.length > seriesCapacity) {
      alerts.push(seriesSliceWarning(chartData.series.length, seriesCapacity));
    }
  } else {
    if (chartData.xValues.length > seriesCapacity) {
      alerts.push(seriesSliceWarning(chartData.xValues.length, seriesCapacity));
    }
  }

  return alerts;
};

/**
 * Pure function that creates basic pie chart series data from categorical chart data.
 *
 * @param chartData - The categorical chart data. With no category, each value becomes a slice of
 *   one series; otherwise each value becomes a series and each category a slice.
 * @param dataOptions - The chart data options; their color settings color the slices.
 * @param seriesCapacity - The largest number of slices kept; the rest are dropped.
 * @param themeSettings - The theme; its palette colors slices that have no color setting.
 * @returns The pie series, with selected points pulled out of the pie (`sliced`).
 */
const createBasicPieSeries = (
  chartData: CategoricalChartData,
  dataOptions: CategoricalChartDataOptionsInternal,
  seriesCapacity: number,
  themeSettings?: CompleteThemeSettingsInternal,
): SeriesType[] => {
  if (chartData.xAxisCount === 0) {
    const seriesValues = chartData.series.slice(0, seriesCapacity);
    const categories = seriesValues.map((s) => s.title ?? s.name);

    return [
      {
        name: '',
        data: seriesValues
          .map(
            (v: CategoricalSeriesValues) =>
              formatSeries(v, [0], false, categories, undefined, true).data,
          )
          .flat()
          .map((v, index) => {
            return {
              ...v,
              sliced: v.selected ?? false,
              name: categories[index],
              color:
                getColorSetting(dataOptions, seriesValues[index].name) ??
                getPaletteColor(themeSettings?.palette.variantColors, index),
            };
          }),
        boostThreshold: 0,
        turboThreshold: 0,
      },
    ];
  } else {
    const categories = chartData.xValues
      .slice(0, seriesCapacity)
      .map((xAxisValue: CategoricalXValues) => xAxisValue.xValues.join(','));
    const indexMap = categories.map((category: string, i: number) => i);
    const categoryColors = categories.map(
      (c, i) =>
        (dataOptions.seriesToColorMap as ValueToColorMap)?.[c] ??
        getPaletteColor(themeSettings?.palette?.variantColors, i),
    );

    return chartData.series.map((v: CategoricalSeriesValues) => {
      const { data, ...otherSeriesOptions } = formatSeries(
        v,
        indexMap,
        false,
        categories,
        categoryColors,
        true,
      );
      return {
        ...otherSeriesOptions,
        data: data.map((v) => ({
          ...v,
          sliced: v.selected ?? false,
        })),
        boostThreshold: 0,
        turboThreshold: 0,
      };
    });
  }
};

/**
 * Input of {@link getPieSeries} and {@link getPieConvolutionSeries}.
 */
type PieSeriesParams = {
  chartData: CategoricalChartData;
  dataOptions: CategoricalChartDataOptionsInternal;
  seriesCapacity: number;
  convolution?: Convolution;
  themeSettings?: CompleteThemeSettingsInternal;
};

/**
 * Creates pie chart series with convolution applied.
 * Returns the complete series ready for chart rendering.
 *
 * @param params - The categorical chart data, the chart data options, the largest number of
 *   slices (`seriesCapacity`), the convolution settings and the theme settings.
 * @returns The pie series. Slices of the first series are merged into one "Other" slice only when
 *   convolution is enabled, a `selectedConvolutionType` is set, that mode's cutoff
 *   (`minimalIndependentSlicePercentage` or `independentSlicesCount`) is set, and some slices
 *   fall outside it; otherwise the series are returned unmerged.
 */
export const getPieSeries = (params: PieSeriesParams): SeriesType[] => {
  const { chartData, dataOptions, seriesCapacity, convolution, themeSettings } = params;
  const basicSeries = createBasicPieSeries(chartData, dataOptions, seriesCapacity, themeSettings);

  if (!convolution?.enabled) {
    return basicSeries;
  }

  const transformer =
    convolution.selectedConvolutionType === 'byPercentage'
      ? withConvolutionByPercentage({ convolution })
      : convolution.selectedConvolutionType === 'bySlicesCount'
      ? withConvolutionBySlicesCount({ convolution })
      : (input: { series: SeriesType[]; convolutionSeries: SeriesType[] }) => input;

  const { series } = transformer({ series: basicSeries, convolutionSeries: [] });
  return series;
};

/**
 * Returns only the convolution series (breakdown of "Others" slice).
 * This is separate data for drill-down functionality.
 *
 * @param params - The categorical chart data, the chart data options, the largest number of
 *   slices (`seriesCapacity`), the convolution settings and the theme settings.
 * @returns The series of slices merged into the "Other" slice, or an empty array when
 *   convolution is disabled or no slice was merged.
 */
export const getPieConvolutionSeries = (params: PieSeriesParams): SeriesPieOptions[] => {
  const { chartData, dataOptions, seriesCapacity, convolution, themeSettings } = params;
  if (!convolution?.enabled) {
    return [];
  }

  const basicSeries = createBasicPieSeries(chartData, dataOptions, seriesCapacity, themeSettings);

  const transformer =
    convolution.selectedConvolutionType === 'byPercentage'
      ? withConvolutionByPercentage({ convolution })
      : convolution.selectedConvolutionType === 'bySlicesCount'
      ? withConvolutionBySlicesCount({ convolution })
      : () => ({ series: basicSeries, convolutionSeries: [] });

  const { convolutionSeries } = transformer({ series: basicSeries, convolutionSeries: [] });
  return convolutionSeries;
};

/**
 * Convert categorical chart data into renderable highcharts pie series.
 *
 * @param chartData - The source categorical chart data.
 * @param dataOptions - Chart data configuration options.
 * @param designOptions - Design and styling options including convolution settings.
 * @param themeSettings - Theme configuration for colors and styling.
 * @returns Formatted pie chart data with series, alerts, and convolution series.
 */
export const formatCategoricalChartData = (
  chartData: CategoricalChartData,
  dataOptions: CategoricalChartDataOptionsInternal,
  designOptions: PieChartDesignOptions,
  themeSettings?: CompleteThemeSettingsInternal,
): FormattedPieChartData => {
  const { seriesCapacity } = designOptions.dataLimits;
  const convolution = designOptions?.convolution;

  // Generate alerts using pure function
  const alerts = getPieAlerts(chartData, seriesCapacity);

  // Get final series with convolution applied (if enabled)
  const series = getPieSeries({
    chartData,
    dataOptions,
    seriesCapacity,
    convolution,
    themeSettings,
  });

  // Get separate convolution series for drill-down functionality
  const convolutionSeries = getPieConvolutionSeries({
    chartData,
    dataOptions,
    seriesCapacity,
    convolution,
    themeSettings,
  });

  return {
    series,
    alerts,
    convolutionSeries,
  };
};
