import { DEFAULT_INDICATOR_SIZE } from '@/shared/components/dynamic-size-container/default-sizes';

import {
  CHART_ABILITIES,
  CLICK_ONLY_INTERACTIONS,
  withAbilityOverrides,
} from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { defineSlots } from '../../widget-metadata/slot-presets';

/**
 * Manifest of the built-in indicator chart.
 */
export const indicator = defineBuiltInWidget({
  key: 'indicator',
  displayName: 'Indicator',
  description: 'Shows one key value, optionally against a secondary value, as a number or a gauge.',
  widgetType: 'chart',
  chartType: 'indicator',
  fusionType: 'indicator',
  abilities: withAbilityOverrides(CHART_ABILITIES, {
    interactions: CLICK_ONLY_INTERACTIONS,
    // No selectable attributes: dashboard selections always filter it.
    highlights: false,
    tableView: false,
    layout: { defaultSize: DEFAULT_INDICATOR_SIZE },
  }),
  dataPanel: {
    config: {
      inputs: defineSlots([
        {
          name: 'value',
          type: 'measure',
          maxItems: 1,
          canFormat: true,
          canColor: true,
          coloringModes: ['single', 'condition'],
        },
        { name: 'secondary', type: 'measure', maxItems: 1, canFormat: true },
        {
          name: 'min',
          type: 'measure',
          maxItems: 1,
          canFormat: true,
          // Fusion fills the gauge range on its own and masks the panel title.
          autoPopulated: true,
          visibleWhen: { path: 'styleOptions.subtype', equals: 'indicator/gauge' },
        },
        {
          name: 'max',
          type: 'measure',
          maxItems: 1,
          canFormat: true,
          // Fusion fills the gauge range on its own and masks the panel title.
          autoPopulated: true,
          visibleWhen: { path: 'styleOptions.subtype', equals: 'indicator/gauge' },
        },
      ] as const),
    },
  },
  loadingSkeleton: 'kpi',
});
