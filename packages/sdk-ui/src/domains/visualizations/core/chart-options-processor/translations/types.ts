import type { AreamapChartDesignOptions } from '@/domains/visualizations/components/chart/restructured-charts/areamap-chart/types';
import type { StreamgraphChartDesignOptions } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/cartesians/stackable/streamgraph-chart/types';

import type { ChartType } from '../../../../../types';
import type { ChartDataOptionsInternal } from '../../chart-data-options/types';
import type {
  AreaChartDesignOptions,
  AreaRangeChartDesignOptions,
  BarChartDesignOptions,
  BaseDesignOptionsType,
  BoxplotChartDesignOptions,
  CalendarHeatmapChartDesignOptions,
  ColumnChartDesignOptions,
  FunnelChartDesignOptions,
  IndicatorChartDesignOptions,
  KpiChartDesignOptions,
  LineChartDesignOptions,
  PieChartDesignOptions,
  PolarChartDesignOptions,
  SankeyChartDesignOptions,
  ScatterChartDesignOptions,
  ScattermapChartDesignOptions,
  SunburstChartDesignOptions,
  TreemapChartDesignOptions,
} from './design-options';

/**
 * Style configuration for text elements in charts and UI components.
 * Defines the visual appearance and behavior of text rendering.
 *
 * @public
 */
export type TextStyle = {
  /**
   * Font family name for the text.
   * Examples: 'Arial', 'Helvetica', 'Times New Roman', 'sans-serif'.
   */
  fontFamily?: string;
  /**
   * Font size in CSS units (px, em, rem, pt, etc.).
   * Examples: '12px', '1.2em', '16pt'.
   */
  fontSize?: string;
  /**
   * Font weight for text rendering.
   * Examples: 'normal', 'bold', '100', '200', '300', '400', '500', '600', '700', '800', '900'.
   */
  fontWeight?: string;
  /**
   * Font style for text rendering.
   * Examples: 'normal', 'italic', 'oblique'.
   */
  fontStyle?: string;
  /**
   * Text color in any valid CSS color format.
   * Examples: '#FF0000', 'rgb(255, 0, 0)', 'red', 'rgba(255, 0, 0, 0.5)'.
   */
  color?: string;
  /**
   * Text outline/stroke configuration.
   * Defines the outline color and width for text rendering.
   * Examples: '1px solid black', '2px #333'.
   */
  textOutline?: string;
  /**
   * CSS pointer-events property for text interaction.
   * Controls how the text responds to mouse events.
   * Examples: 'auto', 'none', 'visible', 'visibleFill', 'visibleStroke'.
   */
  pointerEvents?: string;
  /**
   * Text overflow handling behavior.
   * Controls how text is displayed when it exceeds its container.
   * Examples: 'clip', 'ellipsis', 'visible', 'hidden'.
   */
  textOverflow?: string;
};

export const POLAR_CHART_TYPES = ['polar'] as const;
/**
 * Polar chart types. Polar is also one of the {@link CartesianChartType} values.
 */
export type PolarChartType = (typeof POLAR_CHART_TYPES)[number];

export const CARTESIAN_CHART_TYPES = [
  'line',
  'area',
  'bar',
  'column',
  'streamgraph',
  ...POLAR_CHART_TYPES,
] as const;
/**
 * Cartesian family of chart types.
 *
 * @expandType
 * @public
 */
export type CartesianChartType = (typeof CARTESIAN_CHART_TYPES)[number];

export const CATEGORICAL_CHART_TYPES = ['pie', 'funnel', 'treemap', 'sunburst'] as const;
/**
 * Categorical family of chart types.
 *
 * @expandType
 * @public
 */
export type CategoricalChartType = (typeof CATEGORICAL_CHART_TYPES)[number];

export const SCATTER_CHART_TYPES = ['scatter'] as const;
/**
 * Scatter chart types.
 *
 * @expandType
 * @public
 */
export type ScatterChartType = (typeof SCATTER_CHART_TYPES)[number];

export const TABLE_TYPES = ['table'] as const;
/**
 * Table chart types.
 *
 * @expandType
 * @public
 */
export type TableChartType = (typeof TABLE_TYPES)[number];

/**
 * Table chart types.
 *
 * @expandType
 * @public
 */
export type TableType = TableChartType;

const INDICATOR_CHART_TYPES = ['indicator'] as const;
/**
 * Indicator chart types.
 *
 * @expandType
 * @public
 */
export type IndicatorChartType = (typeof INDICATOR_CHART_TYPES)[number];

export const BOXPLOT_CHART_TYPES = ['boxplot'] as const;
/**
 * Boxplot chart types.
 *
 * @expandType
 * @public
 */
export type BoxplotChartType = (typeof BOXPLOT_CHART_TYPES)[number];

export const AREAMAP_CHART_TYPES = ['areamap'] as const;
/**
 * Areamap chart types.
 *
 * @expandType
 * @public
 */
export type AreamapChartType = (typeof AREAMAP_CHART_TYPES)[number];

const IMAGE_CHART_TYPES = ['image'] as const;
/**
 * Image chart types, used for widgets that show a static image instead of a chart.
 */
