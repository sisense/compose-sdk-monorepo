/**
 * The public data options type of every built-in widget type that has data slots.
 *
 * Type-only. Two readers keep it honest: `slots.test.ts` compares each type's slot and setting
 * names with the keys of its data options type, and the schema generator
 * (`scripts/generate-widget-schemas`) emits the data options reference the agreement test compares
 * with the manifests.
 */
import type {
  AreamapChartDataOptions,
  BoxplotChartCustomDataOptions,
  BoxplotChartDataOptions,
  CalendarHeatmapChartDataOptions,
  CartesianChartDataOptions,
  CategoricalChartDataOptions,
  IndicatorChartDataOptions,
  KpiChartDataOptions,
  PivotTableDataOptions,
  RangeChartDataOptions,
  SankeyChartDataOptions,
  ScatterChartDataOptions,
  ScattermapChartDataOptions,
  TableDataOptions,
} from '@/domains/visualizations/core/chart-data-options/types';

/** The public data options type of each built-in type with slots, keyed by its widget key. */
export type DataOptionsOf = {
  line: CartesianChartDataOptions;
  area: CartesianChartDataOptions;
  bar: CartesianChartDataOptions;
  column: CartesianChartDataOptions;
  polar: CartesianChartDataOptions;
  streamgraph: CartesianChartDataOptions;
  pie: CategoricalChartDataOptions;
  funnel: CategoricalChartDataOptions;
  treemap: CategoricalChartDataOptions;
  sunburst: CategoricalChartDataOptions;
  sankey: SankeyChartDataOptions;
  scatter: ScatterChartDataOptions;
  indicator: IndicatorChartDataOptions;
  kpi: KpiChartDataOptions;
  boxplot: BoxplotChartDataOptions;
  scattermap: ScattermapChartDataOptions;
  areamap: AreamapChartDataOptions;
  'calendar-heatmap': CalendarHeatmapChartDataOptions;
  arearange: RangeChartDataOptions;
  table: TableDataOptions;
  pivot: PivotTableDataOptions;
};

/**
 * The further data options shapes a widget type also accepts, beside the one {@link DataOptionsOf}
 * names. The box plot's precomputed shape is a different data model, not a slot shape, so its keys
 * are part of what the type accepts without being slots.
 */
export type AlsoAcceptedDataOptionsOf = {
  boxplot: BoxplotChartCustomDataOptions;
};

/** The built-in widget keys that have data slots: the keys of {@link DataOptionsOf}. */
export type KeyWithDataOptions = keyof DataOptionsOf;

/**
 * The same keys as data, in the order of {@link DataOptionsOf}. The generator iterates it, and
 * `slots.test.ts` checks that every other built-in type really has no slots.
 */
export const KEYS_WITH_DATA_OPTIONS = [
  'line',
  'area',
  'bar',
  'column',
  'polar',
  'streamgraph',
  'pie',
  'funnel',
  'treemap',
  'sunburst',
  'sankey',
  'scatter',
  'indicator',
  'kpi',
  'boxplot',
  'scattermap',
  'areamap',
  'calendar-heatmap',
  'arearange',
  'table',
  'pivot',
] as const satisfies readonly KeyWithDataOptions[];
