import type {
  CalculatedColumn,
  CalculatedMeasureColumn,
  Column,
  ForecastFormulaOptions,
  MeasureColumn,
  PivotGrandTotals,
  TotalsCalculation,
  TrendFormulaOptions,
} from '@sisense/sdk-data';

import type {
  GenericDataOptions,
  LineWidth,
  Markers,
  MultiColumnValueToColorMap,
  NumberFormatConfig,
  PivotRowsSort,
  SeriesChartType,
  SortDirection,
  ValueToColorMap,
} from '../../../../types';
import type {
  ConditionalDataColorOptions,
  DataColorOptions,
  UniformDataColorOptions,
} from '../chart-data/data-coloring';
import type {
  CartesianChartType,
  CategoricalChartType,
  IndicatorChartType,
  KpiChartType,
  SankeyChartType,
  ScatterChartType,
} from '../chart-options-processor/translations/types';

/**
 * Styles for a category/column when visualized in a chart.
 */
export interface CategoryStyle {
  /** {@inheritDoc NumberFormatConfig} */
  numberFormatConfig?: NumberFormatConfig;
  /**
   * Date format for display using [date-fns `format` token syntax](https://date-fns.org/v2.29.3/docs/format)
   * (for example `yyyy`, `MM`, `dd`, `HH:mm:ss`, or `yy-MM`). This is **not** the ECMAScript Date Time String Format.
   *
   * Note that `YYYY` and `DD` are discouraged since they are often confused with `yyyy` and `dd` and can produce
   * unexpected results.
   */
  dateFormat?: string;
  /** Boolean flag to toggle continuous timeline on this date column. */
  continuous?: boolean;
  /**
   * Date granularity that works with continuous timeline.
   *
   * Values from {@link @sisense/sdk-data!DateLevels | `DateLevels`}.
   *
   */
  granularity?: string;
  /**
   * Toggle flag for this category/column in the chart.
   *
   * @internal
   */
  enabled?: boolean;
  /**
   * Sorting of this category's values: a {@link SortDirection} in charts, or a {@link PivotRowsSort}
   * for the rows of a pivot table.
   *
   * In charts, when it is not set, the sort of the category attribute applies, as set with
   * `attribute.sort()`. A category with neither is sorted ascending on the client, after the query
   * runs. To keep the order of the query result, or of the data `onDataReady` returns, set
   * `'sortNone'`, for example to order day names by a day-number column. `'sortNone'` turns off
   * only the sorting by this category's values: a value with a `sortType`, and the outer category
   * of a chart with two categories, still order the categories first.
   *
   * A continuous date axis (`continuous: true`) always runs in ascending time order, whatever the
   * sort.
   *
   * It applies only in the wrapped form `{ column, sortType }`. A `sortType` set directly on a
   * column is ignored.
   */
  sortType?: SortDirection | PivotRowsSort;
  isColored?: boolean;
  /**
   * Boolean flag whether to render category/column value as HTML in the Table component.
   */
  isHtml?: boolean;
  /**
   * Boolean flag whether to include subtotals for this dimension in the pivot table.
   */
  includeSubTotals?: boolean;
  /**
   * Geographic location level for Scattermap chart.
   */
  geoLevel?: ScattermapLocationLevel;
  /**
   * Column width. Used in Pivot table.
   *
   * @internal
   */
  width?: number;
  /** {@inheritDoc DataColorOptions} */
  color?: DataColorOptions;
  /**
   * Name of the column.
   */
  name?: string;
}

/**
 * Wrapped {@link @sisense/sdk-data!Column | Column} with styles controlling how the column is visualized in a chart.
 *
 * @example
 * An example of using `StyledColumn` to change the date format of the months displayed on the x-axis.
 *
 *
 * ```tsx
 * <Chart
 *   dataSet={DM.DataSource}
 *   chartType={'line'}
 *   dataOptions={{
 *     category: [
 *       {
 *         column: DM.Commerce.Date.Months,
 *         dateFormat: 'yy-MM',
 *       },
 *     ],
 *     value: [
 *       measureFactory.sum(DM.Commerce.Revenue),
 *       {
 *         column: measureFactory.sum(DM.Commerce.Quantity),
 *         showOnRightAxis: true,
 *         chartType: 'column',
 *       },
 *     ],
 *     breakBy: [],
 *   }}
 * />
 * ```
 *
 * <img src="media://chart-mixed-series-example-1.png" width="800px" />
 *
 * Also, see {@link StyledMeasureColumn}.
 *
 * @public
 */