export type ImageChartType = (typeof IMAGE_CHART_TYPES)[number];

export const SCATTERMAP_CHART_TYPES = ['scattermap'] as const;
/**
 * Scattermap chart types.
 *
 * @expandType
 * @public
 */
export type ScattermapChartType = (typeof SCATTERMAP_CHART_TYPES)[number];

/** Chart type strings recognized as KPI charts. */
export const KPI_CHART_TYPES = ['kpi'] as const;
/**
 * KPI chart types.
 *
 * @expandType
 * @public
 */
export type KpiChartType = (typeof KPI_CHART_TYPES)[number];

/**
 * Checks whether the given chart type is a {@link KpiChartType}.
 *
 * @param chartType - The chart type to check.
 * @returns `true` for `kpi`, otherwise `false`.
 */
export const isKpi = (chartType: ChartType): chartType is KpiChartType =>
  KPI_CHART_TYPES.find((value) => value === chartType) !== undefined;

export const CALENDAR_HEATMAP_CHART_TYPES = ['calendar-heatmap'] as const;
/**
 * Calendar heatmap chart types.
 *
 * @expandType
 * @public
 */
export type CalendarHeatmapChartType = (typeof CALENDAR_HEATMAP_CHART_TYPES)[number];

export const RANGE_CHART_TYPES = ['arearange'] as const;
/**
 * AreaRange chart types.
 *
 * @expandType
 * @public
 */
export type RangeChartType = (typeof RANGE_CHART_TYPES)[number];

export const SANKEY_CHART_TYPES = ['sankey'] as const;
/**
 * Sankey chart types.
 *
 * @expandType
 * @public
 */
export type SankeyChartType = (typeof SANKEY_CHART_TYPES)[number];

/**
 * The category of data structure for a group of charts. For example, both `line` and `bar`
 * charts have the `cartesian` data type, while a scatter (bubble) chart has its own.
 */
export type ChartDataType =
  | 'cartesian'
  | 'categorical'
  | 'scatter'
  | 'table'
  | 'indicator'
  | 'areamap'
  | 'arearange';

/**
 * Design options for a specific chart type.
 */
export type DesignOptions<SpecificChartType extends ChartType = ChartType> =
  SpecificChartType extends 'line'
    ? LineChartDesignOptions
    : SpecificChartType extends 'area'
    ? AreaChartDesignOptions
    : SpecificChartType extends 'bar'
    ? BarChartDesignOptions
    : SpecificChartType extends 'column'
    ? ColumnChartDesignOptions
    : SpecificChartType extends 'streamgraph'
    ? StreamgraphChartDesignOptions
    : SpecificChartType extends 'pie'
    ? PieChartDesignOptions
    : SpecificChartType extends 'funnel'
    ? FunnelChartDesignOptions
    : SpecificChartType extends 'polar'
    ? PolarChartDesignOptions
    : SpecificChartType extends 'indicator'
    ? IndicatorChartDesignOptions
    : SpecificChartType extends 'scatter'
    ? ScatterChartDesignOptions
    : SpecificChartType extends 'treemap'
    ? TreemapChartDesignOptions
    : SpecificChartType extends 'sunburst'
    ? SunburstChartDesignOptions
    : SpecificChartType extends 'boxplot'
    ? BoxplotChartDesignOptions
    : SpecificChartType extends 'areamap'
    ? AreamapChartDesignOptions
    : SpecificChartType extends 'scattermap'
    ? ScattermapChartDesignOptions
    : SpecificChartType extends 'calendar-heatmap'
    ? CalendarHeatmapChartDesignOptions
    : SpecificChartType extends 'kpi'
    ? KpiChartDesignOptions
    : SpecificChartType extends 'arearange'
    ? AreaRangeChartDesignOptions
    : SpecificChartType extends 'sankey'
    ? SankeyChartDesignOptions
    : never;

/** A unique identifier for a series to be found in {@link ChartDataOptionsInternal}. */
type SeriesId = string;

/**
 * Design options for a chart.
 * This includes global design options and specific design options per series.
 */
export type ChartDesignOptions<SpecificChartType extends ChartType = ChartType> =
  DesignOptions<SpecificChartType>;

/**
 * Design options, limited to the only series relevant options.
 */
export type SeriesDesignOptions = Pick<BaseDesignOptionsType, 'marker'> &
  Pick<LineChartDesignOptions, 'line'>;
/**
 * Design options for each series, keyed by series ID.
 */
export type DesignPerSeries = { designPerSeries: Record<SeriesId, SeriesDesignOptions> };

/**
 * Checks whether the given chart type is a {@link CartesianChartType}.
 *
 * @param chartType - The chart type to check.
 * @returns `true` for `line`, `area`, `bar`, `column`, `streamgraph` or `polar`, otherwise
 *   `false`.
 */
export const isCartesian = (chartType: ChartType): chartType is CartesianChartType => {
  // Use .find instead of .includes for a more flexible type signature
  return CARTESIAN_CHART_TYPES.find((value) => value === chartType) !== undefined;
};

