import { expectTypeOf } from 'vitest';

import { CHART_DATA_OPTIONS } from '@/domains/visualizations/components/chart/restructured-charts/chart-data-options-map';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';

import { BUILT_IN_WIDGETS } from '../built-in-widgets';
import type { WidgetProps } from '../components/widget/types';
import { WidgetDefinitionRegistry } from '../widget-definitions/widget-definition-registry';
import type { BuiltInWidget } from '../widget-metadata/built-in-widget';
import { abilitiesOf, abilitiesOfAnyKey, abilitiesOfKey } from './abilities';
import {
  PLUGIN_ABILITY_DEFAULTS,
  UNKNOWN_WIDGET_ABILITIES,
  WIDGET_DATA_KINDS,
  WIDGET_INTERACTIONS,
  withAbilityOverrides,
} from './ability-defaults';
import type { BuiltInWidgetKey, WidgetAbilities, WidgetInteraction } from './types';
import type { WidgetKey } from './widget-key';
import type { WidgetMetadataLookup } from './widget-metadata-lookup';

const BUILT_IN_KEYS = Object.keys(BUILT_IN_WIDGETS) as BuiltInWidgetKey[];

const ABILITY_FIELDS = [
  'data',
  'interactions',
  'highlights',
  'drilldown',
  'duplicable',
  'editableTitle',
  'tableView',
  'signalsReady',
  'layout',
] as const;

const MATRIX_HEADER = [
  'key',
  'data',
  'interactions',
  'highlights',
  'drilldown',
  'duplicable',
  'editableTitle',
  'tableView',
  'signalsReady',
  'autoHeight',
  'defaultSize',
] as const;

const flag = (value: boolean): string => (value ? 'yes' : '-');

/** Renders one abilities value as the cells of a matrix row. */
const toMatrixCells = (name: string, abilities: WidgetAbilities): readonly string[] => [
  name,
  abilities.data,
  abilities.interactions.join(', ') || '-',
  flag(abilities.highlights),
  flag(abilities.drilldown),
  flag(abilities.duplicable),
  flag(abilities.editableTitle),
  flag(abilities.tableView),
  flag(abilities.signalsReady),
  flag(abilities.layout.autoHeight),
  `${abilities.layout.defaultSize.width}x${abilities.layout.defaultSize.height}`,
];

/** Renders rows of cells as a table with padded columns. */
const toTable = (rows: readonly (readonly string[])[]): string => {
  const widths = MATRIX_HEADER.map((_, column) =>
    Math.max(...rows.map((row) => row[column].length)),
  );
  return rows
    .map((row) =>
      row
        .map((cell, column) => cell.padEnd(widths[column]))
        .join(' | ')
        .trimEnd(),
    )
    .join('\n');
};

const lookupOf = (entries: Readonly<Record<string, WidgetAbilities>>): WidgetMetadataLookup => ({
  get: (key: WidgetKey) =>
    key in entries ? { key, displayName: key, abilities: entries[key] } : undefined,
});