export interface StyledColumn extends CategoryStyle {
  /** Wrapped Column or CalculatedColumn (calculated dimension). */
  column: Column | CalculatedColumn;
}

/**
 * Styles for a value/measure when it is visualized in a chart.
 */
export type ValueStyle = {
  /** {@inheritDoc SortDirection} */
  sortType?: SortDirection;
  /**
   * Boolean flag whether to show this value/measure
   * on the right axis (`true`) or on the left axis (`false`).
   */
  showOnRightAxis?: boolean;
  /** {@inheritDoc NumberFormatConfig} */
  numberFormatConfig?: NumberFormatConfig;
  /**
   * Date format for a measure that produces a date, namely a `min` or `max` aggregation over a date
   * column. Uses [date-fns `format` token syntax](https://date-fns.org/v2.29.3/docs/format), the
   * same as {@link StyledColumn.dateFormat}. When it is not set, such a measure is displayed with
   * the same format as a date column of the same granularity. It has no effect on a numeric
   * measure.
   *
   * Applied by the `Table`, `IndicatorChart` and `PivotTable` components. Other charts do not use
   * it.
   */
  dateFormat?: string;
  /** {@inheritDoc SeriesChartType} */
  chartType?: SeriesChartType;
  /** {@inheritDoc DataColorOptions} */
  color?: DataColorOptions;
  /**
   * Toggle flag for this value/measure in the chart.
   *
   * @internal
   */
  enabled?: boolean;
  /**
   * Boolean flag whether null values are treated as zeros in the chart.
   *
   * On the `value` of a KPI chart, it applies to the sparkline only: a null value is drawn as zero
   * and, for a date `category`, so is every date bucket between the first and the last one that
   * the query returned no row for. The headline value and its comparison are unaffected.
   */
  treatNullDataAsZeros?: boolean;
  /** Boolean flag whether to connect a graph line across null points or render a gap. */
  connectNulls?: boolean;
  /**
   * Calculation for the totals of this measure in the pivot table.
   */
  totalsCalculation?: TotalsCalculation;
  /**
   * Boolean flag whether to display data bars for this measure in the pivot table.
   */
  dataBars?: boolean;
  /**
   * Color options for data bars for this measure in the pivot table.
   */
  dataBarsColor?: string | UniformDataColorOptions | ConditionalDataColorOptions;
  /**
   * Options to add forecast to this measure.
   *
   * @internal
   */
  forecast?: ForecastFormulaOptions;
  /**
   * Options to add trend to this measure.
   *
   * @internal
   */
  trend?: TrendFormulaOptions;
  /**
   * Column width. Used in Pivot table.
   *
   * @internal
   */
  width?: number;
  /**
   * Name of the measure.
   */
  name?: string;
};

/**
 * Specific style options to be applied to specific series in Chart.
 */
export type SeriesStyle = {
  /**
   * Specific style options to be applied to specific series in Chart.
   * Supported only for cartesian and polar charts.
   */
  seriesStyleOptions?: SeriesStyleOptions;
};

/**
 * Specific style options to be applied to specific series in Chart.
 * Supported only for cartesian and polar charts.
 *
 * @public
 */
export type SeriesStyleOptions = {
  /**
   * Configuration that defines the line width of the series.
   */
  lineWidth?: LineWidth;
  /**
   * Options that define the series markers – symbols or data points that highlight specific values.
   */
  markers?: Markers;
};

/**
 * Wrapped {@link @sisense/sdk-data!MeasureColumn | Measure Column} with styles
 * controlling how the measure is visualized in a chart.
 *
 * @example
 * Example of using `StyledMeasureColumn` to mix a column series of `Total Revenue` to a line chart.
 *
 * Note that the chart doesn't display a second Y-axis on the right but that can be customized by
 * style options.
 *
 * ```tsx
 * <Chart
 *   dataSet={DM.DataSource}
 *   chartType={'line'}
 *   dataOptions={{
 *     category: [
 *       {
 *         column: DM.Commerce.Date.Months,
 *         dateFormat: 'yy-MM',
 *       },
 *     ],
 *     value: [
 *       measureFactory.sum(DM.Commerce.Revenue),
 *       {
 *         column: measureFactory.sum(DM.Commerce.Quantity),
 *         showOnRightAxis: true,
 *         chartType: 'column',
 *       },
 *     ],
 *     breakBy: [],
 *   }}
 * />
 * ```
 *
 * <img src="media://chart-mixed-series-example-1.png" width="800px" />
 *
 * See also {@link StyledColumn}.
 *
 * @public
 */
