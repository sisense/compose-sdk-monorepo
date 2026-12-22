import { dataOptionsTranslators as areamapDataOptions } from './areamap-chart/data-options/index.js';
import { calendarHeatmapDataOptions } from './highchart-based-charts/calendar-heatmap-chart/data-options/data-options.js';
import { cartesianDataOptions } from './highchart-based-charts/cartesians/helpers/data-options.js';
import { dataOptionsTranslators as funnelDataOptions } from './highchart-based-charts/categoricals/funnel-chart/data-options/index.js';
import { dataOptionsTranslators as pieDataOptions } from './highchart-based-charts/categoricals/pie-chart/data-options/index.js';
import { dataOptionsTranslators as sunburstDataOptions } from './highchart-based-charts/categoricals/sunburst-chart/data-options/index.js';
import { dataOptionsTranslators as treemapDataOptions } from './highchart-based-charts/categoricals/treemap-chart/data-options/index.js';
import { dataOptionsTranslators as sankeyDataOptions } from './highchart-based-charts/sankey-chart/data-options/index.js';
import { kpiDataOptions } from './kpi-chart/data-options/data-options.js';
import type { ChartBuilder, SupportedChartType } from './types.js';

/**
 * The data-options translation of every chart type the restructured architecture builds, by chart
 * type: the part of a `ChartBuilder` that turns a chart type's public data options into the
 * internal ones and reads the attributes and measures they query.
 *
 * **This module imports data-options translators and nothing else.** They are pure functions over
 * data options, so this table reaches no renderer, no chart body and no widget definition, and a
 * reader that only needs to translate data options for a chart type known at runtime — the query
 * definition, a widget export, the narrative query — costs nothing but those functions. Importing
 * a builder instead would drag every chart type's Highcharts renderer in with it, which is what
 * the table of builders this replaces did.
 *
 * It is not how a chart renders. The render path never looks a chart type up here: a chart body
 * closes over its chart type's builder, which its definition module hands to `asChartBody`, and
 * hands the builder down to each chart helper as an argument. Each entry here is the very object
 * that builder module holds, and the chart types whose body is built with a builder are exactly
 * this table's keys; `built-in-definitions.data-options.test.ts` pins both.
 *
 * It is the named exception to "every built-in in one place": a second by-chart-type table beside
 * the widget definitions, kept because it is pure and small, while resolving builders through the
 * definitions would put every renderer back into each entry that only translates data options.
 *
 * The keys are exactly `SupportedChartType`; `RESTRUCTURED_CHART_TYPES` lists the same set for
 * `isRestructuredChartType`, and a type test keeps the two in step.
 */
export const CHART_DATA_OPTIONS: { [K in SupportedChartType]: ChartBuilder<K>['dataOptions'] } = {
  areamap: areamapDataOptions,
  area: cartesianDataOptions,
  column: cartesianDataOptions,
  bar: cartesianDataOptions,
  line: cartesianDataOptions,
  polar: cartesianDataOptions,
  streamgraph: cartesianDataOptions,
  pie: pieDataOptions,
  funnel: funnelDataOptions,
  treemap: treemapDataOptions,
  sunburst: sunburstDataOptions,
  'calendar-heatmap': calendarHeatmapDataOptions,
  sankey: sankeyDataOptions,
  kpi: kpiDataOptions,
};

/**
 * The data-options translation of one chart type, read from {@link CHART_DATA_OPTIONS}.
 *
 * It exists because indexing the table with a chart type that is only known to be *some*
 * `SupportedChartType` gives a union of the fourteen concrete translations, which no caller can
 * use: their `translateDataOptionsToInternal` parameters are contravariant. Reading through a
 * generic resolves the type to that chart type's own translation, as the removed by-chart-type
 * builder accessor did for a whole builder.
 *
 * @param chartType - The chart type to read.
 * @typeParam CT - The chart type, inferred from the argument.
 * @returns The data-options translation of that chart type.
 */
export const chartDataOptionsOf = <CT extends SupportedChartType>(
  chartType: CT,
): ChartBuilder<CT>['dataOptions'] => CHART_DATA_OPTIONS[chartType];
