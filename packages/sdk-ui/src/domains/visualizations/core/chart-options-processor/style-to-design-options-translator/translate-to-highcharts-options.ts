import { merge } from 'ts-deepmerge';

import type { CartesianChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types';
import type {
  AreaStyleOptions,
  AxisLabel,
  BaseAxisStyleOptions,
  BaseStyleOptions,
  BoxplotStyleOptions,
  ChartStyleOptions,
  ChartType,
  FunnelStyleOptions,
  LineStyleOptions,
  LineWidth,
  Markers,
  Navigator,
  PieSeriesLabels,
  PieStyleOptions,
  PolarStyleOptions,
  ScattermapStyleOptions,
  ScatterStyleOptions,
  SeriesLabels,
  StackableStyleOptions,
  SunburstStyleOptions,
  TreemapStyleOptions,
} from '@/types';

import { withYAxisNormalizationForPolar } from '../cartesian/utils/axis/axis-builders.js';
import { getDefaultStyleOptions } from '../chart-options-service.js';
import { chartSubtypeToDesignOptions } from '../subtype-to-design-options.js';
import type { Axis } from '../translations/axis-section.js';
import {
  BaseDesignOptions,
  CATEGORIES_CAPACITY,
  PIE_SERIES_CAPACITY,
  SCATTER_CATEGORIES_CAPACITY,
  SERIES_CAPACITY,
} from '../translations/base-design-options.js';
import type {
  AreaChartDesignOptions,
  BaseDesignOptionsType,
  BoxplotChartDesignOptions,
  FunnelChartDesignOptions,
  LineChartDesignOptions,
  PieChartDesignOptions,
  PolarChartDesignOptions,
  PolarType,
  ScatterChartDesignOptions,
  ScattermapChartDesignOptions,
  StackableChartDesignOptions,
  SunburstChartDesignOptions,
  TreemapChartDesignOptions,
} from '../translations/design-options.js';
import {
  DefaultFunnelDirection,
  DefaultFunnelSeriesLabels,
  DefaultFunnelSize,
  DefaultFunnelType,
} from '../translations/funnel-plot-options.js';
import type { Marker } from '../translations/marker-section.js';
import type { PieType } from '../translations/pie-plot-options.js';
import type { ScatterMarkerSize } from '../translations/scatter-plot-options.js';
import { defaultScatterMarkerSize } from '../translations/scatter-plot-options.js';
import type { StackType } from '../translations/translations-to-highcharts.js';
import type { CartesianChartType, SeriesDesignOptions } from '../translations/types.js';
import {
  extendStyleOptionsWithDefaults,
  getDesignOptionsPerSeries,
} from './prepare-design-options.js';

const getAxisLabel = (axis: AxisLabel | undefined, defaultAxis: Axis): Axis => {
  if (!axis) return defaultAxis;
  return {
    enabled: axis.enabled,
    gridLine: axis.gridLines,
    labels: axis.labels?.enabled,
    type: axis.logarithmic ? 'logarithmic' : 'linear',
    titleEnabled: axis.title?.enabled,
    title: axis?.title?.text || null,
    min: axis.min ?? null,
    max: axis.max ?? null,
    tickInterval: axis.isIntervalEnabled && axis?.intervalJumps ? axis?.intervalJumps : null,
  };
};

const getNavigator = (navigator: Navigator | undefined): Navigator => {
  return navigator?.enabled
    ? {
        enabled: true,
        scrollerLocation: navigator?.scrollerLocation,
        onScrollerChange: navigator?.onScrollerChange,
      }
    : { enabled: false };
};

const getY2AxisLabel = (axisLabel: AxisLabel): Axis => {
  const axis = getAxisLabel(axisLabel, BaseDesignOptions.yAxis);
  axis.gridLine = axisLabel.templateMainYHasGridLines || false;
  return axis;
};

const getLineWidth = (lineWidth: LineWidth): number => {
  let width = 1;
  switch (lineWidth.width) {
    case 'thin':
      width = 1;
      break;
    case 'bold':
      width = 3;
      break;
    case 'thick':
      width = 5;
      break;
  }

  return width;
};

export const DefaultStackType: StackType = 'classic';
/**
 * Translates the style options shared by all cartesian charts (legend, series labels, navigator
 * and the x, x2, y and y2 axes) into the base cartesian design options.
 *
 * @param styleOptions - The cartesian style options.
 * @param shouldHaveY2Axis - Whether a data option is shown on the right axis. The `y2Axis` design
 *   options are set only when this is true and `styleOptions.y2Axis` is set.
 * @returns The base cartesian design options. Their data limits are always the cartesian
 *   defaults; `styleOptions.dataLimits` is not read here.
 */
export const getCartesianChartStyle = (
  styleOptions: BaseStyleOptions & BaseAxisStyleOptions & { seriesLabels?: SeriesLabels },
  shouldHaveY2Axis: boolean,
): BaseDesignOptionsType => {
  const dataLimits = getCartesianDataLimits();
  const xAxis = getAxisLabel(styleOptions.xAxis, BaseDesignOptions.xAxis);
  let x2Axis = null;
  if (styleOptions?.xAxis?.x2Title?.enabled && styleOptions?.xAxis?.x2Title?.text) {
    x2Axis = {
      ...BaseDesignOptions.xAxis,
      title: styleOptions.xAxis.x2Title.text,
    };
  }

  const yAxis = getAxisLabel(styleOptions.yAxis, BaseDesignOptions.yAxis);
  const y2Axis: Axis | undefined =
    shouldHaveY2Axis && styleOptions.y2Axis
      ? {
          type: 'linear',
          enabled: true,
          titleEnabled: true,
          title: 'Y2 Axis title',
          gridLine: true,
          labels: true,
          min: null,
          max: null,
          tickInterval: null,
          ...getY2AxisLabel(styleOptions.y2Axis),
        }
      : undefined;

  const autoZoom = getNavigator(styleOptions.navigator);

  return {
    ...BaseDesignOptions,
    legend: styleOptions.legend,
    autoZoom,
    ...(styleOptions.seriesLabels && { seriesLabels: styleOptions.seriesLabels }),
    xAxis,
    yAxis,
    ...(y2Axis && { y2Axis }),
    ...(x2Axis && { x2Axis }),
    dataLimits,
  };
};

const getMarkers = (marker: Markers): Marker => {
  return {
    enabled: marker.enabled,
    fill: marker.fill === 'filled' ? 'full' : 'hollow',
    size: marker.size === 'small' ? 'small' : 'large',
  };
};

/**
 * Translates the style options of a stackable cartesian chart into design options. Used for
 * area charts.
 *
 * @param styleOptions - The stackable chart style options.
 * @param dataOptions - The cartesian data options, for the per-series design options.
 * @param hasY2Axis - Whether a data option is shown on the right axis.
 * @param chartType - The cartesian chart type, used to translate per-series style options.
 * @returns The base cartesian design options plus `designPerSeries`, the total labels and the
 *   `classic` stack type. `translateStyleOptionsToDesignOptions` then overlays the stack type
 *   of the subtype.
 */
export const getStackableChartDesignOptions = (
  styleOptions: AreaStyleOptions | StackableStyleOptions,
  dataOptions: CartesianChartDataOptionsInternal,
  hasY2Axis: boolean,
  chartType: CartesianChartType,
): StackableChartDesignOptions => {
  const cartesianDesignOptions = getCartesianChartStyle(styleOptions, hasY2Axis);
  const styleOptionsWithDefaults = extendStyleOptionsWithDefaults(
    styleOptions ?? {},
    getDefaultStyleOptions(),
  );
  const designPerSeries = getDesignOptionsPerSeries(
    dataOptions,
    chartType,
    styleOptionsWithDefaults,
  );
  return {
    ...cartesianDesignOptions,
    designPerSeries,
    stackType: DefaultStackType,
    totalLabels: styleOptions.totalLabels,
  };
};

/**
 * Translates the style options of one series into series design options.
 *
 * @param chartType - The chart type. Only `line` adds the `line`, `marker` and `step` options.
 * @param styleOptions - The series style options, already merged over the chart style options.
 * @returns The base cartesian design options, plus the line, marker and step settings for a line
 *   chart.
 */
export const getSeriesChartDesignOptions = (
  chartType: ChartType,
  styleOptions: ChartStyleOptions,
): SeriesDesignOptions => {
  const seriesDesignOptions = getCartesianChartStyle(
    styleOptions as LineStyleOptions,
    false,
  ) as SeriesDesignOptions;
  if (chartType === 'line') {
    const lineStyleOptions = styleOptions as LineStyleOptions;

    if (lineStyleOptions.line) {
      seriesDesignOptions.line = {
        width:
          lineStyleOptions.line?.width ??
          getLineWidth(lineStyleOptions.lineWidth ?? { width: 'bold' }),
        dashStyle: lineStyleOptions.line?.dashStyle,
        endCap: lineStyleOptions.line?.endCap,
        shadow: lineStyleOptions.line?.shadow,
      };
    }

    seriesDesignOptions.marker = getMarkers(
      lineStyleOptions?.markers ?? { enabled: true, fill: 'filled', size: 'small' },
    );

    if (lineStyleOptions.subtype === 'line/step') {
      (seriesDesignOptions as LineChartDesignOptions).step =
        lineStyleOptions.stepPosition || 'left';
    }
  }
  return seriesDesignOptions;
};

/**
 * Translates line chart style options into line chart design options.
 *
 * @param styleOptions - The line chart style options.
 * @param dataOptions - The cartesian data options, for the per-series design options.
 * @param hasY2Axis - Whether a data option is shown on the right axis.
 * @returns The base cartesian design options plus markers (small and filled by default), line
 *   settings (`bold` width by default), `designPerSeries`, and `step` for the `line/step`
 *   subtype.
 */
export const getLineChartDesignOptions = (
  styleOptions: LineStyleOptions,
  dataOptions: CartesianChartDataOptionsInternal,
  hasY2Axis: boolean,
): LineChartDesignOptions => {
  const style = getCartesianChartStyle(styleOptions, hasY2Axis);
  style.marker = getMarkers(
    styleOptions?.markers ?? { enabled: true, fill: 'filled', size: 'small' },
  );
  const styleOptionsWithDefaults = extendStyleOptionsWithDefaults(
    styleOptions ?? {},
    getDefaultStyleOptions(),
  );
  const designPerSeries = getDesignOptionsPerSeries(dataOptions, 'line', styleOptionsWithDefaults);

  const result: LineChartDesignOptions = {
    ...style,
    designPerSeries,
    line: {
      width: styleOptions.line?.width ?? getLineWidth(styleOptions.lineWidth ?? { width: 'bold' }),
      dashStyle: styleOptions.line?.dashStyle,
      endCap: styleOptions.line?.endCap,
      shadow: styleOptions.line?.shadow,
    },
  };

  if (styleOptions.subtype === 'line/step') {
    result.step = styleOptions.stepPosition || 'left';
  }

  return result;
};

/**
 * Translates area chart style options into area chart design options.
 *
 * @param styleOptions - The area chart style options.
 * @param dataOptions - The cartesian data options, for the per-series design options.
 * @param hasY2Axis - Whether a data option is shown on the right axis.
 * @returns The stackable design options plus markers (small and filled by default) and line
 *   settings (`thin` width by default).
 */
export const getAreaChartDesignOptions = (
  styleOptions: AreaStyleOptions,
  dataOptions: CartesianChartDataOptionsInternal,
  hasY2Axis: boolean,
): AreaChartDesignOptions => {
  return {
    ...getStackableChartDesignOptions(styleOptions, dataOptions, hasY2Axis, 'area'),
    marker: getMarkers(styleOptions?.markers ?? { enabled: true, fill: 'filled', size: 'small' }),
    line: {
      width: styleOptions.line?.width ?? getLineWidth(styleOptions.lineWidth ?? { width: 'thin' }),
      dashStyle: styleOptions.line?.dashStyle,
      endCap: styleOptions.line?.endCap,
      shadow: styleOptions.line?.shadow,
    },
  };
};

const getDataLimits = (
  styleOptions: BaseStyleOptions,
  chartDataType: 'categorical' | 'pie' | 'scatter',
) => {
  const dataLimits = {
    seriesCapacity:
      chartDataType === 'categorical'
        ? CATEGORIES_CAPACITY
        : chartDataType === 'pie'
        ? PIE_SERIES_CAPACITY
        : SERIES_CAPACITY,
    categoriesCapacity:
      chartDataType === 'scatter' ? SCATTER_CATEGORIES_CAPACITY : CATEGORIES_CAPACITY,
  };
  const styleDataLimits = styleOptions?.dataLimits ?? {};

  if (
    'categoriesCapacity' in styleDataLimits &&
    styleDataLimits?.categoriesCapacity !== undefined
  ) {
    dataLimits.categoriesCapacity = styleDataLimits?.categoriesCapacity;
  }

  if (styleDataLimits?.seriesCapacity !== undefined) {
    dataLimits.seriesCapacity = styleDataLimits?.seriesCapacity;
  }
  return dataLimits;
};

function getCartesianDataLimits(): {
  seriesCapacity: number;
  categoriesCapacity: number;
} {
  return {
    seriesCapacity: SERIES_CAPACITY,
    categoriesCapacity: CATEGORIES_CAPACITY,
  };
}

const DefaultPieSeriesLabels: PieSeriesLabels = {
  enabled: true,
  showCategory: true,
  showValue: true,
  percentageLabels: {
    enabled: true,
    showDecimals: false,
  },
};

export const DefaultPieType = 'classic';
/**
 * Translates pie chart style options into pie chart design options.
 *
 * @param styleOptions - The pie chart style options. The deprecated `labels` are read when the
 *   matching `seriesLabels` field is not set.
 * @returns The pie design options: series labels, the pie type from the subtype (`classic` by
 *   default), convolution (disabled by default), legend and the pie data limits.
 */
export const getPieChartDesignOptions = (styleOptions: PieStyleOptions): PieChartDesignOptions => {
  const { legend, labels, subtype, seriesLabels } = styleOptions;

  let pieSeriesLabels: PieSeriesLabels = DefaultPieSeriesLabels;
  if (seriesLabels || labels) {
    pieSeriesLabels = {
      ...seriesLabels,
      enabled: seriesLabels?.enabled ?? labels?.enabled ?? DefaultPieSeriesLabels.enabled,
      showCategory:
        seriesLabels?.showCategory ?? labels?.categories ?? DefaultPieSeriesLabels.showCategory,
      showValue: seriesLabels?.showValue ?? labels?.value ?? DefaultPieSeriesLabels.showValue,
      percentageLabels: {
        ...seriesLabels?.percentageLabels,
        enabled:
          seriesLabels?.percentageLabels?.enabled ??
          labels?.percent ??
          DefaultPieSeriesLabels.percentageLabels?.enabled ??
          false,
        showDecimals:
          seriesLabels?.percentageLabels?.showDecimals ??
          labels?.decimals ??
          DefaultPieSeriesLabels.percentageLabels?.showDecimals ??
          false,
      },
    };
  }

  // Determine pie type from subtype, falling back to default
  const subtypeDesignOptions = subtype ? chartSubtypeToDesignOptions[subtype] : undefined;
  const pieType: PieType = subtypeDesignOptions?.pieType || DefaultPieType;

  const convolution = styleOptions?.convolution ? styleOptions.convolution : { enabled: false };

  const dataLimits = getDataLimits(styleOptions, 'pie');

  return {
    ...BaseDesignOptions,
    seriesLabels: pieSeriesLabels,
    pieType,
    convolution,
    legend,
    dataLimits,
  };
};

/**
 * Translates funnel chart style options into funnel chart design options.
 *
 * @param styleOptions - The funnel chart style options. The deprecated `labels` are read when the
 *   matching `seriesLabels` field is not set.
 * @returns The funnel design options: type, size and direction (with their defaults), legend,
 *   series labels and the categorical data limits.
 */
export const getFunnelChartDesignOptions = (
  styleOptions: FunnelStyleOptions,
): FunnelChartDesignOptions => {
  const {
    funnelType = DefaultFunnelType,
    funnelSize = DefaultFunnelSize,
    funnelDirection = DefaultFunnelDirection,
    legend,
    labels,
    seriesLabels,
  } = styleOptions;

  const dataLimits = getDataLimits(styleOptions, 'categorical');

  return {
    ...BaseDesignOptions,
    funnelSize,
    funnelType,
    funnelDirection,
    legend,
    dataLimits,
    seriesLabels: {
      ...(seriesLabels ?? {}),
      enabled: seriesLabels?.enabled ?? labels?.enabled ?? DefaultFunnelSeriesLabels.enabled,
      showCategory:
        seriesLabels?.showCategory ?? labels?.categories ?? DefaultFunnelSeriesLabels.showCategory,
      showValue: seriesLabels?.showValue ?? labels?.value ?? DefaultFunnelSeriesLabels.showValue,
      showPercentage:
        seriesLabels?.showPercentage ?? labels?.percent ?? DefaultFunnelSeriesLabels.showPercentage,
      showPercentDecimals:
        seriesLabels?.showPercentDecimals ??
        labels?.decimals ??
        DefaultFunnelSeriesLabels.showPercentDecimals,
    },
  };
};

/**
 * Treats treemap style options as treemap design options.
 *
 * @param styleOptions - The treemap style options.
 * @returns The same object, cast; no translation is applied.
 */
export const getTreemapChartDesignOptions = (
  styleOptions: TreemapStyleOptions,
): TreemapChartDesignOptions => {
  return styleOptions as TreemapChartDesignOptions;
};

/**
 * Treats sunburst style options as sunburst design options.
 *
 * @param styleOptions - The sunburst style options.
 * @returns The same object, cast; no translation is applied.
 */
export const getSunburstChartDesignOptions = (
  styleOptions: SunburstStyleOptions,
): SunburstChartDesignOptions => {
  return styleOptions as SunburstChartDesignOptions;
};

const DefaultPolarType: PolarType = 'column';
/**
 * Translates polar chart style options into polar chart design options.
 *
 * @param styleOptions - The polar chart style options.
 * @param dataOptions - The cartesian data options, for the per-series design options.
 * @returns The base cartesian design options (without a y2 axis) plus `designPerSeries` and the
 *   `column` polar type, with the y-axis title disabled. `translateStyleOptionsToDesignOptions`
 *   then overlays the polar type of the subtype.
 */
export const getPolarChartDesignOptions = (
  styleOptions: PolarStyleOptions,
  dataOptions: CartesianChartDataOptionsInternal,
): PolarChartDesignOptions => {
  const style = getCartesianChartStyle(styleOptions, false);
  const styleOptionsWithDefaults = extendStyleOptionsWithDefaults(
    styleOptions ?? {},
    getDefaultStyleOptions(),
  );
  const designPerSeries = getDesignOptionsPerSeries(dataOptions, 'polar', styleOptionsWithDefaults);

  const designOptionsBase = {
    ...style,
    polarType: DefaultPolarType,
    designPerSeries,
  };

  // Apply polar-specific Y-axis normalization at design options level
  // This disables Y-axis titles which are not meaningful in polar coordinate system
  return withYAxisNormalizationForPolar(designOptionsBase);
};

const getScatterChartMarkerSize = (markerSize?: ScatterMarkerSize) => {
  return {
    ...defaultScatterMarkerSize,
    ...markerSize,
  };
};

/**
 * Translates scatter chart style options into scatter chart design options.
 *
 * @param styleOptions - The scatter chart style options.
 * @returns The base cartesian design options (without a y2 axis) plus markers, the marker size
 *   range merged over the defaults, the legend and the scatter data limits, with no line between
 *   points.
 */
export const getScatterChartDesignOptions = (
  styleOptions: ScatterStyleOptions,
): ScatterChartDesignOptions => {
  return {
    ...getCartesianChartStyle(styleOptions, false),
    lineWidth: 0,
    marker: getMarkers(styleOptions?.markers ?? { enabled: true, fill: 'filled', size: 'small' }),
    dataLimits: getDataLimits(styleOptions, 'scatter'),
    markerSize: getScatterChartMarkerSize(styleOptions.markerSize),
    legend: styleOptions.legend,
  };
};

/**
 * Translates boxplot style options into boxplot design options.
 *
 * @param styleOptions - The boxplot style options.
 * @returns The base cartesian design options (without a y2 axis) plus the box type: `hollow` for
 *   the `boxplot/hollow` subtype, `full` otherwise.
 */
export const getBoxplotChartDesignOptions = (
  styleOptions: BoxplotStyleOptions,
): BoxplotChartDesignOptions => {
  return {
    ...getCartesianChartStyle(styleOptions, false),
    boxplotType: styleOptions.subtype === 'boxplot/hollow' ? 'hollow' : 'full',
  };
};

const defaultScattermapMarkers: ScattermapChartDesignOptions['markers'] = {
  fill: 'filled',
  size: {
    defaultSize: 4,
    minSize: 4,
    maxSize: 24,
  },
};

/**
 * Translates scattermap style options into scattermap design options.
 *
 * @param styleOptions - The scattermap style options.
 * @returns The base design options plus the markers, deep-merged over the defaults (filled,
 *   4 to 24 pixels).
 */
export const getScattermapChartDesignOptions = (
  styleOptions: ScattermapStyleOptions,
): ScattermapChartDesignOptions => {
  return {
    ...BaseDesignOptions,
    markers: merge(
      defaultScattermapMarkers,
      styleOptions.markers || {},
    ) as ScattermapChartDesignOptions['markers'],
  };
};