export interface StyledMeasureColumn extends ValueStyle, SeriesStyle {
  /** Wrapped MeasureColumn or CalculatedMeasureColumn. */
  column: MeasureColumn | CalculatedMeasureColumn;
}

/** Any column type accepted in data options. */
export type AnyColumn =
  | Column
  | CalculatedColumn
  | StyledColumn
  | MeasureColumn
  | StyledMeasureColumn
  | CalculatedMeasureColumn;

/**
 * Configuration for how to query aggregate data and assign data
 * to axes of a {@link CartesianChartType | Cartesian chart}.
 *
 * These charts can include multiple values on both the X and Y-axis,
 * as well as a break-down by categories displayed on the Y-axis.
 *
 * @public
 */
export interface CartesianChartDataOptions {
  /**
   * Columns (or attributes) whose values are placed on the X-axis.
   *
   * Typically, the X-axis represents descriptive data.
   */
  category: (Column | CalculatedColumn | StyledColumn)[];
  /**
   * Measure columns (or measures) whose values are scaled to the Y-axis of the chart.
   *
   * Each measure is represented as a series in the chart.
   *
   */
  value: (MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn)[];
  /**
   * Columns (or attributes) by which to break (group) the data represented in the chart.
   *
   * Each group is represented by a different visual encoding - for example, color of bars in a bar chart,
   * and is automatically added to the chart's legend.
   */
  breakBy: (Column | CalculatedColumn | StyledColumn)[];
  /**
   * Optional mapping of each of the series to colors.
   */
  seriesToColorMap?: ValueToColorMap;
}

/**
 * Configuration for how to query aggregate data and assign data
 * to a {@link CategoricalChartType | Categorical chart}.
 *
 * @public
 */
export interface CategoricalChartDataOptions {
  /**
   * Measure columns (or measures) whose values are scaled to visual elements of the chart.
   * For example, the size of the pie slices of a pie chart.
   *
   * Values are typically used to represent numeric data.
   */
  value: (MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn)[];
  /**
   * Columns (or attributes) whose values represent categories in the chart.
   *
   * For funnel charts, only the first 50 categories will be used.
   */
  category: (Column | CalculatedColumn | StyledColumn)[];
  /**
   * Optional mapping of each of the series to colors.
   * ({@link MultiColumnValueToColorMap} used only for the Sunburst Chart component).
   */
  seriesToColorMap?: ValueToColorMap | MultiColumnValueToColorMap;
}

/**
 * Configuration for how to query aggregate data and assign data
 * to a {@link IndicatorChartType | Indicator chart}.
 *
 * @public
 */
export interface IndicatorChartDataOptions {
  /** Measure columns (or measures) whose values are used for main value of indicator. */
  value?: (MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn)[];
  /** Measure columns (or measures) whose values are used for secondary value of indicator. */
  secondary?: (MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn)[];
  /** Measure columns (or measures) whose values are used for min value of indicator. */
  min?: (MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn)[];
  /** Measure columns (or measures) whose values are used for max value of indicator. */
  max?: (MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn)[];
}

/**
 * Configuration for how to query aggregate data and assign data
 * to axes of a {@link ScatterChartType | Scatter chart}.
 *
 * These charts can include data points scattered on X-Y plane further broken down by categories
 * and encoded by bubble sizes.
 *
 * @public
 */
export interface ScatterChartDataOptions {
  /**
   * A column or measure column whose values are placed on the X-axis.
   *
   * Typically, the X-axis of a Scatter Chart is used to represent numeric data.
   * Alternatively, Descriptive data is also supported. At most one column is allowed.
   */
  x?:
    | Column
    | CalculatedColumn
    | StyledColumn
    | MeasureColumn
    | CalculatedMeasureColumn
    | StyledMeasureColumn;
  /**
   * A column or measure column whose values are placed on the Y-axis.
   *
   * Typically, the Y-axis of a Scatter Chart is used to represent numeric data.
   * Alternatively, Descriptive data is also supported. At most one column is allowed.
   */
  y?:
    | Column
    | CalculatedColumn
    | StyledColumn
    | MeasureColumn
    | CalculatedMeasureColumn
    | StyledMeasureColumn;
  /**
   * A column to be scattered across the chart as circles;
   * one point (circle) appears on the chart for each member of this column.
   * These columns must be descriptive data (not numeric data).
   *
   * You can only add a break-by point if either the X-axis or the Y-axis was defined to represent numeric data.
   */
  breakByPoint?: Column | CalculatedColumn | StyledColumn;