describe('widget abilities', () => {
  it('declares complete abilities on every manifest', () => {
    expectTypeOf<BuiltInWidget['abilities']>().toEqualTypeOf<WidgetAbilities>();

    BUILT_IN_KEYS.forEach((key) => {
      const { abilities }: BuiltInWidget = BUILT_IN_WIDGETS[key];
      expect(Object.keys(abilities).sort()).toEqual([...ABILITY_FIELDS].sort());
      expect(Object.keys(abilities.layout).sort()).toEqual(['autoHeight', 'defaultSize']);
      expect(WIDGET_DATA_KINDS).toContain(abilities.data);
      abilities.interactions.forEach((interaction) =>
        expect(WIDGET_INTERACTIONS).toContain(interaction),
      );
    });
  });

  it('lists every value of the ability unions', () => {
    expectTypeOf<(typeof WIDGET_DATA_KINDS)[number]>().toEqualTypeOf<WidgetAbilities['data']>();
    expectTypeOf<(typeof WIDGET_INTERACTIONS)[number]>().toEqualTypeOf<WidgetInteraction>();
    expect(new Set(WIDGET_DATA_KINDS).size).toBe(WIDGET_DATA_KINDS.length);
    expect(new Set(WIDGET_INTERACTIONS).size).toBe(WIDGET_INTERACTIONS.length);
  });

  it('freezes declared abilities deeply', () => {
    [...BUILT_IN_KEYS.map((key) => BUILT_IN_WIDGETS[key].abilities)].forEach((abilities) => {
      expect(Object.isFrozen(abilities)).toBe(true);
      expect(Object.isFrozen(abilities.interactions)).toBe(true);
      expect(Object.isFrozen(abilities.layout)).toBe(true);
      expect(Object.isFrozen(abilities.layout.defaultSize)).toBe(true);
    });
    expect(Object.isFrozen(PLUGIN_ABILITY_DEFAULTS)).toBe(true);
  });

  it('declares the readiness signal of every built-in chart type from its renderer', () => {
    // Verbatim from the `onReady` TSDoc (`props.tsx`, `BaseChartEventProps.onReady`):
    // "Supported by every chart type that has a `ChartBuilder`; `scatter`, `scattermap`,
    // `boxplot`, `indicator`, `arearange` and `table` ignore this prop for now."
    const chartTypesIgnoringOnReady = [
      'scatter',
      'scattermap',
      'boxplot',
      'indicator',
      'arearange',
      'table',
    ] as const;
    const chartKeys = BUILT_IN_KEYS.filter((key) => BUILT_IN_WIDGETS[key].widgetType === 'chart');
    const signals = (key: BuiltInWidgetKey) => abilitiesOfKey(key).signalsReady;
    // The chart types that have a builder: the keys of `CHART_DATA_OPTIONS`, which
    // `built-in-definitions.data-options.test.ts` pins to the chart bodies built with one.
    const keysWithBuilder = chartKeys.filter((key) =>
      Object.keys(CHART_DATA_OPTIONS).includes(key),
    );

    // Every chart type with a `ChartBuilder` signals: that is what the renderers report.
    keysWithBuilder.forEach((chartType) => expect(signals(chartType)).toBe(true));
    // The ones the TSDoc names do not, and neither does any other chart type without a builder.
    chartTypesIgnoringOnReady.forEach((chartType) => expect(signals(chartType)).toBe(false));
    expect(chartKeys.filter((key) => !signals(key))).toEqual(
      chartKeys.filter((key) => !keysWithBuilder.includes(key)),
    );
    /* And the TSDoc's list is exactly that set, so a chart type that stops (or starts) signalling
       fails here until the prop's documentation is brought back in step. */
    expect([...chartKeys.filter((key) => !signals(key))].sort()).toEqual(
      [...chartTypesIgnoringOnReady].sort(),
    );
  });

  it('matches the abilities matrix of every built-in key, a plugin, an unregistered one and an unknown type', () => {
    const matrix = toTable([
      MATRIX_HEADER,
      ...BUILT_IN_KEYS.map((key) => toMatrixCells(key, abilitiesOfKey(key))),
      toMatrixCells(
        'custom:tabber-buttons',
        abilitiesOfKey(
          'custom:tabber-buttons',
          new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS),
        ),
      ),
      toMatrixCells(
        'custom:<plugin>',
        abilitiesOfKey(
          'custom:any-plugin',
          lookupOf({ 'custom:any-plugin': PLUGIN_ABILITY_DEFAULTS }),
        ),
      ),
      toMatrixCells('custom:<unregistered>', abilitiesOfKey('custom:any-plugin')),
      toMatrixCells('<unknown>', abilitiesOfAnyKey('image')),
    ]);

    expect(`\n${matrix}\n`).toMatchInlineSnapshot(`
      "
      key                   | data    | interactions                                           | highlights | drilldown | duplicable | editableTitle | tableView | signalsReady | autoHeight | defaultSize
      line                  | query   | dataPointClick, dataPointContextMenu, dataPointsSelect | yes        | yes       | yes        | yes           | yes       | yes          | -          | 400x400
      area                  | query   | dataPointClick, dataPointContextMenu, dataPointsSelect | yes        | yes       | yes        | yes           | yes       | yes          | -          | 400x400
      bar                   | query   | dataPointClick, dataPointContextMenu, dataPointsSelect | yes        | yes       | yes        | yes           | yes       | yes          | -          | 400x400
      column                | query   | dataPointClick, dataPointContextMenu, dataPointsSelect | yes        | yes       | yes        | yes           | yes       | yes          | -          | 400x400
      polar                 | query   | dataPointClick, dataPointContextMenu, dataPointsSelect | yes        | yes       | yes        | yes           | yes       | yes          | -          | 400x400
      streamgraph           | query   | dataPointClick, dataPointContextMenu, dataPointsSelect | yes        | yes       | yes        | yes           | yes       | yes          | -          | 400x400
      pie                   | query   | dataPointClick, dataPointContextMenu, dataPointsSelect | yes        | yes       | yes        | yes           | yes       | yes          | -          | 400x400
      funnel                | query   | dataPointClick, dataPointContextMenu, dataPointsSelect | yes        | yes       | yes        | yes           | yes       | yes          | -          | 400x400
      treemap               | query   | dataPointClick, dataPointContextMenu, dataPointsSelect | yes        | yes       | yes        | yes           | yes       | yes          | -          | 400x400
      sunburst              | query   | dataPointClick, dataPointContextMenu, dataPointsSelect | yes        | yes       | yes        | yes           | yes       | yes          | -          | 400x400
      sankey                | query   | dataPointClick, dataPointContextMenu, dataPointsSelect | yes        | yes       | yes        | yes           | yes       | yes          | -          | 400x400
      scatter               | query   | dataPointClick, dataPointContextMenu, dataPointsSelect | yes        | yes       | yes        | yes           | yes       | -            | -          | 400x400
      indicator             | query   | dataPointClick                                         | -          | -         | yes        | yes           | -         | -            | -          | 200x200
      kpi                   | query   | dataPointClick, dataPointContextMenu                   | yes        | -         | yes        | yes           | -         | yes          | -          | 400x400
      boxplot               | query   | dataPointClick, dataPointContextMenu, dataPointsSelect | yes        | yes       | yes        | yes           | yes       | -            | -          | 400x400
      scattermap            | query   | dataPointClick                                         | yes        | -         | yes        | yes           | yes       | -            | -          | 400x400
      areamap               | query   | dataPointClick                                         | yes        | -         | yes        | yes           | yes       | yes          | -          | 400x400
      calendar-heatmap      | query   | dataPointClick, dataPointContextMenu, dataPointsSelect | yes        | -         | yes        | yes           | yes       | yes          | -          | 400x400
      arearange             | query   | dataPointClick, dataPointContextMenu, dataPointsSelect | yes        | yes       | yes        | yes           | yes       | -            | -          | 400x400
      table                 | query   | -                                                      | -          | -         | yes        | yes           | -         | -            | yes        | 400x500
      pivot                 | query   | dataPointClick, dataPointContextMenu                   | yes        | yes       | yes        | yes           | -         | yes          | yes        | 400x500
      text                  | none    | widgetClick                                            | -          | -         | yes        | -             | -         | -            | -          | 400x400
      narrative             | none    | -                                                      | -          | -         | -          | yes           | -         | yes          | yes        | 400x400
      filter                | members | -                                                      | -          | -         | -          | yes           | -         | yes          | yes        | 400x400
      custom:tabber-buttons | none    | -                                                      | -          | -         | yes        | yes           | -         | -            | -          | 512x32
      custom:<plugin>       | query   | dataPointClick, dataPointContextMenu, dataPointsSelect | yes        | -         | yes        | yes           | -         | -            | -          | 400x400
      custom:<unregistered> | query   | -                                                      | -          | -         | -          | -             | -         | -            | -          | 400x400
      <unknown>             | query   | -                                                      | -          | -         | -          | -             | -         | -            | -          | 400x400
      "
    `);
  });
});

