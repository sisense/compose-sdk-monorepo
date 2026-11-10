import { createAttribute, measureFactory } from '@sisense/sdk-data';

import { extractDataOptions } from '@/domains/widgets/components/widget-by-id/translate-widget-data-options';
import { extractWidgetSettings } from '@/domains/widgets/components/widget-by-id/translate-widget-settings';
import type { Panel, PanelItem, WidgetDto } from '@/domains/widgets/components/widget-by-id/types';

import { type ConditionContext, isDataPanelInputVisible } from '../../widget-metadata/condition';
import type { WidgetSlotItems } from '../../widget-metadata/types';
import { kpiDataOptionsMapping as mapping } from './data-options-mapping';
import { kpi } from './manifest';

/**
 * The comparisonValue slot is shown by the `comparison.type` setting. These tests build the
 * condition's context the way each host does, with a comparison type chosen and the slot empty:
 * the state in which the slot must be shown so that it can be filled.
 */

const comparisonValueSlot = kpi.dataPanel.config.inputs[3];

const revenue = measureFactory.sum(createAttribute({ name: 'Revenue', expression: '[C.Revenue]' }));
const cost = measureFactory.sum(createAttribute({ name: 'Cost', expression: '[C.Cost]' }));

const slotItemCounts = (slots: WidgetSlotItems): Readonly<Record<string, number>> =>
  Object.fromEntries(Object.entries(slots).map(([name, items]) => [name, items.length]));

/** The context an editor builds from its draft: the draft's settings and the mapped options. */
const draftContext = (draft: {
  readonly slots: WidgetSlotItems;
  readonly settings: object;
}): ConditionContext => ({
  chartType: 'kpi',
  settings: draft.settings,
  dataOptions: mapping.toDataOptions(draft),
  slotItemCounts: slotItemCounts(draft.slots),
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

/** A saved kpi widget with a value and every other panel empty, the comparisonValue panel too. */
const kpiWidget = (
  subtype: string,
): Pick<WidgetDto, 'type' | 'subtype' | 'style'> & {
  readonly panels: Panel[];
} => ({
  type: 'kpi',
  subtype,
  style: {},
  panels: [
    { name: 'value', items: [measureItem('Revenue')] },
    { name: 'category', items: [] },
    { name: 'target', items: [] },
    { name: 'comparisonValue', items: [] },
  ],
});

/** The context a host builds for a saved widget, through the SDK's widget translation. */
const savedWidgetContext = (subtype: string): ConditionContext => {
  const widget = kpiWidget(subtype);
  return {
    chartType: 'kpi',
    settings: extractWidgetSettings(widget),
    dataOptions: extractDataOptions('kpi', widget.panels, widget.style, undefined, subtype),
    slotItemCounts: Object.fromEntries(
      widget.panels.map(({ name, items }) => [name, items.length]),
    ),
  };
};

describe('kpi comparisonValue visibility', () => {
  describe('through the editor draft (settings of the mapping)', () => {
    it.each(['delta', 'value', 'target'] as const)(
      'is shown for %s with the slot empty',
      (type) => {
        const draft = {
          slots: { value: [revenue], category: [], target: [], comparisonValue: [] },
          settings: { comparison: { type } },
        };
        const context = draftContext(draft);
        // The mode's data option does not exist yet: only the setting says which mode is chosen.
        expect(context.dataOptions).toHaveProperty('comparison', undefined);
        expect(isDataPanelInputVisible(comparisonValueSlot, context)).toBe(true);
      },
    );

    it('stays shown when the user clears the slot of a saved comparison', () => {
      const draft = mapping.fromDataOptions({
        value: revenue,
        comparison: { type: 'delta', value: cost },
      });
      const cleared = { ...draft, slots: { ...draft.slots, comparisonValue: [] } };
      expect(isDataPanelInputVisible(comparisonValueSlot, draftContext(cleared))).toBe(true);
    });

    it('is hidden for previous-period and without a comparison', () => {
      const slots = { value: [revenue], category: [], target: [], comparisonValue: [] };
      expect(
        isDataPanelInputVisible(
          comparisonValueSlot,
          draftContext({ slots, settings: { comparison: { type: 'previous-period' } } }),
        ),
      ).toBe(false);
      expect(
        isDataPanelInputVisible(comparisonValueSlot, draftContext({ slots, settings: {} })),
      ).toBe(false);
    });
  });

  describe('through a saved widget (settings of the widget translation)', () => {
    it.each(['kpi/trend', 'kpi/value', 'kpi/goal'])(
      'is shown for %s with an empty comparisonValue panel',
      (subtype) => {
        const context = savedWidgetContext(subtype);
        expect(context.dataOptions).not.toHaveProperty('comparison');
        expect(isDataPanelInputVisible(comparisonValueSlot, context)).toBe(true);
      },
    );

    it.each(['kpi/previous-period', 'kpi/standard'])('is hidden for %s', (subtype) => {
      expect(isDataPanelInputVisible(comparisonValueSlot, savedWidgetContext(subtype))).toBe(false);
    });
  });
});
