import { createElement, type FunctionComponent } from 'react';

import { render } from '@testing-library/react';
import pick from 'lodash-es/pick';
import { expectTypeOf } from 'vitest';

import { AreaChart } from '@/domains/visualizations/components/area-chart';
import { AreaRangeChart } from '@/domains/visualizations/components/area-range-chart';
import { AreamapChart } from '@/domains/visualizations/components/areamap-chart';
import { BarChart } from '@/domains/visualizations/components/bar-chart';
import { BoxplotChart } from '@/domains/visualizations/components/boxplot-chart/boxplot-chart';
import { CalendarHeatmapChart } from '@/domains/visualizations/components/calendar-heatmap-chart';
import { ColumnChart } from '@/domains/visualizations/components/column-chart';
import { FunnelChart } from '@/domains/visualizations/components/funnel-chart';
import { IndicatorChart } from '@/domains/visualizations/components/indicator-chart';
import { KpiChart } from '@/domains/visualizations/components/kpi-chart';
import { LineChart } from '@/domains/visualizations/components/line-chart';
import { PieChart } from '@/domains/visualizations/components/pie-chart/pie-chart';
import { PivotTable } from '@/domains/visualizations/components/pivot-table/pivot-table';
import { PolarChart } from '@/domains/visualizations/components/polar-chart';
import { SankeyChart } from '@/domains/visualizations/components/sankey-chart';
import { ScatterChart } from '@/domains/visualizations/components/scatter-chart';
import { ScattermapChart } from '@/domains/visualizations/components/scattermap-chart';
import { StreamgraphChart } from '@/domains/visualizations/components/streamgraph-chart';
import { SunburstChart } from '@/domains/visualizations/components/sunburst-chart/sunburst-chart';
import { Table } from '@/domains/visualizations/components/table/table';
import { TreemapChart } from '@/domains/visualizations/components/treemap-chart/treemap-chart';
import { TabberButtonsWidget } from '@/domains/widgets/components/tabber-buttons-widget';
import type { ChartType } from '@/types';

import { BUILT_IN_WIDGETS } from '../built-in-widgets';
import { defineBuiltInDefinition } from '../built-in-widgets/define-built-in-definition';
import { PLUGIN_ABILITY_DEFAULTS } from '../widget-identity/ability-defaults';
import type { BuiltInWidgetKey } from '../widget-identity/types';
import { familyOfKey, type WidgetKey } from '../widget-identity/widget-key';
import { widgetMetadataOfKey } from '../widget-identity/widget-metadata-lookup';
import { METADATA_FIELDS } from '../widget-metadata/types';
import { BUILT_IN_WIDGET_DEFINITIONS } from './built-in-definitions';
import { eraseWidgetDefinition } from './erase-widget-definition';
import type { WidgetDefinition } from './types';

type VisualizationWidgetKey = Exclude<BuiltInWidgetKey, 'text' | 'filter' | 'narrative'>;

/** The chrome-less body each built-in visualization type renders with. */
const BODIES: { readonly [K in VisualizationWidgetKey]: FunctionComponent<never> } = {
  line: LineChart,
  area: AreaChart,
  bar: BarChart,
  column: ColumnChart,
  polar: PolarChart,
  streamgraph: StreamgraphChart,
  pie: PieChart,
  funnel: FunnelChart,
  treemap: TreemapChart,
  sunburst: SunburstChart,
  sankey: SankeyChart,
  scatter: ScatterChart,
  indicator: IndicatorChart,
  kpi: KpiChart,
  boxplot: BoxplotChart,
  scattermap: ScattermapChart,
  areamap: AreamapChart,
  'calendar-heatmap': CalendarHeatmapChart,
  arearange: AreaRangeChart,
  table: Table,
  pivot: PivotTable,
};

const isVisualizationKey = (key: string): key is VisualizationWidgetKey => key in BODIES;

