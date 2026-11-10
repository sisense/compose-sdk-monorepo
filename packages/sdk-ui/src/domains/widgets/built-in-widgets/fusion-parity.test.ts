import { extractDataOptions } from '@/domains/widgets/components/widget-by-id/translate-widget-data-options';
import { extractWidgetSettings } from '@/domains/widgets/components/widget-by-id/translate-widget-settings';
import type { Panel } from '@/domains/widgets/components/widget-by-id/types';

import { type ConditionContext, isDataPanelInputVisible } from '../widget-metadata/condition';
import type { DataPanelInput } from '../widget-metadata/types';
import {
  FUSION_KPI_PANELS,
  FUSION_KPI_SELECTION,
  FUSION_KPI_SUBTYPES,
  FUSION_SANKEY_PANELS,
  type FusionKpiSubtype,
  type FusionPanelFixture,
  SDK_KPI_DELIBERATE_DIFFERENCES,
} from './__test-helpers__/fusion-kpi-sankey-panels';
import { BUILT_IN_WIDGETS } from './index';

/** Saved Fusion KPI panels with only a value: the comparison panels are empty. */
const KPI_PANELS_WITH_A_VALUE: Panel[] = [
  {
    name: 'value',
    items: [
      {
        jaql: {
          table: 'Commerce',
          column: 'Revenue',
          dim: '[Commerce.Revenue]',
          datatype: 'numeric',
          agg: 'sum',
          title: 'Revenue',
        },
      },
    ],
  },
  { name: 'category', items: [] },
  { name: 'target', items: [] },
  { name: 'comparisonValue', items: [] },
];

/**
 * The condition context of a saved Fusion KPI widget of a subtype, built the way a host builds it:
 * through the SDK's widget translation, which reads the settings from where the widget saves them.
 */
const kpiWidgetContext = (subtype: FusionKpiSubtype): ConditionContext => {
  const widget = { type: 'kpi', subtype, style: {} } as const;
  return {
    chartType: 'kpi',
    settings: extractWidgetSettings(widget),
    dataOptions: extractDataOptions(
      'kpi',
      KPI_PANELS_WITH_A_VALUE,
      widget.style,
      undefined,
      subtype,
    ),
    slotItemCounts: Object.fromEntries(
      KPI_PANELS_WITH_A_VALUE.map(({ name, items }) => [name, items.length]),
    ),
  };
};

/**
 * The panel the Fusion data panel builder makes of an SDK slot, per the agreed mapping:
 * `canColorMembers` becomes panel type `'series'`, `displayName` the title, `coloringModes` (default
 * `['single']`) the colouring types, with `'single'` named `'color'`.
 */
const toFusionPanel = (slot: DataPanelInput, subtypes: readonly FusionKpiSubtype[]) => {
  const visibleFor = subtypes.filter((subtype) =>
    isDataPanelInputVisible(slot, kpiWidgetContext(subtype)),
  );
  return {
    name: slot.name,
    type: slot.canColorMembers ? 'series' : slot.type,
    ...(slot.displayName !== undefined && { title: slot.displayName }),
    ...(slot.maxItems !== undefined && { maxItems: slot.maxItems }),
    ...(slot.canColor && {
      colorTypes: (slot.coloringModes ?? ['single']).map((mode) =>
        mode === 'single' ? 'color' : mode,
      ),
    }),
    ...(slot.allowDimensionColor && { allowDimensionColor: true }),
    visibleFor: visibleFor.length === subtypes.length ? 'always' : visibleFor,
  };
};

const sdkPanels = (key: 'kpi' | 'sankey', subtypes: readonly FusionKpiSubtype[]) =>
  BUILT_IN_WIDGETS[key].dataPanel.config.inputs.map((slot) => toFusionPanel(slot, subtypes));

describe('parity with the Fusion data panels', () => {
  it.each<[string, 'kpi' | 'sankey', readonly FusionPanelFixture[], readonly FusionKpiSubtype[]]>([
    ['kpi', 'kpi', FUSION_KPI_PANELS, FUSION_KPI_SUBTYPES],
    ['sankey', 'sankey', FUSION_SANKEY_PANELS, []],
  ])('%s slots have the same names, order and panel types', (_, key, fixture, subtypes) => {
    const panels = sdkPanels(key, subtypes);
    expect(panels.map(({ name, type }) => [name, type])).toEqual(
      fixture.map(({ name, type }) => [name, type]),
    );
  });

  it('kpi slots have the same titles, limits, colouring and subtype visibility', () => {
    expect(sdkPanels('kpi', FUSION_KPI_SUBTYPES)).toEqual(FUSION_KPI_PANELS);
  });

  it('kpi selection differs from Fusion on purpose: a KPI emits no selections', () => {
    const { selection } = BUILT_IN_WIDGETS.kpi.dataPanel.config;
    expect(selection).toEqual(SDK_KPI_DELIBERATE_DIFFERENCES.selection);
    expect(selection).not.toEqual(FUSION_KPI_SELECTION);
    // The same fact as the KPI's abilities: dashboard selections always filter it.
    expect(BUILT_IN_WIDGETS.kpi.abilities.highlights).toBe(false);
  });

  it('sankey slots have the same titles, limits, colouring and member colours', () => {
    expect(sdkPanels('sankey', [])).toEqual(FUSION_SANKEY_PANELS);
  });
});