describe('abilitiesOfKey', () => {
  it('returns the descriptor abilities for a built-in key, ignoring the registry', () => {
    const registry = lookupOf({ line: PLUGIN_ABILITY_DEFAULTS });

    expect(abilitiesOfKey('line', registry)).toBe(BUILT_IN_WIDGETS.line.abilities);
    expect(abilitiesOfKey('pivot')).toBe(BUILT_IN_WIDGETS.pivot.abilities);
  });

  it('returns the registered abilities for a custom key', () => {
    const registered = withAbilityOverrides(PLUGIN_ABILITY_DEFAULTS, { data: 'none' });

    expect(abilitiesOfKey('custom:static', lookupOf({ 'custom:static': registered }))).toBe(
      registered,
    );
  });

  it('gives an unregistered plugin, or one with no registry, the unknown abilities', () => {
    expect(abilitiesOfKey('custom:unknown', lookupOf({}))).toBe(UNKNOWN_WIDGET_ABILITIES);
    expect(abilitiesOfKey('custom:unknown')).toBe(UNKNOWN_WIDGET_ABILITIES);
  });

  it('gives an untyped key with no manifest the unknown abilities', () => {
    expect(abilitiesOfKey('unknown-chart' as BuiltInWidgetKey)).toBe(UNKNOWN_WIDGET_ABILITIES);
  });
});