  /**
   * Select a column by which to break (group) the columns in the chart.
   * This must be a descriptive column. If you select descriptive data,
   * then the points in the chart are grouped into the members of the column.
   * Each member is represented by a different color.
   *
   * Alternatively, select a column by which to color the columns in the chart.
   * This must be a numeric column. If you select numeric data,
   * then the point color is a gradient where the highest value is
   * the darkest color and the lowest value is the lightest color.
   *
   */
  breakByColor?:
    | Column
    | CalculatedColumn
    | StyledColumn
    | MeasureColumn
    | CalculatedMeasureColumn
    | StyledMeasureColumn;

  /**
   * Column that determines the size of the circle. It must be numeric data.
   *
   */
  size?: MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn;

  /**
   * Optional mapping of each of the series created by {@link ScatterChartDataOptions.breakByColor | breakByColor} to colors.
   */
  seriesToColorMap?: ValueToColorMap;
}

/**
 * Configuration for how to query aggregate data and assign data
 * to geographic features of an Areamap chart.
 *
 * @public
 */
export interface AreamapChartDataOptions {
  /** Column or attribute representing the countries (or states) on the map. */
  geo: [Column | CalculatedColumn | StyledColumn];
  /** Measure column (or measure) encoded by the color of the countries (or states) on the map. */
  color?: [MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn];
}

/**
 * Configuration for how to query aggregate data and assign data
 * to a calendar-heatmap chart.
 *
 * @public
 */
export interface CalendarHeatmapChartDataOptions {
  /** Date column representing dates on the calendar heatmap. */
  date: Column | CalculatedColumn | StyledColumn;
  /** Measure column (or measure) assigned to the calendar cells. */
  value: MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn;
}

/**
 * Configuration for how to query data and assign data to Table.
 *
 * @public
 */
export interface TableDataOptions {
  /**
   * Columns (or attributes) whose values represent data columns in table.
   */
  columns: (
    | Column
    | CalculatedColumn
    | StyledColumn
    | MeasureColumn
    | CalculatedMeasureColumn
    | StyledMeasureColumn
  )[];
}

/**
 * Configuration for how to query data and assign data to tabular charts.
 *
 * @public
 */
export type TabularChartDataOptions = TableDataOptions;

/**
 * Configuration for how to query data and assign data to PivotTable.
 *
 * @public
 */
export interface PivotTableDataOptions {
  /**
   * Dimensions for the rows of the pivot table.
   *
   * @category Data Options
   */
  rows?: (Column | CalculatedColumn | StyledColumn)[];

  /**
   * Dimensions for the columns of the pivot table.
   *
   * @category Data Options
   */
  columns?: (Column | CalculatedColumn | StyledColumn)[];

  /**
   * Measures for the values of the pivot table.
   *
   * @category Data Options
   */
  values?: (MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn)[];

  /**
   * Options for grand totals.
   *
   * @category Data Options
   */
  grandTotals?: PivotGrandTotals;
}

/**
 * Geographic location level for Scattermap chart.
 * This type can have one of the following values:
 * - 'auto': Automatically determines the appropriate location level.
 * - 'country': Represents the country level in the geographical hierarchy.
 * - 'state': Represents the state or province level in the geographical hierarchy.
 * - 'city': Represents the city level in the geographical hierarchy.
 *
 * @public
 */
export type ScattermapLocationLevel = 'auto' | 'country' | 'state' | 'city';

/**
 * Configuration for how to query aggregate data and assign data
 * to axes of a Scattermap chart.
 *
 * @public
 */
export interface ScattermapChartDataOptions {
  /**
   * Columns (or attributes) whose values represent locations on the map.
   * Support field(s) that contain geographic data (Country, City, State/Province, etc)
   * To visualize latitude and longitude data, you have to add one field containing latitude data, and another field containing longitude data, in this order.
   */
  geo: (Column | CalculatedColumn | StyledColumn)[];
  /**
   * Measure column (or measure) representing the size of the points on the map.
   */
  size?: MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn;
  /**
   * Measure column (or measure) representing the color of the points on the map.
   */
  colorBy?: MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn;
  /**
   * Column or measure column representing the additional details for the points on the map.
   */
  details?:
    | Column
    | CalculatedColumn
    | StyledColumn
    | MeasureColumn
    | CalculatedMeasureColumn
    | StyledMeasureColumn;
}

/**
 * Represents the type of box whisker data algorithm, which can be either `iqr`, `extremums`, or `standardDeviation`.
 *
 * @public
 */