/**
 * Checks whether the given chart type is a {@link CategoricalChartType}.
 *
 * @param chartType - The chart type to check.
 * @returns `true` for `pie`, `funnel`, `treemap` or `sunburst`, otherwise `false`.
 */
export const isCategorical = (chartType: ChartType): chartType is CategoricalChartType => {
  // Use .find instead of .includes for a more flexible type signature
  return CATEGORICAL_CHART_TYPES.find((value) => value === chartType) !== undefined;
};

/**
 * Checks whether the given chart type is a {@link ScatterChartType}.
 *
 * @param chartType - The chart type to check.
 * @returns `true` for `scatter`, otherwise `false`.
 */
export const isScatter = (chartType: ChartType): chartType is ScatterChartType => {
  // Use .find instead of .includes for a more flexible type signature
  return SCATTER_CHART_TYPES.find((value) => value === chartType) !== undefined;
};

/**
 * Checks whether the given chart type is a {@link ScattermapChartType}.
 *
 * @param chartType - The chart type to check.
 * @returns `true` for `scattermap`, otherwise `false`.
 */
export const isScattermap = (chartType: ChartType): chartType is ScattermapChartType => {
  // Use .find instead of .includes for a more flexible type signature
  return SCATTERMAP_CHART_TYPES.find((value) => value === chartType) !== undefined;
};

/**
 * Checks whether the given chart type is an indicator chart type.
 *
 * @param chartType - The chart type to check.
 * @returns `true` for `indicator`, otherwise `false`.
 */
export const isIndicator = (chartType: ChartType): chartType is 'indicator' => {
  return INDICATOR_CHART_TYPES.find((value) => value === chartType) !== undefined;
};

/**
 * Checks whether the given chart type is a {@link PolarChartType}.
 *
 * @param chartType - The chart type to check.
 * @returns `true` for `polar`, otherwise `false`.
 */
export const isPolar = (chartType: ChartType): chartType is PolarChartType => {
  return POLAR_CHART_TYPES.find((value) => value === chartType) !== undefined;
};

/**
 * Checks whether the given chart type is a {@link TableType}.
 *
 * @param chartType - The chart type to check.
 * @returns `true` for `table`, otherwise `false`.
 */
export const isTable = (chartType: ChartType | TableType): chartType is TableType => {
  return TABLE_TYPES.find((value) => value === chartType) !== undefined;
};

/**
 * Checks whether the given chart type is a {@link BoxplotChartType}.
 *
 * @param chartType - The chart type to check.
 * @returns `true` for `boxplot`, otherwise `false`.
 */
export const isBoxplot = (chartType: ChartType): chartType is BoxplotChartType => {
  return BOXPLOT_CHART_TYPES.find((value) => value === chartType) !== undefined;
};

/**
 * Checks whether the given chart type is a {@link AreamapChartType}.
 *
 * @param chartType - The chart type to check.
 * @returns `true` for `areamap`, otherwise `false`.
 */
export const isAreamap = (chartType: ChartType): chartType is AreamapChartType => {
  return AREAMAP_CHART_TYPES.find((value) => value === chartType) !== undefined;
};

/**
 * Checks whether the given chart type is a {@link RangeChartType}.
 *
 * @param chartType - The chart type to check.
 * @returns `true` for `arearange`, otherwise `false`.
 */
export const isRange = (chartType: ChartType): chartType is RangeChartType => {
  return RANGE_CHART_TYPES.find((value) => value === chartType) !== undefined;
};

/**
 * Checks whether the given chart type is a {@link CalendarHeatmapChartType}.
 *
 * @param chartType - The chart type to check.
 * @returns `true` for `calendar-heatmap`, otherwise `false`.
 */
export const isCalendarHeatmap = (chartType: ChartType): chartType is CalendarHeatmapChartType => {
  return CALENDAR_HEATMAP_CHART_TYPES.find((value) => value === chartType) !== undefined;
};

/**
 * Checks whether the given chart type is a {@link SankeyChartType}.
 *
 * @param chartType - The chart type to check.
 * @returns `true` for `sankey`, otherwise `false`.
 */
export const isSankey = (chartType: ChartType): chartType is SankeyChartType => {
  return SANKEY_CHART_TYPES.find((value) => value === chartType) !== undefined;
};

/**
 * Every chart type string the SDK knows, by family.
 */
export const ALL_CHART_TYPES = [
  ...CARTESIAN_CHART_TYPES,
  ...CATEGORICAL_CHART_TYPES,
  ...SCATTER_CHART_TYPES,
  ...TABLE_TYPES,
  ...INDICATOR_CHART_TYPES,
  ...BOXPLOT_CHART_TYPES,
  ...AREAMAP_CHART_TYPES,
  ...IMAGE_CHART_TYPES,
  ...SCATTERMAP_CHART_TYPES,
  ...CALENDAR_HEATMAP_CHART_TYPES,
  ...KPI_CHART_TYPES,
  ...RANGE_CHART_TYPES,
  ...SANKEY_CHART_TYPES,
] as const;

/**
 * Any chart type string the SDK knows, including `image`, which {@link ChartType} does not list.
 */
export type DynamicChartType = (typeof ALL_CHART_TYPES)[number];
