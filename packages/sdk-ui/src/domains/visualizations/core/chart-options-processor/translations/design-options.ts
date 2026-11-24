import type { CalendarDayOfWeek } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/calendar-heatmap-chart/utils';

import type {
  CalendarHeatmapSubtype,
  CalendarHeatmapViewType,
  Convolution,
  FunnelSeriesLabels,
  KpiIconCondition,
  KpiTextTransform,
  KpiTitleAlign,
  LegendOptions,
  LineOptions,
  PieSeriesLabels,
  SankeyStyleOptions,
  ScattermapMarkers,
  SeriesLabels,
  SunburstStyleOptions,
  TableStyleOptions,
  TotalLabels,
  TreemapStyleOptions,
} from '../../../../../types';
import type { DataColorOptions } from '../../chart-data/data-coloring';
import type { Axis } from './axis-section';
import type { FunnelDirection, FunnelSize, FunnelType } from './funnel-plot-options';
import type { Marker } from './marker-section';
import type { PieType } from './pie-plot-options';
import type { ScatterMarkerSize } from './scatter-plot-options';
import type { LineType, StackType } from './translations-to-highcharts';
import type { DesignPerSeries, TextStyle } from './types';

type DataLimits = {
  seriesCapacity: number;
  categoriesCapacity: number;
};

export type BaseDesignOptionsType = {
  legend?: LegendOptions;
  seriesLabels?: SeriesLabels;
  lineType: LineType;
  /**
   * @deprecated
   * Use line.width instead.
   */
  lineWidth: number;
  marker: Marker;
  xAxis: Axis;
  yAxis: Axis;
  x2Axis?: Axis;
  y2Axis?: Axis;
  autoZoom: {
    enabled: boolean;
    scrollerLocation?: {
      min: number;
      max: number;
    };
    onScrollerChange?: (min: number, max: number) => void;
  };
  dataLimits: DataLimits;
};

export type CartesianChartDesignOptions = BaseDesignOptionsType & DesignPerSeries;
export type StackableChartDesignOptions = CartesianChartDesignOptions & {
  line?: LineOptions;
  stackType: StackType;
  totalLabels?: TotalLabels;
  itemPadding?: number;
  groupPadding?: number;
  borderRadius?: number | string;
};

export type LineChartDesignOptions = CartesianChartDesignOptions & {
  /** Step type for step line charts: left, center, or right. */
  step?: 'left' | 'center' | 'right';
  line?: LineOptions;
};

export type AreaChartDesignOptions = StackableChartDesignOptions;

export type BarChartDesignOptions = StackableChartDesignOptions;

export type ColumnChartDesignOptions = StackableChartDesignOptions;

// todo: remove BaseDesignOptionsType after refactor of `ChartDesignOptions` usage
export type CalendarHeatmapChartDesignOptions = BaseDesignOptionsType & {
  width?: number;
  height?: number;
  subtype: CalendarHeatmapSubtype;
  viewType: CalendarHeatmapViewType;
  cellSize?: number;
  startOfWeek: CalendarDayOfWeek;
  cellLabels: {
    enabled: boolean;
    style?: TextStyle;
  };
  dayLabels: {
    enabled: boolean;
    style?: TextStyle;
  };
  monthLabels: {
    enabled: boolean;
    style?: TextStyle;
  };
  weekends: {
    enabled: boolean;
    days: CalendarDayOfWeek[];
    cellColor?: string;
    hideValues: boolean;
  };
  pagination: {
    enabled: boolean;
    style?: TextStyle;
    startMonth?: Date;
  };
};

/**
 * Fully resolved typography for one KPI card text element -- the translated form of the public
 * `KpiTextStyle` with every default filled in (see `resolveKpiTextStyle`). `fontFamily` stays
 * optional: `undefined` means "inherit the card's theme font".
 */
export type KpiTextStyleInternal = {
  fontFamily?: string;
  fontWeight: string;
  fontStyle: string;
  textTransform: KpiTextTransform;
};

/**
 * Resolved, internal-use design options for a KPI chart -- the translated form of
 * {@link KpiStyleOptions} (see `translateKpiStyleOptionsToDesignOptions`), consumed directly by
 * `KpiChartRenderer`.
 */
