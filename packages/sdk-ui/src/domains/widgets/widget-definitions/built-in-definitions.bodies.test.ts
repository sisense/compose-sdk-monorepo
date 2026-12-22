// Every chart type has one body component, and both public paths must draw that same one: the
// registry serves `visualization.Component`, and the typed public chart of the type imports the
// exported body constant of the same module. A definition filed with another type's body, or a
// body constant that stops being the one the definition holds, would let the two paths render
// different charts — which no type check can see between `bar` and `column`, whose props are the
// same type.
import type { FunctionComponent } from 'react';

import { AreaChartBody, areaDefinition } from '../built-in-widgets/area/definition';
import { AreamapChartBody, areamapDefinition } from '../built-in-widgets/areamap/definition';
import { AreaRangeChartBody, arearangeDefinition } from '../built-in-widgets/arearange/definition';
import { BarChartBody, barDefinition } from '../built-in-widgets/bar/definition';
import { BoxplotChartBody, boxplotDefinition } from '../built-in-widgets/boxplot/definition';
import {
  CalendarHeatmapChartBody,
  calendarHeatmapDefinition,
} from '../built-in-widgets/calendar-heatmap/definition';
import { ColumnChartBody, columnDefinition } from '../built-in-widgets/column/definition';
import { FunnelChartBody, funnelDefinition } from '../built-in-widgets/funnel/definition';
import { IndicatorChartBody, indicatorDefinition } from '../built-in-widgets/indicator/definition';
import { KpiChartBody, kpiDefinition } from '../built-in-widgets/kpi/definition';
import { LineChartBody, lineDefinition } from '../built-in-widgets/line/definition';
import { PieChartBody, pieDefinition } from '../built-in-widgets/pie/definition';
import { PolarChartBody, polarDefinition } from '../built-in-widgets/polar/definition';
import { SankeyChartBody, sankeyDefinition } from '../built-in-widgets/sankey/definition';
import { ScatterChartBody, scatterDefinition } from '../built-in-widgets/scatter/definition';
import {
  ScattermapChartBody,
  scattermapDefinition,
} from '../built-in-widgets/scattermap/definition';
import {
  StreamgraphChartBody,
  streamgraphDefinition,
} from '../built-in-widgets/streamgraph/definition';
import { SunburstChartBody, sunburstDefinition } from '../built-in-widgets/sunburst/definition';
import { TreemapChartBody, treemapDefinition } from '../built-in-widgets/treemap/definition';
import { BUILT_IN_WIDGET_DEFINITIONS } from './built-in-definitions';

/** One chart type's key, the definition under it, and the body constant its module exports. */
type DefinitionAndBody = readonly [
  key: string,
  definition: { readonly visualization: { readonly Component: unknown } },
  body: FunctionComponent<never>,
];

const DEFINITIONS_AND_BODIES = [
  ['line', lineDefinition, LineChartBody],
  ['area', areaDefinition, AreaChartBody],
  ['bar', barDefinition, BarChartBody],
  ['column', columnDefinition, ColumnChartBody],
  ['polar', polarDefinition, PolarChartBody],
  ['streamgraph', streamgraphDefinition, StreamgraphChartBody],
  ['pie', pieDefinition, PieChartBody],
  ['funnel', funnelDefinition, FunnelChartBody],
  ['treemap', treemapDefinition, TreemapChartBody],
  ['sunburst', sunburstDefinition, SunburstChartBody],
  ['sankey', sankeyDefinition, SankeyChartBody],
  ['scatter', scatterDefinition, ScatterChartBody],
  ['indicator', indicatorDefinition, IndicatorChartBody],
  ['kpi', kpiDefinition, KpiChartBody],
  ['boxplot', boxplotDefinition, BoxplotChartBody],
  ['scattermap', scattermapDefinition, ScattermapChartBody],
  ['areamap', areamapDefinition, AreamapChartBody],
  ['calendar-heatmap', calendarHeatmapDefinition, CalendarHeatmapChartBody],
  ['arearange', arearangeDefinition, AreaRangeChartBody],
] as const satisfies readonly DefinitionAndBody[];

describe('every chart definition and its exported body constant', () => {
  it.each(DEFINITIONS_AND_BODIES)(
    '%s holds the body constant its module exports',
    (_key, definition, body) => {
      expect(definition.visualization.Component).toBe(body);
    },
  );

  it.each(DEFINITIONS_AND_BODIES)(
    '%s is registered in the built-in tier under that same body',
    (key, _definition, body) => {
      expect(BUILT_IN_WIDGET_DEFINITIONS.get(key)?.visualization.Component).toBe(body);
    },
  );

  // Each body is one component, so two chart types sharing one would mean a type rendering
  // another type's chart — the `bar`/`column` mix-up the compiler cannot see.
  it('gives each chart type a body of its own', () => {
    const bodies = DEFINITIONS_AND_BODIES.map(([, , body]) => body);

    expect(new Set(bodies).size).toBe(bodies.length);
  });

  // The list is every built-in chart key but `table`, whose body is `Table` and not a chart body.
  it('covers every chart type that has a shared body', () => {
    const listed = DEFINITIONS_AND_BODIES.map(([key]) => key as string);
    const chartKeysWithSharedBody = [...BUILT_IN_WIDGET_DEFINITIONS.keys()].filter(
      (key) => typeof key === 'string' && key !== 'table' && key !== 'pivot' && !key.includes(':'),
    );

    expect([...listed].sort()).toEqual([...chartKeysWithSharedBody].sort());
  });
});