describe('BUILT_IN_WIDGET_DEFINITIONS', () => {
  it('is frozen, and so is every definition', () => {
    expect(Object.isFrozen(BUILT_IN_WIDGET_DEFINITIONS)).toBe(true);
    BUILT_IN_WIDGET_DEFINITIONS.forEach((definition) => {
      expect(Object.isFrozen(definition)).toBe(true);
    });
  });

  it('holds every chart type and the pivot, in BUILT_IN_WIDGETS order, then the tabber', () => {
    expectTypeOf<VisualizationWidgetKey>().toEqualTypeOf<ChartType | 'pivot'>();
    const visualizationKeys = Object.keys(BUILT_IN_WIDGETS).filter(isVisualizationKey);

    expect(visualizationKeys).toHaveLength(21);
    expect([...BUILT_IN_WIDGET_DEFINITIONS.keys()]).toEqual<WidgetKey[]>([
      ...visualizationKeys,
      'custom:tabber-buttons',
    ]);
    expect(BUILT_IN_WIDGET_DEFINITIONS.size).toBe(22);
    (['text', 'filter', 'narrative'] as const).forEach((key) => {
      expect(BUILT_IN_WIDGET_DEFINITIONS.has(key)).toBe(false);
    });
  });

  it.each(Object.keys(BODIES).filter(isVisualizationKey))(
    'defines %s as its manifest plus its chrome-less body, with no design panel',
    (key) => {
      const definition = BUILT_IN_WIDGET_DEFINITIONS.get(key);

      expect(definition).toEqual({
        ...BUILT_IN_WIDGETS[key],
        visualization: { Component: BODIES[key] },
      });
      expect(definition?.visualization.Component).toBe(BODIES[key]);
      expect(definition?.designPanel).toBeUndefined();
    },
  );

  it('keys every definition by its own key', () => {
    BUILT_IN_WIDGET_DEFINITIONS.forEach((definition, key) => {
      expect(definition.key).toBe(key);
      expect(definition.displayName).not.toBe('');
    });
  });

  it('copies every metadata field from its manifest, the tabber included', () => {
    BUILT_IN_WIDGET_DEFINITIONS.forEach((definition, key) => {
      const manifest = widgetMetadataOfKey(key);

      expect(manifest).toBeDefined();
      expect(pick(definition, METADATA_FIELDS)).toStrictEqual(pick(manifest, METADATA_FIELDS));
    });
  });

  it('rejects a metadata field among the React parts of a definition', () => {
    const parts = { visualization: { Component: LineChart }, displayName: 'Other' };
    // Type-level only: the definition is never built.
    // @ts-expect-error A definition cannot override what its manifest declares.
    const build = () => defineBuiltInDefinition(BUILT_IN_WIDGETS.line, parts);

    expect(build).toBeTypeOf('function');
  });

  it('renders the tabber with the tabber component', () => {
    const tabber = BUILT_IN_WIDGET_DEFINITIONS.get('custom:tabber-buttons');

    expect(tabber?.visualization.Component).toBe(TabberButtonsWidget);
    expect(tabber && familyOfKey(tabber.key)).toBe('custom');
  });

  it('declares what the tabber is, not the plugin defaults', () => {
    expect(BUILT_IN_WIDGET_DEFINITIONS.get('custom:tabber-buttons')?.abilities).toEqual({
      data: 'none',
      interactions: [],
      highlights: false,
      drilldown: false,
      duplicable: true,
      editableTitle: true,
      tableView: false,
      signalsReady: false,
      layout: { autoHeight: false, defaultSize: { width: 512, height: 32 } },
    });
  });
});

describe('an erased definition', () => {
  it('keeps a body that renders from the forwarded props', () => {
    type Props = { dataOptions: object; label: string };
    const Body = ({ label }: Props) => createElement('span', null, label);
    const definition: WidgetDefinition<Props> = {
      key: 'custom:body',
      displayName: 'Body',
      abilities: PLUGIN_ABILITY_DEFAULTS,
      visualization: { Component: Body },
    };

    const erased = eraseWidgetDefinition(definition);

    const { getByText } = render(
      createElement(erased.visualization.Component, { dataOptions: {}, label: 'hello' }),
    );

    expect(getByText('hello')).toBeTruthy();
  });
});
