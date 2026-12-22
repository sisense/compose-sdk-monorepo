import type { SupportedChartType } from './types.js';

/**
 * Chart types rendered by the restructured-charts architecture: the keys of
 * `CHART_DATA_OPTIONS` (`chart-data-options-map.ts`), which is the one table left that is keyed
 * by chart type.
 *
 * Kept in this leaf module (type-only imports) so that `isRestructuredChartType` can use it
 * without importing that table: a reader that only asks whether a chart type is restructured then
 * does not pull all fourteen chart types' data-options translators into its import graph. A
 * reachability guard, not a cycle guard.
 * A type-level test asserts this list matches the keys of `CHART_DATA_OPTIONS`.
 */
export const RESTRUCTURED_CHART_TYPES = [
  'areamap',
  'area',
  'column',
  'bar',
  'line',
  'polar',
  'streamgraph',
  'pie',
  'funnel',
  'treemap',
  'sunburst',
  'calendar-heatmap',
  'sankey',
  'kpi',
] as const satisfies readonly SupportedChartType[];