describe('abilitiesOfAnyKey', () => {
  it('resolves built-in and custom keys like abilitiesOfKey', () => {
    const registered = withAbilityOverrides(PLUGIN_ABILITY_DEFAULTS, { data: 'none' });
    const registry = lookupOf({ 'custom:static': registered });

    BUILT_IN_KEYS.forEach((key) =>
      expect(abilitiesOfAnyKey(key, registry)).toBe(abilitiesOfKey(key, registry)),
    );
    expect(abilitiesOfAnyKey('custom:static', registry)).toBe(registered);
    expect(abilitiesOfAnyKey('custom:unknown')).toBe(UNKNOWN_WIDGET_ABILITIES);
  });

  it('gives a type without a widget key the unknown-widget abilities', () => {
    ['image', 'custom-xyz', '', undefined].forEach((type) =>
      expect(abilitiesOfAnyKey(type)).toBe(UNKNOWN_WIDGET_ABILITIES),
    );
  });

  it('offers nothing to an unknown widget but keeps its own query', () => {
    expect(UNKNOWN_WIDGET_ABILITIES).toMatchObject({
      data: 'query',
      interactions: [],
      highlights: false,
      drilldown: false,
      duplicable: false,
      editableTitle: false,
      tableView: false,
      layout: { autoHeight: false },
    });
  });
});

describe('abilitiesOf', () => {
  it('gives untyped props without a known widget or chart type the unknown-widget abilities', () => {
    const untyped = [
      { id: 'no-type' },
      { id: 'unknown-chart', widgetType: 'chart', chartType: 'unknown' },
      { id: 'unknown-type', widgetType: 'unknown' },
    ] as unknown as WidgetProps[];

    untyped.forEach((widget) => expect(abilitiesOf(widget)).toBe(UNKNOWN_WIDGET_ABILITIES));
  });

  it('resolves the key from the widget props', () => {
    const registered = withAbilityOverrides(PLUGIN_ABILITY_DEFAULTS, { highlights: false });
    const registry = lookupOf({ 'custom:my-widget': registered });
    const chart = { id: 'a', widgetType: 'chart', chartType: 'table' } as WidgetProps;
    const pivot = { id: 'b', widgetType: 'pivot' } as WidgetProps;
    const custom = { id: 'c', widgetType: 'custom', customWidgetType: 'my-widget' } as WidgetProps;

    expect(abilitiesOf(chart, registry)).toBe(BUILT_IN_WIDGETS.table.abilities);
    expect(abilitiesOf(pivot, registry)).toBe(BUILT_IN_WIDGETS.pivot.abilities);
    expect(abilitiesOf(custom, registry)).toBe(registered);
  });
});
