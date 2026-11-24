import { DRILLABLE_CHART_ABILITIES } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { defineSlots } from '../../widget-metadata/slot-presets';
import { TREEMAP_STYLE_DEFAULTS } from './style-defaults';

/**
 * Manifest of the built-in treemap chart.
 */
export const treemap = defineBuiltInWidget({
  key: 'treemap',
  displayName: 'Treemap',
  description:
    'Shows a hierarchy as nested rectangles sized by a measure. Use it for part-to-whole across many categories.',
  widgetType: 'chart',
  chartType: 'treemap',
  fusionType: 'treemap',
  abilities: DRILLABLE_CHART_ABILITIES,
  dataPanel: {
    config: {
      inputs: defineSlots([
        {
          name: 'category',
          type: 'dimension',
          minItems: 1,
          maxItems: 3,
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
  styleOptions: { defaults: TREEMAP_STYLE_DEFAULTS },
  loadingSkeleton: 'treemap',
});