export type BoxWhiskerType = 'iqr' | 'extremums' | 'standardDeviation';

/**
 * Configuration for how to query aggregate data and assign data
 * to axes of a Boxplot chart.
 *
 * The Boxplot chart can receive a singular numeric column, which is utilized internally to calculate multiple metrics
 * such as `whisker max`, `whisker min`, `box max`, `box median`, and `box min`.
 *
 * @public
 */
export type BoxplotChartDataOptions = {
  /**
   * Columns (or attributes) whose values represent categories in the chart.
   */
  category: [(Column | CalculatedColumn | StyledColumn)?];
  /**
   * Columns (or attributes) whose values represent the target numeric value column for computing boxplot metrics according to the selected `boxType`.
   */
  value: [Column | StyledColumn];
  /**
   * The type of box whisker data algorithm to be used.
   */
  boxType: BoxWhiskerType;
  /**
   * Toggle flag whether outliers should be enabled in the boxplot chart.
   */
  outliersEnabled?: boolean;
};

/**
 * Configuration for how to query aggregate data and assign data
 * to axes of a Boxplot chart.
 *
 * The Boxplot chart can receive multiple numeric columns, which represent all the metrics
 * such as `whisker max`, `whisker min`, `box max`, `box median`, and `box min`.
 *
 * @public
 */
export type BoxplotChartCustomDataOptions = {
  /**
   * Columns (or attributes) whose values represent categories in the chart.
   */
  category: [(Column | CalculatedColumn | StyledColumn)?];
  /**
   * Measure columns (or measures) representing the target numeric values used for computing boxplot metrics.
   */
  value: (Column | StyledColumn | MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn)[];
  /**
   * Optional measure columns (or measures) representing the boxplot outliers value.
   */
  outliers?: [Column | StyledColumn];
  /**
   * The title for the numeric value column in the chart.
   */
  valueTitle: string;
};

/** @public */
export interface AreaRangeMeasureColumn extends ValueStyle, SeriesStyle {
  title: string;
  chartType?: 'arearange';
  lowerBound: MeasureColumn | CalculatedMeasureColumn;
  upperBound: MeasureColumn | CalculatedMeasureColumn;
}

/**
 * Configuration for how to query aggregate data and assign data
 * to axes of a Range chart.
 *
 * @public
 */
export interface RangeChartDataOptions {
  /**
   * Columns (or attributes) whose values are placed on the X-axis.
   *
   * Typically, the X-axis represents descriptive data.
   */
  category: (Column | CalculatedColumn | StyledColumn)[];
  /**
   * An array of measure columns used to represent the target numeric values for computing the metrics
   * in an area range chart.
   *
   * Each measure column defines the range of values by specifying a lower and an upper bound,
   * providing the necessary data to visualize the area range on the chart.
   */
  value: (CalculatedMeasureColumn | StyledMeasureColumn | AreaRangeMeasureColumn)[];
  /**
   * Columns (or attributes) by which to break (group) the data represented in the chart.
   *
   * Each group is represented by a different visual encoding - for example, color of bars in a bar chart,
   * and is automatically added to the chart's legend.
   */
  breakBy: (Column | CalculatedColumn | StyledColumn)[];
  /**
   * Optional mapping of each of the series to colors.
   */
  seriesToColorMap?: ValueToColorMap;
}

/**
 * Configuration for querying aggregate data and assigning data to chart encodings.
 *
 * There are separate configurations for {@link CartesianChartDataOptions | Cartesian},
 * {@link CategoricalChartDataOptions | Categorical},
 * {@link ScatterChartDataOptions | Scatter},
 * {@link IndicatorChartDataOptions | Indicator},
 * {@link TableDataOptions | Table},
 * {@link BoxplotChartDataOptions | Boxplot},
 * {@link AreamapChartDataOptions | Areamap}, and
 * {@link ScattermapChartDataOptions | Scattermap} charts.
 *
 * @public
 */
export type ChartDataOptions = RegularChartDataOptions | TabularChartDataOptions;

/**
 * Union of data options for all supported CSDK visualization (chart) types.
 *
 * @public
 */
export type CommonDataOptions = ChartDataOptions | PivotTableDataOptions | GenericDataOptions;

/**
 * Configuration for how to query aggregate data and assigning data to chart encodings of regular charts.
 *
 * @public
 */
