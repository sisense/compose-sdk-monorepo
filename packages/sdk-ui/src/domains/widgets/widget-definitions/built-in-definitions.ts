import {
  TabberButtonsWidget,
  type TabberButtonsWidgetProps,
} from '@/domains/widgets/components/tabber-buttons-widget';

import { areaDefinition } from '../built-in-widgets/area/definition';
import { areamapDefinition } from '../built-in-widgets/areamap/definition';
import { arearangeDefinition } from '../built-in-widgets/arearange/definition';
import { barDefinition } from '../built-in-widgets/bar/definition';
import { boxplotDefinition } from '../built-in-widgets/boxplot/definition';
import { calendarHeatmapDefinition } from '../built-in-widgets/calendar-heatmap/definition';
import { columnDefinition } from '../built-in-widgets/column/definition';
import { defineBuiltInDefinition } from '../built-in-widgets/define-built-in-definition';
import { funnelDefinition } from '../built-in-widgets/funnel/definition';
import { TABBER_WIDGET } from '../built-in-widgets/index';
import { indicatorDefinition } from '../built-in-widgets/indicator/definition';
import { kpiDefinition } from '../built-in-widgets/kpi/definition';
import { lineDefinition } from '../built-in-widgets/line/definition';
import { pieDefinition } from '../built-in-widgets/pie/definition';
import { pivotDefinition } from '../built-in-widgets/pivot/definition';
import { polarDefinition } from '../built-in-widgets/polar/definition';
import { sankeyDefinition } from '../built-in-widgets/sankey/definition';
import { scatterDefinition } from '../built-in-widgets/scatter/definition';
import { scattermapDefinition } from '../built-in-widgets/scattermap/definition';
import { streamgraphDefinition } from '../built-in-widgets/streamgraph/definition';
import { sunburstDefinition } from '../built-in-widgets/sunburst/definition';
import { tableDefinition } from '../built-in-widgets/table/definition';
import { treemapDefinition } from '../built-in-widgets/treemap/definition';
import type { BuiltInWidgetKey } from '../widget-identity/types';
import type { WidgetKey } from '../widget-identity/widget-key';
import { eraseWidgetDefinition } from './erase-widget-definition';
import type { ErasedWidgetDefinition, VisualizationLikeProps, WidgetDefinition } from './types';

const tabberButtonsDefinition = defineBuiltInDefinition(TABBER_WIDGET, {
  visualization: { Component: TabberButtonsWidget },
}) satisfies WidgetDefinition<TabberButtonsWidgetProps>;

/**
 * Erases the prop types of an authored built-in definition and freezes it. Keeps the literal key, so
 * the visualization table below can check that each definition is filed under its own key.
 *
 * @param definition - The authored built-in definition.
 * @returns The frozen, erased definition.
 */
const asBuiltInDefinition = <Props extends VisualizationLikeProps, K extends WidgetKey>(
  definition: WidgetDefinition<Props> & { readonly key: K },
): ErasedWidgetDefinition & { readonly key: K } =>
  Object.freeze({ ...eraseWidgetDefinition<Props>(definition), key: definition.key });

/**
 * Built-in widget types without a body, so without a definition: text, filter and narrative have
 * manifests only.
 */
export const BUILT_IN_WIDGET_KEYS_WITHOUT_DEFINITION = [
  'text',
  'filter',
  'narrative',
] as const satisfies readonly BuiltInWidgetKey[];

/** Built-in widget types with a visualization: every chart type and the pivot. */
type VisualizationWidgetKey = Exclude<
  BuiltInWidgetKey,
  (typeof BUILT_IN_WIDGET_KEYS_WITHOUT_DEFINITION)[number]
>;

/**
 * One definition per {@link VisualizationWidgetKey}, in `BUILT_IN_WIDGETS` key order: a missing type,
 * an extra key or a definition filed under another key is a compile error. Text, filter and
 * narrative have manifests only.
 */
const VISUALIZATION_DEFINITIONS = {
  line: asBuiltInDefinition(lineDefinition),
  area: asBuiltInDefinition(areaDefinition),
  bar: asBuiltInDefinition(barDefinition),
  column: asBuiltInDefinition(columnDefinition),
  polar: asBuiltInDefinition(polarDefinition),
  streamgraph: asBuiltInDefinition(streamgraphDefinition),
  pie: asBuiltInDefinition(pieDefinition),
  funnel: asBuiltInDefinition(funnelDefinition),
  treemap: asBuiltInDefinition(treemapDefinition),
  sunburst: asBuiltInDefinition(sunburstDefinition),
  sankey: asBuiltInDefinition(sankeyDefinition),
  scatter: asBuiltInDefinition(scatterDefinition),
  indicator: asBuiltInDefinition(indicatorDefinition),
  kpi: asBuiltInDefinition(kpiDefinition),
  boxplot: asBuiltInDefinition(boxplotDefinition),
  scattermap: asBuiltInDefinition(scattermapDefinition),
  areamap: asBuiltInDefinition(areamapDefinition),
  'calendar-heatmap': asBuiltInDefinition(calendarHeatmapDefinition),
  arearange: asBuiltInDefinition(arearangeDefinition),
  table: asBuiltInDefinition(tableDefinition),
  pivot: asBuiltInDefinition(pivotDefinition),
} as const satisfies {
  readonly [K in VisualizationWidgetKey]: ErasedWidgetDefinition & { readonly key: K };
};

const builtInWidgetDefinitions: readonly ErasedWidgetDefinition[] = [
  ...Object.values(VISUALIZATION_DEFINITIONS),
  asBuiltInDefinition(tabberButtonsDefinition),
];

/**
 * Static, SDK-shipped widget definitions (the `'internal'` tier), keyed by registry key: one per
 * chart type, the pivot, and the tabber (`custom:tabber-buttons`).
 *
 * Built once at module load and shared by every widget definition registry. The registry
 * reads it before its own plugin and legacy entries, so no registration can replace or remove these
 * definitions. `ReadonlyMap` blocks writes at the type level only: `Object.freeze` does not stop
 * `Map.prototype.set`, so never cast the map to a mutable one.
 */
export const BUILT_IN_WIDGET_DEFINITIONS: ReadonlyMap<WidgetKey, ErasedWidgetDefinition> =
  Object.freeze(
    new Map(builtInWidgetDefinitions.map((definition) => [definition.key, definition] as const)),
  );
