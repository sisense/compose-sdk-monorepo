import { DRILLABLE_CHART_ABILITIES } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { defineSlots } from '../../widget-metadata/slot-presets';

/**
 * Manifest of the built-in box plot chart.
 */
export const boxplot = defineBuiltInWidget({
  key: 'boxplot',
  displayName: 'Box & Whisker Plot',
  description: 'Shows the spread of values per category: median, quartiles, whiskers and outliers.',
  widgetType: 'chart',
  chartType: 'boxplot',
  fusionType: 'chart/boxplot',
  abilities: DRILLABLE_CHART_ABILITIES,
  dataPanel: {
    config: {
      inputs: defineSlots([
        { name: 'category', type: 'dimension', maxItems: 1, canSort: true },
        // A numeric attribute, not a measure: the box metrics are computed from its raw values.
        {
          name: 'value',
          type: 'dimension',
          minItems: 1,
          maxItems: 1,
          dataTypes: ['numeric'],
          canFormat: true,
        },
      ] as const),
      settings: {
        type: 'object',
        properties: {
          boxType: { enum: ['iqr', 'extremums', 'standardDeviation'] },
          outliersEnabled: { type: 'boolean' },
        },
      },
    },
  },
  loadingSkeleton: 'boxplot',
});
