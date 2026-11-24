import { DRILLABLE_CHART_ABILITIES } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { defineSlots } from '../../widget-metadata/slot-presets';
import { STREAMGRAPH_STYLE_DEFAULTS } from './style-defaults';

/**
 * Manifest of the built-in streamgraph chart. It has no Fusion widget DTO type.
 */
export const streamgraph = defineBuiltInWidget({
  key: 'streamgraph',
  displayName: 'Streamgraph Chart',
  description:
    'Shows how parts of a total change over time as flowing layers. Use it for shifts in composition.',
  widgetType: 'chart',
  chartType: 'streamgraph',
  fusionType: undefined,
  abilities: DRILLABLE_CHART_ABILITIES,
  dataPanel: {
    config: {
      inputs: defineSlots([
        {
          name: 'category',
          type: 'dimension',
          minItems: 1,
          maxItems: 2,
          canSort: true,
          itemCapabilities: ['continuous'],
        },
        {
          name: 'value',
          type: 'measure',
          minItems: 1,
          maxItems: 50,
          canSort: true,
          canFormat: true,
          canColor: true,
          coloringModes: ['single', 'range', 'condition'],
          itemCapabilities: ['nullAsZero'],
        },
        { name: 'breakBy', type: 'dimension', maxItems: 1, canColorMembers: true },
      ] as const),
      selection: ['category'],
    },
  },
  styleOptions: { defaults: STREAMGRAPH_STYLE_DEFAULTS },
  loadingSkeleton: 'area',
});
