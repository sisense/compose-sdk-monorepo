/**
 * The style options type of every built-in widget type.
 *
 * Type-only: the schema generator (`scripts/generate-widget-schemas`) reads this map to emit each
 * type's `style-schema.generated.ts`. Each entry names the public style options type, so the
 * generated schema is a named definition the generator can prune by type and member;
 * `style-options-types.test.ts` asserts every entry is the type the widget's own props accept, so
 * a props change that this map does not follow is a compile error.
 */
import type { FilterWidgetStyleOptions } from '@/domains/widgets/components/filter-widget/types';
import type { NarrativeWidgetStyleOptions } from '@/domains/widgets/components/narrative-widget/types';
import type {
  AreamapStyleOptions,
  AreaRangeStyleOptions,
  AreaStyleOptions,
  BoxplotStyleOptions,
  CalendarHeatmapStyleOptions,
  FunnelStyleOptions,
  IndicatorStyleOptions,
  KpiStyleOptions,
  LineStyleOptions,
  PieStyleOptions,
  PivotTableStyleOptions,
  PolarStyleOptions,
  SankeyStyleOptions,
  ScattermapStyleOptions,
  ScatterStyleOptions,
  StackableStyleOptions,
  StreamgraphStyleOptions,
  SunburstStyleOptions,
  TableStyleOptions,
  TextWidgetStyleOptions,
  TreemapStyleOptions,
} from '@/types';

/**
 * The style options type of each built-in widget type, keyed by its widget key.
 *
 * `style-options-types.test.ts` asserts that its keys are exactly the built-in widget keys, so a
 * new built-in type fails that assertion until it is listed here. The loader map of
 * `style-schema-loader.ts` is declared over the same key union and is a compile error until the
 * new type's schema is generated and listed there.
 */
export interface StyleOptionsOf {
  line: LineStyleOptions;
  area: AreaStyleOptions;
  bar: StackableStyleOptions;
  column: StackableStyleOptions;
  polar: PolarStyleOptions;
  streamgraph: StreamgraphStyleOptions;
  pie: PieStyleOptions;
  funnel: FunnelStyleOptions;
  treemap: TreemapStyleOptions;
  sunburst: SunburstStyleOptions;
  sankey: SankeyStyleOptions;
  scatter: ScatterStyleOptions;
  indicator: IndicatorStyleOptions;
  kpi: KpiStyleOptions;
  boxplot: BoxplotStyleOptions;
  scattermap: ScattermapStyleOptions;
  areamap: AreamapStyleOptions;
  'calendar-heatmap': CalendarHeatmapStyleOptions;
  arearange: AreaRangeStyleOptions;
  table: TableStyleOptions;
  pivot: PivotTableStyleOptions;
  text: TextWidgetStyleOptions;
  narrative: NarrativeWidgetStyleOptions;
  filter: FilterWidgetStyleOptions;
}