export type KpiChartDesignOptions = BaseDesignOptionsType & {
  width?: number;
  height?: number;
  /** Card layout mode; `'comparison-first'` renders the comparison at headline scale. */
  layout: 'standard' | 'comparison-first';
  value: {
    /** `'auto'` for auto-fit sizing, or a fixed font size in px. */
    textSize: 'auto' | number;
    noDataText?: string;
    conditionalIcons?: KpiIconCondition[];
    /** Resolved typography of the headline value. */
    textStyle: KpiTextStyleInternal;
  };
  title: {
    /** Whether the whole title section (title text and category caption) is shown. */
    enabled: boolean;
    /** Title text override; the value measure's title when omitted. */
    text?: string;
    /** Whether the title text is shown within the title section. */
    showValueTitle: boolean;
    /** Whether the current category bucket caption is shown within the title section. */
    showCategoryTitle: boolean;
    /** Horizontal alignment of the title section's content. */
    align: KpiTitleAlign;
    /** Resolved typography of the title text. */
    textStyle: KpiTextStyleInternal;
  };
  card: {
    backgroundColor?: string;
    textAlign: 'left' | 'center' | 'right';
    showBorder: boolean;
    cornerRadius: number;
  };
  sparkline: {
    enabled: boolean;
    chartType: 'line' | 'spline' | 'area' | 'column';
  };
  comparison: {
    display: 'percent' | 'value' | 'both';
    label?: string;
    /** Consumer template overriding the localized `kpi.target.ofGoal` string. */
    ofGoalText?: string;
    /** Consumer template overriding the localized `kpi.target.toGo` string. */
    toGoText?: string;
    color?: DataColorOptions;
    showIcon: boolean;
    conditionalIcons?: KpiIconCondition[];
    /** Resolved typography of the primary readout line. */
    textStyle: KpiTextStyleInternal;
  };
};

export type PolarType = 'line' | 'area' | 'column';
export type PolarChartDesignOptions = CartesianChartDesignOptions & {
  polarType: PolarType;
  totalLabels?: TotalLabels;
};

export function isPolarChartDesignOptions(
  options: CartesianChartDesignOptions,
): options is PolarChartDesignOptions {
  return 'polarType' in options;
}

export type PieChartDesignOptions = BaseDesignOptionsType & {
  pieType?: PieType;
  convolution?: Convolution;
  seriesLabels?: PieSeriesLabels;
  semiCircle?: boolean;
};

export type FunnelChartDesignOptions = Omit<BaseDesignOptionsType, 'seriesLabels'> & {
  funnelSize?: FunnelSize;
  funnelType?: FunnelType;
  funnelDirection?: FunnelDirection;
  seriesLabels?: FunnelSeriesLabels;
};

export type TreemapChartDesignOptions = BaseDesignOptionsType & TreemapStyleOptions;

export type SunburstChartDesignOptions = BaseDesignOptionsType & SunburstStyleOptions;

export type SankeyChartDesignOptions = BaseDesignOptionsType & {
  /** Resolved flow direction from {@link SankeyStyleOptions.orientation} (defaults to horizontal). */
  orientation?: 'horizontal' | 'vertical';
  curveFactor?: SankeyStyleOptions['curveFactor'];
  linkOpacity?: SankeyStyleOptions['linkOpacity'];
  nodeWidth?: SankeyStyleOptions['nodeWidth'];
  nodePadding?: SankeyStyleOptions['nodePadding'];
  minLinkWidth?: SankeyStyleOptions['minLinkWidth'];
  nodeAlignment?: SankeyStyleOptions['nodeAlignment'];
};

export type ScatterChartDesignOptions = BaseDesignOptionsType & {
  markerSize?: ScatterMarkerSize;
};

/**
 * Configuration for Table color options.
 *
 * @public
 */
export type TableColorOptions = {
  /**
   * Boolean flag whether to fill with color.
   */
  enabled: boolean;
  /**
   * Color used for background fill.
   */
  backgroundColor?: string;
  /**
   * Color used for text.
   */
  textColor?: string;
};

/**
 * Configuration for Table design options.
 *
 */
