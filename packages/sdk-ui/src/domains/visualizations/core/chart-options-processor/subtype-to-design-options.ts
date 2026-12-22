import type {
  AreamapType,
  AreaRangeStyleOptions,
  AreaStyleOptions,
  LineStyleOptions,
  PieStyleOptions,
  PolarStyleOptions,
} from '../../../../types';
import type { BoxplotType, IndicatorStyleType, PolarType } from './translations/design-options';
import type { PieType } from './translations/pie-plot-options';
import type { LineType, StackType } from './translations/translations-to-highcharts';

/**
 * Property of {@link LineStyleOptions}.
 *
 * Subtype of LineChart.
 *
 * The possible values are:
 *
 * - `line/spline` - curved line from point to point.
 * - `line/basic` - straight line from point to point.
 * - `line/step` - step line where segments create a step-like pattern.
 *
 * @public
 */
export type LineSubtype = 'line/spline' | 'line/basic' | 'line/step';

/**
 * Property of {@link AreaStyleOptions}.
 *
 * Subtype of AreaChart.
 *
 * The possible values are:
 *
 * - `area/basic` - straight lines showing areas that overlap so that smaller areas appear on top of larger areas and cover them.
 * - `area/stacked` - straight lines showing areas that are stacked on top of each other and do not overlap.
 * - `area/stacked100` - straight lines showing areas that are stacked on top of each other but do not overlap so that the combined area is stretched to the top representing 100%.
 * - `area/spline` - curved lines showing areas that overlap so that smaller areas appear on top of larger areas and cover them.
 * - `area/stackedspline` - curved lines showing areas that are stacked on top of each other and do not overlap.
 * - `area/stackedspline100` - curved lines showing areas that are stacked on top of each other but do not overlap so that the combined area is stretched to the top representing 100%.
 *
 * @public
 */
export type AreaSubtype =
  | 'area/basic'
  | 'area/stacked'
  | 'area/stacked100'
  | 'area/spline'
  | 'area/stackedspline'
  | 'area/stackedspline100';

/**
 * Property of {@link AreaRangeStyleOptions}.
 *
 * Subtype of AreaRangeChart.
 *
 * The possible values are:
 *
 * - `arearange/spline` - curved line from point to point.
 * - `arearange/basic` - straight line from point to point.
 *
 * @public
 */
export type AreaRangeSubtype = 'arearange/spline' | 'arearange/basic';

/**
 * Property of {@link StackableSubtype}.
 *
 * Subtype of BarChart.
 *
 * The possible values are:
 *
 * - `bar/classic` - y axis values displayed vertically.
 * - `bar/stacked` - y axis values are stacked next to each other and do not overlap.
 * - `bar/stacked100` - y axis values are stacked next to each other but do not overlap and combined and stretched to represent 100%.
 * - `column/classic` - columns are displayed side by side.
 * - `column/stackedcolumn` - columns are stacked on top of each other and do not overlap.
 * - `column/stackedcolumn100` - columns are stacked on top of each other but do not overlap and combined and stretched to represent 100%.
 *
 * @public
 */
export type StackableSubtype =
  | 'bar/classic'
  | 'bar/stacked'
  | 'bar/stacked100'
  | 'column/classic'
  | 'column/stackedcolumn'
  | 'column/stackedcolumn100';

/**
 * Property of {@link PieStyleOptions}.
 *
 * Subtype of PieChart.
 *
 * The possible values are:
 *
 * - `pie/classic` - a circle divided into a series of segments where each segment represents a particular category.
 * - `pie/donut` - a circle divided into a series of segments where each segment represents a particular category with its center cut out to look like a donut.
 * - `pie/ring` - a circle divided into a series of segments where each segment represents a particular category with its center cut out to look like a ring.
 *
 * @public
 */
export type PieSubtype = 'pie/classic' | 'pie/donut' | 'pie/ring';

/**
 * Property of {@link PolarStyleOptions}.
 *
 * Subtype of PolarChart.
 *
 * The possible values are:
 *
 * - `polar/column` - a chart where data points are displayed using the angle and distance from the center point.
 * - `polar/area` - a chart in which the data points are connected by a line with the area below the line filled.
 * - `polar/line` -  a chart in which the data points are connected by a line.
 *
 * @public
 */
