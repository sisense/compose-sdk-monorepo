import type { Chart, PointLabelObject } from '@sisense/sisense-charts';

/**
 * The area that the Highcharts treemap layout algorithm divides among a parent's children: its
 * position and size in layout units, its total value and the split direction.
 */
export type ParentValues = {
  direction: number;
  height: number;
  val: number;
  width: number;
  x: number;
  y: number;
};

/**
 * The rectangle that the Highcharts treemap layout algorithm assigns to one child point, in
 * layout units.
 */
export type LayoutPointResult = {
  x: number;
  y: number;
  width: number;
  height: number;
};

/**
 * The `this` of a custom treemap layout algorithm registered on the Highcharts treemap series
 * prototype: the chart, and the built-in `squarified` algorithm it can delegate to.
 */
export type TreemapLayoutAlgorithmContext = {
  chart: Chart;
  squarified: (parent: ParentValues, children: PointLabelObject[]) => LayoutPointResult[];
};
