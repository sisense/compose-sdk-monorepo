import camelCase from 'lodash-es/camelCase';
import { expectTypeOf } from 'vitest';

import type {
  AreamapChartDataOptions,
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
import { extractDataOptions } from '@/domains/widgets/components/widget-by-id/translate-widget-data-options';
import type { FusionWidgetType, Panel } from '@/domains/widgets/components/widget-by-id/types';
import {
  checkCamelCaseName,
  checkDisplayName,
  checkMaxItems,
  checkUniqueName,
  checkVisibleWhen,
} from '@/infra/plugins/data-slot-checks';

import type { BuiltInWidgetKey } from '../widget-identity/types';
import type { BuiltInWidget } from '../widget-metadata/built-in-widget';
import { settingKeysOf } from '../widget-metadata/data-options-mapping';
import type { DataPanelConfig, DataPanelInput } from '../widget-metadata/types';
import { SLOT_HISTORY } from './__snapshots__/slot-history';
import { BUILT_IN_WIDGETS } from './index';

type Manifests = typeof BUILT_IN_WIDGETS;

/** The data panel config of a built-in type. */
const configOf = (key: BuiltInWidgetKey): DataPanelConfig | undefined => {
  const manifest: BuiltInWidget = BUILT_IN_WIDGETS[key];
  return manifest.dataPanel?.config;
};

/** The slots of a built-in type, or an empty list when it has no data panel. */
const slotsOf = (key: BuiltInWidgetKey): readonly DataPanelInput[] => configOf(key)?.inputs ?? [];

// `Object.keys` returns `string[]`; `BUILT_IN_WIDGETS` is keyed by exactly the `BuiltInWidgetKey`s.
const KEYS = Object.keys(BUILT_IN_WIDGETS) as BuiltInWidgetKey[];

/**
 * The declared settings whose key is also the data options key of a slot. The default mapping
 * writes both to `dataOptions` under that key, so one would overwrite the other.
 */
const collidingSettingKeys = (config: DataPanelConfig | undefined): readonly string[] => {
  const slotKeys = (config?.inputs ?? []).map((slot) => camelCase(slot.name));
  return settingKeysOf(config?.settings).filter((key) => slotKeys.includes(key));
};

describe('built-in widget slot lists', () => {
  it.each(KEYS)('%s keeps every recorded slot, in order and with its type', (key) => {
    const current = slotsOf(key).map((slot) => [slot.name, slot.type]);
    // Append-only: the current list starts with the committed history.
    expect(current.slice(0, SLOT_HISTORY[key].length)).toEqual(SLOT_HISTORY[key]);
    // Every slot is recorded, so a new slot is added to the history in the same change.
    expect(current).toHaveLength(SLOT_HISTORY[key].length);
  });

  it('records a history for every built-in type and no other', () => {
    expect(Object.keys(SLOT_HISTORY).sort()).toEqual([...KEYS].sort());
  });

  it('matches the reviewed slot lists', () => {
    expect(Object.fromEntries(KEYS.map((key) => [key, slotsOf(key)]))).toMatchSnapshot();
  });

  it.each(KEYS)('%s follows the plugin slot rules', (key) => {
    // Reserved names (`filters`, `color`) are a rule for plugins only: hosts look those panel
    // names up for every widget type, so a plugin must not use them. A built-in type keeps its
    // own native panel name, as the areamap keeps `color`.
    const checks = [
      checkMaxItems,
      checkCamelCaseName,
      checkUniqueName,
      checkDisplayName,
      checkVisibleWhen,
    ];
    const slots = slotsOf(key);
    const problems = slots.flatMap((slot, index) =>
      checks.map((check) => check(slot, slots, index)).filter((message) => message !== undefined),
    );
    expect(problems).toEqual([]);
  });

  it('runs the unique-name check, which catches a duplicate saved key', () => {
    const slots: readonly DataPanelInput[] = [
      { name: 'breakBy', type: 'dimension' },
      { name: 'break by', type: 'dimension' },
    ];
    expect(checkUniqueName(slots[1], slots, 1)).toBeDefined();
  });

  it.each(KEYS)('%s declares no setting under the data options key of a slot', (key) => {
    expect(collidingSettingKeys(configOf(key))).toEqual([]);
  });

  it('catches a setting under the data options key of a slot', () => {
    expect(
      collidingSettingKeys({
        inputs: [{ name: 'break by', type: 'dimension' }],
        settings: { type: 'object', properties: { breakBy: { type: 'boolean' } } },
      }),
    ).toEqual(['breakBy']);
  });

  it.each(KEYS)('%s names only existing dimension slots in selection', (key) => {
    const selection = configOf(key)?.selection ?? [];
    const dimensionNames = slotsOf(key)
      .filter((slot) => slot.type === 'dimension')
      .map((slot) => slot.name);
    selection.forEach((name) => expect(dimensionNames).toContain(name));
  });
});

/** Literal slot names of a manifest. */
type SlotName<K extends BuiltInWidgetKey> = Manifests[K] extends {
  dataPanel: { config: { inputs: readonly (infer S extends { name: string })[] } };
}
  ? S['name']
  : never;

/** Top-level setting keys a manifest's `settings` schema declares. */
type SettingKey<K extends BuiltInWidgetKey> = Manifests[K] extends {
  dataPanel: { config: { settings: { properties: infer P } } };
}
  ? keyof P
  : never;

/** The public data options type of each built-in type with slots. */
type DataOptionsOf = {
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

/** Slots a type's own `dataOptionsMapping` maps elsewhere; they are not data options keys. */
type MappedSlotName = { kpi: 'target' | 'comparisonValue' };

type UnmappedName<K extends keyof DataOptionsOf> = Exclude<
  SlotName<K> | SettingKey<K>,
  K extends keyof MappedSlotName ? MappedSlotName[K] : never
>;

/** `true` per type whose slot and setting names are keys of its data options; the key otherwise. */
type NamesAreKeys = {
  [K in keyof DataOptionsOf]: [UnmappedName<K>] extends [keyof DataOptionsOf[K]] ? true : K;
};

describe('built-in widget slot names', () => {
  it('are keys of the matching data options type, except the slots a mapping maps', () => {
    expectTypeOf<NamesAreKeys[keyof NamesAreKeys]>().toEqualTypeOf<true>();
    // Guards the check itself: the literal names survive, so the comparison is not vacuous.
    expectTypeOf<SlotName<'line'>>().toEqualTypeOf<'category' | 'value' | 'breakBy'>();
    expectTypeOf<SettingKey<'boxplot'>>().toEqualTypeOf<'boxType' | 'outliersEnabled'>();
    expect(settingKeysOf(configOf('boxplot')?.settings)).toEqual(['boxType', 'outliersEnabled']);
  });

  it('covers every type that has slots', () => {
    const typed: readonly string[] = [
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
    ] satisfies readonly (keyof DataOptionsOf)[];
    KEYS.filter((key) => !typed.includes(key)).forEach((key) => {
      expect(slotsOf(key)).toEqual([]);
    });
  });
});

/**
 * Where the SDK reads member colours today: the Fusion panel whose `format.members` the widget
 * translator turns into `seriesToColorMap`, and the slot that panel becomes.
 */
const MEMBER_COLOUR_READS: readonly {
  readonly key: BuiltInWidgetKey;
  readonly fusionType: FusionWidgetType;
  readonly panel: string;
  readonly slot: string;
}[] = [
  { key: 'line', fusionType: 'chart/line', panel: 'break by', slot: 'breakBy' },
  { key: 'area', fusionType: 'chart/area', panel: 'break by', slot: 'breakBy' },
  { key: 'bar', fusionType: 'chart/bar', panel: 'break by', slot: 'breakBy' },
  { key: 'column', fusionType: 'chart/column', panel: 'break by', slot: 'breakBy' },
  { key: 'polar', fusionType: 'chart/polar', panel: 'break by', slot: 'breakBy' },
  { key: 'pie', fusionType: 'chart/pie', panel: 'categories', slot: 'category' },
  { key: 'funnel', fusionType: 'chart/funnel', panel: 'categories', slot: 'category' },
  { key: 'treemap', fusionType: 'treemap', panel: 'categories', slot: 'category' },
  { key: 'sunburst', fusionType: 'sunburst', panel: 'categories', slot: 'category' },
  { key: 'scatter', fusionType: 'chart/scatter', panel: 'Break By / Color', slot: 'breakByColor' },
  { key: 'sankey', fusionType: 'sankey', panel: 'category', slot: 'category' },
];

/**
 * Types without a Fusion widget type, so no translator read: their break-by colours land in the
 * same `seriesToColorMap` as the cartesian charts' (see the type assertion below).
 */
const MEMBER_COLOURS_WITHOUT_FUSION_TYPE = [
  { key: 'streamgraph', slot: 'breakBy' },
  { key: 'arearange', slot: 'breakBy' },
] as const;

const panelWithMemberColours = (name: string): Panel => ({
  name,
  items: [
    {
      jaql: {
        table: 'Commerce',
        column: 'Gender',
        dim: '[Commerce.Gender]',
        datatype: 'text',
        title: 'Gender',
      },
      format: { members: { Female: { color: '#ff0000', isHandPickedColor: true } } },
    },
  ],
});

describe('canColorMembers', () => {
  it('is set exactly on the slots whose member colours the SDK reads', () => {
    const declared = KEYS.flatMap((key) =>
      slotsOf(key)
        .filter((slot) => slot.canColorMembers)
        .map((slot) => `${key}.${slot.name}`),
    );
    const read = [...MEMBER_COLOUR_READS, ...MEMBER_COLOURS_WITHOUT_FUSION_TYPE].map(
      ({ key, slot }) => `${key}.${slot}`,
    );
    expect([...declared].sort()).toEqual([...read].sort());
  });

  it.each(MEMBER_COLOUR_READS)(
    'matches a translator read: $fusionType "$panel" members → seriesToColorMap',
    ({ fusionType, panel }) => {
      const dataOptions = extractDataOptions(fusionType, [panelWithMemberColours(panel)], {});
      expect(dataOptions).toHaveProperty('seriesToColorMap');
    },
  );

  it('lands in seriesToColorMap for the types without a Fusion widget type', () => {
    expectTypeOf<CartesianChartDataOptions>().toHaveProperty('seriesToColorMap');
    expectTypeOf<RangeChartDataOptions>().toHaveProperty('seriesToColorMap');
    MEMBER_COLOURS_WITHOUT_FUSION_TYPE.forEach(({ key }) => {
      expect(BUILT_IN_WIDGETS[key].fusionType).toBeUndefined();
    });
  });
});