export type RegularChartDataOptions =
  | CartesianChartDataOptions
  | CategoricalChartDataOptions
  | ScatterChartDataOptions
  | IndicatorChartDataOptions
  | BoxplotChartDataOptions
  | BoxplotChartCustomDataOptions
  | AreamapChartDataOptions
  | ScattermapChartDataOptions
  | RangeChartDataOptions
  | CalendarHeatmapChartDataOptions
  | SankeyChartDataOptions
  | KpiChartDataOptions;

/** Normalized data options of Cartesian charts. */
export interface CartesianChartDataOptionsInternal {
  x: StyledColumn[];
  y: StyledMeasureColumn[];
  breakBy: StyledColumn[];
  seriesToColorMap?: ValueToColorMap;
}

/** Normalized data options of categorical charts. */
export interface CategoricalChartDataOptionsInternal {
  y: StyledMeasureColumn[];
  breakBy: StyledColumn[];
  seriesToColorMap?: ValueToColorMap | MultiColumnValueToColorMap;
}

/** Normalized data options of scatter charts. */
export interface ScatterChartDataOptionsInternal {
  x?: StyledColumn | StyledMeasureColumn;
  y?: StyledColumn | StyledMeasureColumn;
  breakByPoint?: StyledColumn;
  breakByColor?: StyledColumn | StyledMeasureColumn;
  size?: StyledMeasureColumn;
  seriesToColorMap?: ValueToColorMap;
}

/** Normalized data options of scattermap charts. */
export interface ScattermapChartDataOptionsInternal {
  locations: StyledColumn[];
  size?: StyledMeasureColumn;
  colorBy?: StyledMeasureColumn;
  details?: StyledColumn | StyledMeasureColumn;
  locationLevel: ScattermapLocationLevel;
}

/** Normalized data options of range charts. */
export type RangeChartDataOptionsInternal = {
  x: StyledColumn[];
  y: StyledMeasureColumn[];
  breakBy: StyledColumn[];
  seriesToColorMap?: ValueToColorMap | MultiColumnValueToColorMap;
  rangeValues: StyledMeasureColumn[][];
  seriesValues: StyledMeasureColumn[];
};

/**
 * A table column addressed directly by a named column in the query result, with no dimensional
 * Attribute or Measure of its own — for a result column the query itself doesn't request, but
 * that the backend derives from and returns alongside one that was (such as the confidence bounds
 * returned alongside a `forecast` measure).
 *
 * @example
 * ```ts
 * const upperBound: DerivedResultColumn = {
 *   name: '$measure1_$forecast_Revenue_upper',
 *   title: 'Revenue Forecast Upper Bound',
 * };
 * ```
 */
export type DerivedResultColumn = {
  name: string;
  title?: string;
  numberFormatConfig?: NumberFormatConfig;
  isHtml?: boolean;
  width?: number;
};

/** Normalized data options of table charts. */
export type TableDataOptionsInternal = {
  columns: (StyledColumn | StyledMeasureColumn | DerivedResultColumn)[];
};

/** Normalized data options of pivot tables. */
export interface PivotTableDataOptionsInternal {
  /**
   * Dimensions for the rows of the pivot table.
   *
   * @category Data Options
   */
  rows?: StyledColumn[];

  /**
   * Dimensions for the columns of the pivot table.
   *
   * @category Data Options
   */
  columns?: StyledColumn[];

  /**
   * Measures for the values of the pivot table.
   *
   * @category Data Options
   */
  values?: StyledMeasureColumn[];

  /**
   * Options for grand totals.
   *
   * @category Data Options
   */
  grandTotals?: PivotGrandTotals;
}

/** Normalized data options of any chart type. */
export type ChartDataOptionsInternal =
  | CartesianChartDataOptionsInternal
  | CategoricalChartDataOptionsInternal
  | ScatterChartDataOptionsInternal
  | IndicatorChartDataOptionsInternal
  | BoxplotChartDataOptionsInternal
  | AreamapChartDataOptionsInternal
  | ScattermapChartDataOptionsInternal
  | RangeChartDataOptionsInternal
  | CalendarHeatmapChartDataOptionsInternal
  | SankeyChartDataOptionsInternal
  | KpiChartDataOptionsInternal;

/** Normalized data options of indicator charts. */
export type IndicatorChartDataOptionsInternal = {
  value?: StyledMeasureColumn[];
  secondary?: StyledMeasureColumn[];
  min?: StyledMeasureColumn[];
  max?: StyledMeasureColumn[];
  /**
   * Hidden measures whose resolved values are the comparison thresholds for the
   * value column's formula-driven conditional color rules (see `DataColorCondition.valueMeasure`).
   */
  colorConditionMeasures?: StyledMeasureColumn[];
};

