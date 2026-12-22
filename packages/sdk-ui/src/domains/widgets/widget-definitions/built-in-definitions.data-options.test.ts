import { areamapChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/areamap-chart/areamap-chart-builder';
import {
  CHART_DATA_OPTIONS,
  chartDataOptionsOf,
} from '@/domains/visualizations/components/chart/restructured-charts/chart-data-options-map';
import { calendarHeatmapChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/calendar-heatmap-chart/calendar-heatmap-chart-builder';
import { lineChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/cartesians/line-chart/line-chart-builder';
import { polarChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/cartesians/polar-chart/polar-chart-builder';
import { areaChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/cartesians/stackable/area-chart/area-chart-builder';
import { barChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/cartesians/stackable/bar-chart/bar-chart-builder';
import { columnChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/cartesians/stackable/column-chart/column-chart-builder';
import { streamgraphChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/cartesians/stackable/streamgraph-chart/streamgraph-chart-builder';
import { funnelChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/categoricals/funnel-chart/funnel-chart-builder';
import { pieChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/categoricals/pie-chart/pie-chart-builder';
import { sunburstChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/categoricals/sunburst-chart/sunburst-chart-builder';
import { treemapChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/categoricals/treemap-chart/treemap-chart-builder';
import { sankeyChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/sankey-chart/sankey-chart-builder';
import { kpiChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/kpi-chart/kpi-chart-builder';
import type {
  ChartBuilder,
  SupportedChartType,
} from '@/domains/visualizations/components/chart/restructured-charts/types';

import './built-in-definitions';

/**
 * The builder each built-in chart body was built with, by chart type, recorded from the
 * `asChartBody(manifest, builder)` calls the definition modules make when they load. A body is the
 * only place a builder is bound to its chart type, so this is the set the table must match. A
 * legacy-drawn chart type is recorded with `undefined`.
 */
const bodyBuilders = vi.hoisted(() => new Map<string, unknown>());

vi.mock('@/domains/visualizations/components/chart/chart-body', async (importOriginal) => {
  const original = await importOriginal<
    typeof import('@/domains/visualizations/components/chart/chart-body')
  >();
  const asChartBody = original.asChartBody as (
    manifest: { chartType: string },
    builder?: unknown,
  ) => unknown;
  return {
    ...original,
    asChartBody: (manifest: { chartType: string }, builder?: unknown) => {
      bodyBuilders.set(manifest.chartType, builder);
      return asChartBody(manifest, builder);
    },
  };
});

/**
 * Every builder by its chart type, imported from its own module — the only by-type collection of
 * builders, and it lives in this test. Typed against the keys of `CHART_DATA_OPTIONS`, so a chart
 * type added to the table without a builder here, or the other way round, does not compile.
 */
const BUILDERS: { [K in SupportedChartType]: ChartBuilder<K> } = {
  areamap: areamapChartBuilder,
  area: areaChartBuilder,
  column: columnChartBuilder,
  bar: barChartBuilder,
  line: lineChartBuilder,
  polar: polarChartBuilder,
  streamgraph: streamgraphChartBuilder,
  pie: pieChartBuilder,
  funnel: funnelChartBuilder,
  treemap: treemapChartBuilder,
  sunburst: sunburstChartBuilder,
  'calendar-heatmap': calendarHeatmapChartBuilder,
  sankey: sankeyChartBuilder,
  kpi: kpiChartBuilder,
};

const CHART_TYPES_IN_TABLE = Object.keys(CHART_DATA_OPTIONS) as SupportedChartType[];

/**
 * The two routes to a chart type's data-options translation must reach the same object: the
 * render path takes it from the builder module its chart body is built with, and a reader bound at
 * runtime takes it from `CHART_DATA_OPTIONS`. Identity, not equality — a second copy would be a
 * second behaviour to keep in step, and the point of the table is that it holds no copy of its own.
 */
describe('a chart builder and CHART_DATA_OPTIONS hold one translation', () => {
  it.each(CHART_TYPES_IN_TABLE)(
    '%s: the builder module holds the very object the table holds',
    (chartType) => {
      expect(BUILDERS[chartType].dataOptions).toBe(CHART_DATA_OPTIONS[chartType]);
      expect(BUILDERS[chartType].dataOptions).toBe(chartDataOptionsOf(chartType));
    },
  );
});

describe('CHART_DATA_OPTIONS and the chart bodies built with a builder', () => {
  it('cover exactly the same chart types, each body with the builder module of its own type', () => {
    const typesWithBuilder = [...bodyBuilders]
      .filter(([, builder]) => builder !== undefined)
      .map(([chartType]) => chartType);

    expect([...typesWithBuilder].sort()).toEqual([...CHART_TYPES_IN_TABLE].sort());
    CHART_TYPES_IN_TABLE.forEach((chartType) => {
      expect(bodyBuilders.get(chartType)).toBe(BUILDERS[chartType]);
    });
  });
});
