import { createAttribute, measureFactory } from '@sisense/sdk-data';

import { extractDataOptions } from '@/domains/widgets/components/widget-by-id/translate-widget-data-options';
import type { Panel, PanelItem } from '@/domains/widgets/components/widget-by-id/types';
import type { KpiChartDataOptions } from '@/types';

import { isDataPanelInputVisible } from '../../widget-metadata/condition';
import {
  FUSION_KPI_PANELS,
  FUSION_KPI_SUBTYPE_COMPARISON_TYPES,
  FUSION_KPI_SUBTYPES,
} from '../__test-helpers__/fusion-kpi-sankey-panels';
import { KPI_COMPARISON_TYPES, kpiDataOptionsMapping as mapping } from './data-options-mapping';
import { kpi } from './manifest';

const revenue = measureFactory.sum(createAttribute({ name: 'Revenue', expression: '[C.Revenue]' }));
const cost = measureFactory.sum(createAttribute({ name: 'Cost', expression: '[C.Cost]' }));
const months = createAttribute({ name: 'Months', expression: '[C.Date (Months)]' });

describe('kpiDataOptionsMapping', () => {
  it.each<[string, KpiChartDataOptions]>([
    [
      'previous-period',
      { value: revenue, category: months, comparison: { type: 'previous-period' } },
    ],
    ['delta', { value: revenue, comparison: { type: 'delta', value: cost } }],
    ['value', { value: revenue, comparison: { type: 'value', value: cost } }],
    ['target with a measure', { value: revenue, comparison: { type: 'target', target: cost } }],
    ['target with a number', { value: revenue, comparison: { type: 'target', target: 250000 } }],
    ['no comparison, total value mode', { value: revenue, category: months, valueMode: 'total' }],
  ])('round-trips %s', (_, dataOptions) => {
    // Data options → slots and settings → the same data options, and back again.
    const { slots, settings } = mapping.fromDataOptions(dataOptions);
    expect(mapping.toDataOptions({ slots, settings })).toEqual(dataOptions);
    expect(mapping.fromDataOptions(mapping.toDataOptions({ slots, settings }))).toEqual({
      slots,
      settings,
    });
  });

  it('puts every baseline in the comparisonValue slot and the type in the settings', () => {
    expect(
      mapping.fromDataOptions({ value: revenue, comparison: { type: 'target', target: 10 } }),
    ).toEqual({
      slots: { value: [revenue], category: [], target: [], comparisonValue: [10] },
      settings: { comparison: { type: 'target' } },
    });
  });

  it('keeps the measure when the comparison type changes', () => {
    const { slots } = mapping.fromDataOptions({
      value: revenue,
      comparison: { type: 'delta', value: cost },
    });
    expect(
      mapping.toDataOptions({ slots, settings: { comparison: { type: 'target' } } }),
    ).toMatchObject({ comparison: { type: 'target', target: cost } });
  });

  it('returns every owned key, with no comparison for a type without its baseline', () => {
    expect(
      mapping.toDataOptions({
        slots: { value: [revenue] },
        settings: { comparison: { type: 'delta' } },
      }),
    ).toStrictEqual({
      value: revenue,
      category: undefined,
      valueMode: undefined,
      comparison: undefined,
    });
  });

  it('never maps a fixed number to a delta or value comparison', () => {
    ['delta', 'value'].forEach((type) => {
      expect(
        mapping.toDataOptions({
          slots: { value: [revenue], comparisonValue: [5] },
          settings: { comparison: { type } },
        }),
      ).toHaveProperty('comparison', undefined);
    });
  });

  it('ignores the legacy target slot and unknown settings', () => {
    expect(
      mapping.toDataOptions({
        slots: { value: [revenue], target: [cost] },
        settings: { comparison: { type: 'unknown' }, valueMode: 'average' },
      }),
    ).toStrictEqual({
      value: revenue,
      category: undefined,
      valueMode: undefined,
      comparison: undefined,
    });
  });

  it('round-trips when the editor overlays the output on the previous data options', () => {
    const previous = { value: revenue, comparison: { type: 'delta', value: cost }, extra: 1 };
    expect({ ...previous, ...mapping.toDataOptions(mapping.fromDataOptions(previous)) }).toEqual(
      previous,
    );
  });

  it('owns the keys the manifest declares: the mapped slots and the settings schema', () => {
    expect(kpi.dataOptionsMapping).toBe(mapping);
    expect(Object.keys(kpi.dataPanel.config.settings.properties)).toEqual([
      'valueMode',
      'comparison',
    ]);
    // A copy of the constant, not the constant itself: a JSON Schema `enum` is a mutable array.
    expect(kpi.dataPanel.config.settings.properties.comparison.properties.type.enum).toEqual([
      ...KPI_COMPARISON_TYPES,
    ]);
  });
});

const measureItem = (column: string): PanelItem => ({
  jaql: {
    table: 'Commerce',
    column,
    dim: `[Commerce.${column}]`,
    datatype: 'numeric',
    agg: 'sum',
    title: column,
  },
});

/** Fusion KPI panels with every slot filled; the goal measure mirrored into `target`. */
const kpiPanels = (subtype: string): Panel[] => [
  { name: 'value', items: [measureItem('Revenue')] },
  { name: 'category', items: [] },
  { name: 'target', items: subtype === 'kpi/goal' ? [measureItem('Cost')] : [] },
  { name: 'comparisonValue', items: [measureItem('Cost')] },
];

describe('kpiDataOptionsMapping and the widget translator', () => {
  it.each(FUSION_KPI_SUBTYPES)('agree on the comparison of a %s widget', (subtype) => {
    const dataOptions = extractDataOptions('kpi', kpiPanels(subtype), {}, undefined, subtype);
    const expectedType = FUSION_KPI_SUBTYPE_COMPARISON_TYPES[subtype];
    // The translator's subtype ↔ comparison type table is the fixtures' table.
    expect(Reflect.get(Reflect.get(dataOptions, 'comparison') ?? {}, 'type')).toBe(expectedType);

    const { slots, settings } = mapping.fromDataOptions(dataOptions);
    expect(settings).toEqual(expectedType ? { comparison: { type: expectedType } } : {});
    // The mapping turns the translated options back into the same options.
    expect(mapping.toDataOptions({ slots, settings })).toEqual(dataOptions);
    // A baseline lands in comparisonValue exactly when the slot is shown for the subtype.
    const comparisonValue = kpi.dataPanel.config.inputs[3];
    const shown = isDataPanelInputVisible(comparisonValue, {
      chartType: 'kpi',
      settings,
      dataOptions: mapping.toDataOptions({ slots, settings }),
    });
    expect(slots.comparisonValue.length > 0).toBe(shown);
    const { visibleFor } = FUSION_KPI_PANELS[3];
    expect(visibleFor !== 'always' && visibleFor.includes(subtype)).toBe(shown);
  });
});