/** Normalized data options of boxplot charts. */
export interface BoxplotChartDataOptionsInternal {
  category?: StyledColumn;
  boxMin?: StyledMeasureColumn;
  boxMedian?: StyledMeasureColumn;
  boxMax?: StyledMeasureColumn;
  whiskerMin?: StyledMeasureColumn;
  whiskerMax?: StyledMeasureColumn;
  outliersCount?: StyledMeasureColumn;
  outliers?: StyledColumn;
  valueTitle: string;
}

/** Normalized data options of areamap charts. */
export type AreamapChartDataOptionsInternal = {
  geo: StyledColumn;
  color?: StyledMeasureColumn;
};

/** Normalized data options of calendar heatmap charts. */
export type CalendarHeatmapChartDataOptionsInternal = {
  date: StyledColumn;
  value: StyledMeasureColumn;
};

/**
 * Configuration for how to query aggregate data and assign data
 * to a {@link SankeyChartType | Sankey chart}.
 *
 * @example
 * ```tsx
 * <SankeyChart
 *   dataSet={dataSource}
 *   dataOptions={{
 *     category: [DM.Commerce.Gender, DM.Commerce.AgeRange],
 *     value: measureFactory.sum(DM.Commerce.Revenue),
 *   }}
 * />
 * ```
 *
 * @public
 */
export interface SankeyChartDataOptions {
  /**
   * Columns (or attributes) representing the nodes in each stage of the flow.
   * Must contain at least 2 items to define source and target nodes.
   * When more than 2 items are provided the chart displays multi-stage flows.
   */
  category: (Column | CalculatedColumn | StyledColumn)[];
  /**
   * Measure column whose aggregated values determine the flow weight between nodes.
   * Use a styled measure column to apply {@link StyledMeasureColumn.numberFormatConfig | number formatting}.
   */
  value: MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn;
  /**
   * Optional mapping of node names to colors.
   */
  seriesToColorMap?: ValueToColorMap | MultiColumnValueToColorMap;
}

/** Normalized data options of sankey charts. */
export type SankeyChartDataOptionsInternal = {
  category: StyledColumn[];
  value: StyledMeasureColumn;
  seriesToColorMap?: ValueToColorMap | MultiColumnValueToColorMap;
};

/**
 * Which number becomes the KPI headline when {@link KpiChartDataOptions.category} is set.
 * 'last' — the last date bucket; 'total' — aggregate over the whole period
 * (computed by a separate ungrouped query — correct SQL semantics).
 *
 * The headline follows a highlight on the category's members (for example a dashboard
 * selection): while it leaves out at least one bucket, 'last' is the last highlighted bucket,
 * captioned 'MAR 2024 · latest of 3' when there are several, and 'total' is the aggregate over
 * the highlighted buckets, captioned with the one bucket, the run ('JAN 2024 – MAR 2024') or
 * their count ('3 selected'). A 'previous-period' comparison then compares the last highlighted
 * bucket with the bucket right before it; under 'total' it is left out while several buckets are
 * highlighted, since the headline sums them all. A highlight that leaves out every bucket leaves
 * no headline value in either mode, so the card shows its no-results state, or
 * `value.noDataText` when set. A range, relative-date or condition filter on the category is no
 * highlight: it filters the KPI, sparkline included.
 *
 * @public
 */
export type KpiValueMode = 'last' | 'total';

/**
 * What the KPI headline value is compared against.
 * Each variant carries its own baseline, so invalid combinations are unrepresentable.
 *
 * Variants:
 *
 * - `{ type: 'previous-period' }` — compares the last category bucket (the last highlighted one
 *   while a highlight on the category is active) against the one before it. Left out of a
 *   `'total'` headline that sums several highlighted buckets; see {@link KpiValueMode}.
 *   Requires {@link KpiChartDataOptions.category}.
 * - `{ type: 'delta', value }` — compares against a second measure, reporting the difference and
 *   the percent change with an up/down arrow.
 * - `{ type: 'target', target }` — treats the baseline as a goal and reads out progress toward it,
 *   e.g. '82% of goal' with '$12K to go'. Accepts a measure or a fixed number.
 * - `{ type: 'value', value }` — shows a second measure's value beside the headline, with no delta
 *   math and no delta coloring.
 *
 * For the measure-backed variants, wrapping the measure in a {@link StyledMeasureColumn} lets its
 * `numberFormatConfig` format the readout — the delta for `'delta'`, the amount-to-go for
 * `'target'`. Both fall back to the headline value's own format config.
 *
 * @example
 * Against the preceding period:
 * ```ts
 * comparison: { type: 'previous-period' }
 * ```
 * @example
 * Against a fixed goal:
 * ```ts
 * comparison: { type: 'target', target: 250000 }
 * ```
 *
 * @public
 */