export type PolarSubtype = 'polar/column' | 'polar/area' | 'polar/line';

/**
 *
 * Subtype of IndicatorChart.
 *
 * The possible values are:
 *
 * - `indicator/numeric` - a numeric value representing a value.
 * - `indicator/gauge` - a gauge representing a value  between the min and the max.
 */
export type IndicatorSubtype = 'indicator/numeric' | 'indicator/gauge';

/**
 *
 * Subtype of {@link @sisense/sdk-ui!TreemapChart | `TreemapChart`}.
 *
 * The possible values are:
 *
 * - `treemap` - default treemap.
 */
export type TreemapSubtype = 'treemap';

/**
 * Subtype of SunburstChart. It has a single value, `sunburst`.
 */
export type SunburstSubtype = 'sunburst';

/** @public */
export type BoxplotSubtype = 'boxplot/full' | 'boxplot/hollow';

/**
 * Subtype of ScattermapChart. It has a single value, `scattermap`.
 */
export type ScattermapSubtype = 'scattermap';

/**
 * Subtype of AreamapChart: the map it draws, `areamap/world` (countries) or `areamap/usa`
 * (US states).
 */
export type AreamapSubtype = 'areamap/world' | 'areamap/usa';

/**
 * Any chart subtype, the union of the per-chart subtype types.
 */
export type ChartSubtype =
  | LineSubtype
  | AreaSubtype
  | StackableSubtype
  | PieSubtype
  | PolarSubtype
  | IndicatorSubtype
  | TreemapSubtype
  | SunburstSubtype
  | BoxplotSubtype
  | ScattermapSubtype
  | AreamapSubtype
  | AreaRangeSubtype;

/**
 * Maps each chart subtype to the design options it implies, such as the line type, stack type,
 * pie type or map type. A subtype that implies nothing maps to an empty object.
 */
export const chartSubtypeToDesignOptions = Object.freeze<
  Record<
    ChartSubtype,
    {
      lineType?: LineType;
      stackType?: StackType;
      pieType?: PieType;
      polarType?: PolarType;
      indicatorType?: IndicatorStyleType;
      boxplotType?: BoxplotType;
      mapType?: AreamapType;
    }
  >
>({
  'area/basic': { lineType: 'straight', stackType: 'classic' },
  'area/stacked': { lineType: 'straight', stackType: 'stacked' },
  'area/stacked100': { lineType: 'straight', stackType: 'stack100' },
  'area/spline': { lineType: 'smooth', stackType: 'classic' },
  'area/stackedspline': { lineType: 'smooth', stackType: 'stacked' },
  'area/stackedspline100': { lineType: 'smooth', stackType: 'stack100' },
  'arearange/basic': { lineType: 'straight', stackType: 'classic' },
  'arearange/spline': { lineType: 'smooth', stackType: 'classic' },
  'bar/classic': { stackType: 'classic' },
  'bar/stacked': { stackType: 'stacked' },
  'bar/stacked100': { stackType: 'stack100' },
  'column/classic': { stackType: 'classic' },
  'column/stackedcolumn': { stackType: 'stacked' },
  'column/stackedcolumn100': { stackType: 'stack100' },
  'line/basic': { lineType: 'straight' },
  'line/spline': { lineType: 'smooth' },
  'line/step': { lineType: 'straight' },
  'pie/classic': { pieType: 'classic' },
  'pie/donut': { pieType: 'donut' },
  'pie/ring': { pieType: 'ring' },
  'polar/column': { polarType: 'column' },
  'polar/area': { polarType: 'area' },
  'polar/line': { polarType: 'line' },
  'indicator/numeric': { indicatorType: 'numeric' },
  'indicator/gauge': { indicatorType: 'gauge' },
  treemap: {},
  sunburst: {},
  'boxplot/full': { boxplotType: 'full' },
  'boxplot/hollow': { boxplotType: 'hollow' },
  scattermap: {},
  'areamap/world': { mapType: 'world' },
  'areamap/usa': { mapType: 'usa' },
});
