import { expectTypeOf } from 'vitest';

import { BUILT_IN_WIDGETS } from '@/domains/widgets/built-in-widgets';
import type { FilterWidgetProps } from '@/domains/widgets/components/filter-widget/types';
import type { NarrativeWidgetProps } from '@/domains/widgets/components/narrative-widget/types';
import type { TextWidgetProps } from '@/domains/widgets/components/text-widget/types';
import type { BuiltInWidgetKey } from '@/domains/widgets/widget-identity/types';
import type {
  AreaChartProps,
  AreamapChartProps,
  AreaRangeChartProps,
  BarChartProps,
  BoxplotChartProps,
  CalendarHeatmapChartProps,
  ColumnChartProps,
  FunnelChartProps,
  IndicatorChartProps,
  KpiChartProps,
  LineChartProps,
  PieChartProps,
  PivotTableProps,
  PolarChartProps,
  SankeyChartProps,
  ScatterChartProps,
  ScattermapChartProps,
  StreamgraphChartProps,
  SunburstChartProps,
  TableProps,
  TreemapChartProps,
} from '@/props';

import type { StyleOptionsOf } from './style-options-types';

/** The style options the props of each built-in widget type accept. */
type StyleOptionsOfProps = {
  line: LineChartProps;
  area: AreaChartProps;
  bar: BarChartProps;
  column: ColumnChartProps;
  polar: PolarChartProps;
  streamgraph: StreamgraphChartProps;
  pie: PieChartProps;
  funnel: FunnelChartProps;
  treemap: TreemapChartProps;
  sunburst: SunburstChartProps;
  sankey: SankeyChartProps;
  scatter: ScatterChartProps;
  indicator: IndicatorChartProps;
  kpi: KpiChartProps;
  boxplot: BoxplotChartProps;
  scattermap: ScattermapChartProps;
  areamap: AreamapChartProps;
  'calendar-heatmap': CalendarHeatmapChartProps;
  arearange: AreaRangeChartProps;
  table: TableProps;
  pivot: PivotTableProps;
  text: TextWidgetProps;
  narrative: NarrativeWidgetProps;
  filter: FilterWidgetProps;
};

/** `true` per type whose mapped style options are the ones its props accept; the key otherwise. */
type MatchesProps = {
  [K in BuiltInWidgetKey]: [StyleOptionsOf[K]] extends [
    NonNullable<StyleOptionsOfProps[K]['styleOptions']>,
  ]
    ? [NonNullable<StyleOptionsOfProps[K]['styleOptions']>] extends [StyleOptionsOf[K]]
      ? true
      : K
    : K;
};

describe('the style options map', () => {
  it('covers exactly the built-in widget keys', () => {
    // The map is an interface, so listing a key it does not need, or leaving one out, is caught
    // here and nowhere else: an interface over the key union does not have to list its keys.
    expectTypeOf<keyof StyleOptionsOf>().toEqualTypeOf<BuiltInWidgetKey>();
    // A runtime assertion as well, so the suite is not reported as assertion-free: the map is
    // type-only, and these are the keys it must cover.
    expect(Object.keys(BUILT_IN_WIDGETS)).toHaveLength(24);
  });

  it('names the style options of every built-in type, as its own props accept them', () => {
    expectTypeOf<MatchesProps[BuiltInWidgetKey]>().toEqualTypeOf<true>();
    // Guards the check itself: the mapped types survive, so the comparison is not vacuous.
    expectTypeOf<StyleOptionsOf['line']>().toEqualTypeOf<
      NonNullable<LineChartProps['styleOptions']>
    >();
    expectTypeOf<StyleOptionsOf['line']>().not.toEqualTypeOf<
      NonNullable<PieChartProps['styleOptions']>
    >();
    // A runtime assertion as well, so the suite is not reported as assertion-free.
    expect(Object.keys(BUILT_IN_WIDGETS)).toHaveLength(24);
  });
});
