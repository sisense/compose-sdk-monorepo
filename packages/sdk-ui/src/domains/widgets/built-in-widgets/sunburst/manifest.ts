import { DRILLABLE_CHART_ABILITIES } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { defineSlots } from '../../widget-metadata/slot-presets';
import { SUNBURST_STYLE_DEFAULTS } from './style-defaults';

/**
 * Manifest of the built-in sunburst chart.
 */
export const sunburst = defineBuiltInWidget({
  key: 'sunburst',
  displayName: 'Sunburst',
  description:
    'Shows a hierarchy as rings sized by a measure. Use it for part-to-whole across levels.',
  widgetType: 'chart',
  chartType: 'sunburst',
  fusionType: 'sunburst',
  abilities: DRILLABLE_CHART_ABILITIES,
  dataPanel: {
    config: {
      inputs: defineSlots([
        {
          name: 'category',
          type: 'dimension',
          minItems: 1,
          maxItems: 6,
          canSort: true,
          canColorMembers: true,
        },
        { name: 'value', type: 'measure', minItems: 1, maxItems: 1, canFormat: true },
      ] as const),
      // The category slot holds the levels of one hierarchy: the clicked level selects.
      selection: ['category'],
      selectionMode: 'hierarchyLevel',
    },
  },
  styleOptions: { defaults: SUNBURST_STYLE_DEFAULTS },
  loadingSkeleton: 'sunburst',
});
