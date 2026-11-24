import {
  DRILLABLE_CHART_ABILITIES,
  withAbilityOverrides,
} from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { defineSlots } from '../../widget-metadata/slot-presets';

/**
 * Manifest of the built-in area range chart. It has no Fusion widget DTO type.
 */
export const arearange = defineBuiltInWidget({
  key: 'arearange',
  displayName: 'Area Range Chart',
  description:
    'Shows a band between a lower and an upper value over time, such as a minimum and a maximum.',
  widgetType: 'chart',
  chartType: 'arearange',
  fusionType: undefined,
  abilities: withAbilityOverrides(DRILLABLE_CHART_ABILITIES, {
    // No chart builder: the renderer reports no paint, so the chart's `onReady` never fires.
    signalsReady: false,
  }),
  dataPanel: {
    config: {
      inputs: defineSlots([
        { name: 'category', type: 'dimension', minItems: 1, maxItems: 2, canSort: true },
        {
          name: 'value',
          type: 'measure',
          minItems: 1,
          allowRange: true,
          canFormat: true,
          canColor: true,
        },
        { name: 'breakBy', type: 'dimension', maxItems: 1, canColorMembers: true },
      ] as const),
      selection: ['category'],
    },
  },
  loadingSkeleton: 'area',
});
