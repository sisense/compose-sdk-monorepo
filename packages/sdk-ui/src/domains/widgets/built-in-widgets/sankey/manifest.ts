import { DRILLABLE_CHART_ABILITIES } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { defineSlots } from '../../widget-metadata/slot-presets';
import { SANKEY_STYLE_DEFAULTS } from './style-defaults';

/**
 * Manifest of the built-in sankey chart.
 */
export const sankey = defineBuiltInWidget({
  key: 'sankey',
  displayName: 'Sankey',
  description:
    'Shows flows between nodes as links sized by a measure. Use it for movement from sources to targets.',
  widgetType: 'chart',
  chartType: 'sankey',
  fusionType: 'sankey',
  abilities: DRILLABLE_CHART_ABILITIES,
  dataPanel: {
    config: {
      // The slots of the Fusion sankey data panel, in its order.
      inputs: defineSlots([
        {
          name: 'category',
          displayName: 'Nodes',
          type: 'dimension',
          minItems: 2,
          canSort: true,
          canColor: true,
          coloringModes: ['single'],
          canColorMembers: true,
        },
        // Keep the name `value`: Fusion finds the measure of a sankey widget by this name.
        {
          name: 'value',
          displayName: 'Value',
          type: 'measure',
          minItems: 1,
          maxItems: 1,
          cardinality: 'single',
          canFormat: true,
        },
      ] as const),
      selection: ['category'],
    },
  },
  styleOptions: { defaults: SANKEY_STYLE_DEFAULTS },
  loadingSkeleton: 'sankey',
});
