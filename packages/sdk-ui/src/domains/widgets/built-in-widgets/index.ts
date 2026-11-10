import type { BuiltInWidgetKey } from '../widget-identity/types';
import type { BuiltInWidget } from '../widget-metadata/built-in-widget';
import { area } from './area/manifest';
import { areamap } from './areamap/manifest';
import { arearange } from './arearange/manifest';
import { bar } from './bar/manifest';
import { boxplot } from './boxplot/manifest';
import { calendarHeatmap } from './calendar-heatmap/manifest';
import { column } from './column/manifest';
import { filter } from './filter/manifest';
import { funnel } from './funnel/manifest';
import { indicator } from './indicator/manifest';
import { kpi } from './kpi/manifest';
import { line } from './line/manifest';
import { narrative } from './narrative/manifest';
import { pie } from './pie/manifest';
import { pivot } from './pivot/manifest';
import { polar } from './polar/manifest';
import { sankey } from './sankey/manifest';
import { scatter } from './scatter/manifest';
import { scattermap } from './scattermap/manifest';
import { streamgraph } from './streamgraph/manifest';
import { sunburst } from './sunburst/manifest';
import { tabberButtons } from './tabber/manifest';
import { table } from './table/manifest';
import { text } from './text/manifest';
import { treemap } from './treemap/manifest';

/**
 * Maps each built-in widget key to a manifest declared under that same key, so a missing key, an
 * extra key or a manifest filed under the wrong key is a compile error.
 */
export type BuiltInWidgetTable = {
  readonly [K in BuiltInWidgetKey]: BuiltInWidget & { readonly key: K };
};

/**
 * Every built-in widget type, one manifest per {@link BuiltInWidgetKey}: the only place that lists
 * them. Declared statically: no manifest registers itself.
 *
 * The key order is part of the contract: the abilities matrix, the Jump To Dashboard key list and
 * `getWidgetMetadata` read it through `Object.keys` or `Object.values`. The tabber manifest,
 * {@link TABBER_WIDGET}, sits beside this table, not in it.
 */
export const BUILT_IN_WIDGETS = {
  line,
  area,
  bar,
  column,
  polar,
  streamgraph,
  pie,
  funnel,
  treemap,
  sunburst,
  sankey,
  scatter,
  indicator,
  kpi,
  boxplot,
  scattermap,
  areamap,
  'calendar-heatmap': calendarHeatmap,
  arearange,
  table,
  pivot,
  text,
  narrative,
  filter,
} as const satisfies BuiltInWidgetTable;

/**
 * Manifest of the SDK-shipped tabber (`custom:tabber-buttons`), kept beside
 * {@link BUILT_IN_WIDGETS} since its key is a custom widget key.
 */
export const TABBER_WIDGET = tabberButtons;