export type KpiComparison =
  /** Compares the last category bucket against the previous one. Requires `category`. */
  | { type: 'previous-period' }
  /**
   * Compares against a second measure: delta and percent change, up/down arrow.
   * A {@link StyledMeasureColumn} wrapper's `numberFormatConfig` formats the delta readout
   * (falls back to the headline value's config).
   */
  | {
      type: 'delta';
      value: MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn;
    }
  /**
   * Treats the baseline as a goal: “82% of goal, $12K to go”. Fixed number or measure.
   * A measure-backed target's {@link StyledMeasureColumn} `numberFormatConfig` formats the
   * to-go readout (falls back to the headline value's config).
   */
  | {
      type: 'target';
      target: MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn | number;
    }
  /** Shows a plain second value next to the headline; no delta, no coloring. */
  | {
      type: 'value';
      value: MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn;
    };

/**
 * Configuration for how to query aggregate data and assign data to a
 * {@link KpiChartType | KPI chart}.
 *
 * @example
 * ```tsx
 * <KpiChart
 *   dataSet={DM.DataSource}
 *   dataOptions={{
 *     value: measureFactory.sum(DM.Commerce.Revenue),
 *     category: DM.Commerce.Date.Months,
 *     comparison: { type: 'previous-period' },
 *   }}
 * />
 * ```
 *
 * @public
 */
export interface KpiChartDataOptions {
  /**
   * Primary measure — the headline KPI value. Conditional coloring via `color` on the styled measure.
   *
   * Setting `treatNullDataAsZeros` on the styled measure draws the sparkline's missing values as
   * zero: a null value, and for a date `category` every date bucket between the first and the last
   * one with no row. The line and area then run without gaps. The headline and its comparison are
   * unaffected.
   *
   * @example
   * ```ts
   * value: { column: measureFactory.sum(DM.Commerce.Revenue), treatNullDataAsZeros: true }
   * ```
   */
  value: MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn;
  /**
   * Sets the card's category (typically a date dimension): enables the sparkline, the
   * current-period caption, the 'previous-period' comparison, and the `valueMode` semantics.
   * Granularity comes from the column.
   *
   * A {@link StyledColumn} wrapper's `dateFormat` formats every place the card displays the
   * category value — the period caption and the sparkline tooltip.
   *
   * A category that isn't a date is fully supported and simply has nothing to format: the caption
   * and the sparkline tooltip name each bucket by its own text ('FEMALE') instead of a formatted
   * date, the sparkline places its points in bucket order, and a 'previous-period' comparison —
   * against the previous bucket, whatever it is — drops the granularity from its label
   * ('vs prior period' rather than 'vs prior month').
   *
   * @example
   * ```ts
   * category: DM.Commerce.Date.Months
   * ```
   * @example
   * ```ts
   * category: { column: DM.Commerce.Date.Months, dateFormat: 'MM/yyyy' }
   * ```
   */
  category?: Column | StyledColumn;
  /**
   * Selects which number is the headline when `category` is set.
   *
   * @example
   * ```ts
   * valueMode: 'total' // aggregate over the whole period instead of the last category bucket
   * ```
   * @default 'last'
   */
  valueMode?: KpiValueMode;
  /**
   * Configures what the headline is compared against.
   *
   * @example
   * ```ts
   * comparison: { type: 'target', target: 10000 }
   * ```
   */
  comparison?: KpiComparison;
}

/** Normalized comparison setting of a KPI chart. */
export type KpiComparisonInternal =
  | { type: 'previous-period' }
  | { type: 'delta'; value: StyledMeasureColumn }
  | { type: 'target'; target: StyledMeasureColumn | number }
  | { type: 'value'; value: StyledMeasureColumn };

/** Normalized data options of KPI charts. */
export type KpiChartDataOptionsInternal = {
  value: StyledMeasureColumn;
  category?: StyledColumn;
  valueMode: KpiValueMode;
  comparison?: KpiComparisonInternal;
  /**
   * Hidden measures whose resolved values are the comparison thresholds for the `value`
   * column's formula-driven conditional color rules (see `DataColorCondition.valueMeasure`).
   * Same treatment `IndicatorChartDataOptionsInternal.colorConditionMeasures` gets.
   */
  colorConditionMeasures?: StyledMeasureColumn[];
};
