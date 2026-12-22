import type { Coordinates } from '@/domains/visualizations/components/chart/components/scattermap/types';
import type { AreamapData } from '@/domains/visualizations/components/chart/restructured-charts/areamap-chart/types';
import type { CalendarHeatmapChartData } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/calendar-heatmap-chart/data';
import type { SankeyChartData } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/sankey-chart/types';
import type { KpiChartData } from '@/domains/visualizations/components/chart/restructured-charts/kpi-chart/types';
import type {
  ComparableData,
  Value,
} from '@/domains/visualizations/core/chart-data-processor/table-processor';
import type { IndicatorChartType } from '@/domains/visualizations/core/chart-options-processor/translations/types';
import type { NumberFormatConfig } from '@/types';

/**
 * One x-axis tick (or one category of a categorical chart): its display texts, raw values and
 * compare values, one per x column, keyed by the comma-joined raw values.
 */
export type CategoricalXValues = {
  key: string;
  xValues: string[];
  rawValues?: (string | number)[];
  compareValues?: Value[];
};

/**
 * One data point of a series: its value, the x values it belongs to, and the blur and color set
 * for it.
 */
export type SeriesValueData = {
  value: number;
  blur?: boolean;
  color?: string;
  rawValue?: string | number;
  xValue?: (string | number)[];
  xDisplayValue?: string[];
  xCompareValue?: (string | number)[];
  parent?: string;
};
/** A series of a cartesian or categorical chart, with one data point per x-axis tick. */
export type CategoricalSeriesValues = {
  name: string;
  title?: string;
  data: SeriesValueData[];
};

/**
 * One box of a box plot: its whisker ends (`low`, `high`), quartiles and median. Outliers are
 * carried by a separate {@link BoxplotOutliersSeriesValues} series.
 */
export type BoxplotSeriesValueData = {
  low: number;
  median: number;
  high: number;
  q1: number;
  q3: number;
  outliers?: number[];
  blur?: boolean;
};

/** The box series of a box plot, with one box per x-axis tick. */
export type BoxplotSeriesValues = {
  name: string;
  title?: string;
  data: BoxplotSeriesValueData[];
};

/** One outlier point of a box plot: the index of its box and its value. */
export type BoxplotOutliersSeriesValueData = {
  x: number;
  y: number;
  blur?: boolean;
};

/** The outliers series of a box plot. */
export type BoxplotOutliersSeriesValues = {
  name: string;
  title?: string;
  data: BoxplotOutliersSeriesValueData[];
};

/** A chart data column: its name, data type, whether it is enabled, and its number format. */
export type Column = {
  name: string;
  type: string;
  enabled: boolean;
  numberFormatConfig?: NumberFormatConfig;
};

/**
 * The data of a cartesian chart (line, area, bar, column and others): the ordered x-axis ticks
 * and one series per measure or break-by value. `seriesOther` holds a second data set, such as
 * the lower bounds of a range chart.
 */
export type CartesianChartData = {
  type: 'cartesian';
  xAxisCount: number;
  xValues: CategoricalXValues[];
  series: CategoricalSeriesValues[];
  seriesOther?: CartesianChartData;
};

/**
 * The data of a categorical chart (pie, funnel, treemap, sunburst and others): the categories as
 * x values and one series per measure.
 */
export type CategoricalChartData = {
  type: 'categorical';
  xAxisCount: number;
  xValues: CategoricalXValues[];
  series: CategoricalSeriesValues[];
};

/** One point of a scatter chart: the cells of each of its data options. */
export interface ScatterDataRow {
  xAxis: ComparableData;
  yAxis: ComparableData;
  breakByPoint?: ComparableData;
  breakByColor?: ComparableData;
  size?: ComparableData;
}

/** The points of a scatter chart. */
export type ScatterDataTable = ScatterDataRow[];

/** The categories of a scatter chart axis, or `undefined` for a numeric axis. */
export type ScatterCategories = string[] | undefined;

/** Maps a scatter axis category to its zero-based position on the axis. */
export type ScatterCategoryMap = Map<string, number>;
/** The category positions of both scatter chart axes. */
export interface ScatterAxisCategoriesMap {
  xCategoriesMap: ScatterCategoryMap;
  yCategoriesMap: ScatterCategoryMap;
}

/** The data of a scatter chart: its points and the categories of each category axis. */
export type ScatterChartData = {
  type: 'scatter';
  scatterDataTable: ScatterDataTable;
  xCategories: ScatterCategories;
  yCategories: ScatterCategories;
};

/**
 * One location of a scatter map: its combined and raw names, size value, color and details
 * values, blur, and coordinates when the locations are given as latitude and longitude.
 */
export type ScattermapChartLocation = {
  name: string;
  rawName: string[];
  value: number;
  colorValue?: number;
  details?: number | string[];
  blur?: boolean;
  coordinates?: Coordinates;
};

/** The data of a scatter map chart: its locations. */
export type ScattermapChartData = {
  type: 'scattermap';
  locations: ScattermapChartLocation[];
};

type AreaRangeSeriesValue = [number, number, number];
/** A series of an area range chart, whose points are `[x, low, high]` triples. */
export type AreaRangeSeriesValues = {
  name: string;
  title?: string;
  data: AreaRangeSeriesValue[];
};

/**
 * The data of a range chart: cartesian data whose series hold the measures followed by the upper
 * bounds, with the measures followed by the lower bounds in `seriesOther`.
 */
export type RangeChartData = {
  type: 'range';
  xValues: CategoricalXValues[];
  xAxisCount: number;
  series: CategoricalSeriesValues[];
  seriesOther: CartesianChartData;
};

/**
 * Fact final data that will be passed to chart-component to render.
 */
export type IndicatorChartData = {
  type: IndicatorChartType;
  value?: number;
  secondary?: number;
  min?: number;
  max?: number;
  /**
   * Display text of the matching numeric field, set only when the query result already carries
   * one, as it does for a date measure. The numbers stay numbers, so geometry and coloring are
   * unaffected; a field left undefined is rendered by the number formatter as before.
   */
  valueText?: string;
  /** {@inheritDoc IndicatorChartData.valueText} */
  secondaryText?: string;
  /** {@inheritDoc IndicatorChartData.valueText} */
  minText?: string;
  /** {@inheritDoc IndicatorChartData.valueText} */
  maxText?: string;
  /**
   * Resolved values of formula-driven color condition measures, keyed by their query
   * column name (see `DataColorCondition.valueMeasure`).
   */
  colorConditionValues?: Record<string, number>;
};

/**
 * Fact final data that will be passed to chart-component to render.
 */
export type BoxplotChartData = {
  type: 'boxplot';
  xValues: CategoricalXValues[];
  series: [BoxplotSeriesValues, BoxplotOutliersSeriesValues?];
};

/**
 * Fact final data that will be passed to chart-component to render.
 */
export type ChartData =
  | CartesianChartData
  | CategoricalChartData
  | ScatterChartData
  | IndicatorChartData
  | BoxplotChartData
  | AreamapData
  | ScattermapChartData
  | RangeChartData
  | CalendarHeatmapChartData
  | SankeyChartData
  | KpiChartData;