export type TableDesignOptions = {
  /**
   * Vertical padding around whole table
   * Default value is 8.
   *
   */
  paddingVertical?: number;
  /**
   * Horizontal padding around whole table
   * Default value is 8.
   *
   */
  paddingHorizontal?: number;
  /**
   * Header options.
   */
  header?: {
    /**
     * Color of header.
     */
    color?: TableColorOptions;
    /**
     * Whether long column titles wrap onto several lines, growing the header row to fit.
     */
    wordWrap?: boolean;
  };
  /**
   * Columns options.
   */
  columns?: {
    /**
     * Alternating color for columns.
     */
    alternatingColor?: TableColorOptions;
    /**
     * Modes of columns width
     * 'auto' - all columns will have the same width and fit the table width (no horizontal scroll)
     * 'content' - columns width will be based on content (default option).
     *
     * In `'auto'` mode the even column width takes precedence over any per-column `width` set in
     * `dataOptions`, and interactive resizing is disabled regardless of `resizable` configuration.
     */
    width?: 'auto' | 'content';
    /**
     * Enables interactive resizing of column widths by dragging the column border.
     * Default value is `true`. Set to `false` to disable.
     *
     * Ignored when `width` is `'auto'`, where resizing is always disabled.
     */
    resizable?: boolean;
    /**
     * Minimum column width in pixels when resizing.
     * Default value is 120.
     */
    minWidth?: number;
    /**
     * Maximum column width in pixels when resizing.
     * Default value is 350.
     */
    maxWidth?: number;
    /**
     * Current column pixel widths, in display order. Set by the dashboarding
     * layer to make column widths controlled/persisted; not intended for
     * direct use.
     */
    widths?: number[];
    /**
     * Fired with the full set of column widths (pixels, in display order)
     * whenever a column resize completes.
     */
    onColumnsResize?: (widths: number[]) => void;
  };
  /**
   * Rows options.
   */
  rows?: {
    /**
     * Alternating color for rows.
     */
    alternatingColor?: TableColorOptions;
    /**
     * Whether long cell values wrap onto several lines, growing each row to fit.
     */
    wordWrap?: boolean;
  };
  /**
   * Borders options. Every border is shown by default.
   */
  borders?: TableBordersOptions;
};

/**
 * Table borders visibility, the same shape as the public `TableStyleOptions.borders`.
 */
export type TableBordersOptions = NonNullable<TableStyleOptions['borders']>;

export type IndicatorStyleType = 'numeric' | 'gauge';
export type NumericIndicatorSubType = 'numericSimple' | 'numericBar';
export type IndicatorSkin = 'vertical' | 'horizontal' | 1 | 2;

/**
 * Configuration options that define components of an indicator chart.
 *
 * @public
 */
export type IndicatorComponents = {
  /** The main title of the indicator chart. */
  title?: {
    /** Whether the title should be shown. */
    shouldBeShown: boolean;
    /** The text of the title. */
    text?: string;
  };
  /** The secondary title of the indicator chart to be shown when `secondary` is specified in {@link IndicatorChartDataOptions}. */
  secondaryTitle?: {
    /** The text of the secondary title. */
    text?: string;
  };
  /** The ticks displayed on the indicator chart. */
  ticks?: {
    /** Whether the ticks should be shown. */
    shouldBeShown: boolean;
  };
  /** The value labels of the indicator chart. */
  labels?: {
    /** Whether the labels should be shown. */
    shouldBeShown: boolean;
  };
};

/**
 * Design options for an indicator chart.
 */
export type IndicatorChartDesignOptions<
  IndicatorType extends IndicatorStyleType = IndicatorStyleType,
> = BaseDesignOptionsType & {
  indicatorComponents: IndicatorComponents;
  forceTickerView: boolean;
} & (IndicatorType extends 'gauge' ? GaugeSpecificDesignOptions : NumericSpecificDesignOptions);

export type GaugeSpecificDesignOptions = {
  indicatorType: 'gauge';
  skin: 1 | 2;
  tickerBarHeight?: number;
};

export type NumericSpecificDesignOptions<
  NumericSubtype extends NumericIndicatorSubType = NumericIndicatorSubType,
> = {
  indicatorType: 'numeric';
  numericSubtype: NumericSubtype;
  skin: NumericSubtype extends 'numericSimple' ? 'vertical' | 'horizontal' : never;
};

export type BoxplotType = 'full' | 'hollow';
export type BoxplotChartDesignOptions = BaseDesignOptionsType & {
  boxplotType: BoxplotType;
};

// todo: remove `BaseDesignOptionsType` after refactor of `ChartDesignOptions` usage
export type ScattermapChartDesignOptions = BaseDesignOptionsType & {
  markers: Required<ScattermapMarkers>;
};

export type AreaRangeChartDesignOptions = BaseDesignOptionsType & {
  /** Configuration that defines line style. */
  line?: LineOptions;
};
