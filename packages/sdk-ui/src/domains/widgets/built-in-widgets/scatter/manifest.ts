import { DRILLABLE_CHART_ABILITIES } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { defineSlots } from '../../widget-metadata/slot-presets';

/**
 * Manifest of the built-in scatter chart.
 */
export const scatter = defineBuiltInWidget({
  key: 'scatter',
  displayName: 'Scatter Chart',
  description:
    'Plots items by two measures, with optional size and color. Use it for correlations and outliers.',
  widgetType: 'chart',
  chartType: 'scatter',
  fusionType: 'chart/scatter',
  abilities: DRILLABLE_CHART_ABILITIES,
  dataPanel: {
    config: {
      inputs: defineSlots([
        {
          name: 'x',
          type: 'dimension',
          acceptsBoth: { mixed: false },
          maxItems: 1,
          cardinality: 'single',
          canFormat: true,
        },
        {
          name: 'y',
          type: 'measure',
          acceptsBoth: { mixed: false },
          maxItems: 1,
          cardinality: 'single',
          canFormat: true,
        },
        // Fusion shows the point slot once x and y both have an item (and one of them is a
        // measure, which a condition cannot read), or while it has an item.
        {
          name: 'breakByPoint',
          type: 'dimension',
          maxItems: 1,
          cardinality: 'single',
          visibleWhen: {
            any: [
              { slot: 'breakByPoint', minItems: 1 },
              {
                all: [
                  { slot: 'x', minItems: 1 },
                  { slot: 'y', minItems: 1 },
                ],
              },
            ],
          },
        },
        {
          name: 'breakByColor',
          type: 'dimension',
          acceptsBoth: { mixed: false },
          maxItems: 1,
          cardinality: 'single',
          canColor: true,
          coloringModes: ['single', 'range', 'condition'],
          canColorMembers: true,
          // Fusion shows break-by colour and size once x or y has an item, or while they have one.
          visibleWhen: {
            any: [
              { slot: 'breakByColor', minItems: 1 },
              { slot: 'x', minItems: 1 },
              { slot: 'y', minItems: 1 },
            ],
          },
        },
        {
          name: 'size',
          type: 'measure',
          maxItems: 1,
          cardinality: 'single',
          canFormat: true,
          visibleWhen: {
            any: [
              { slot: 'size', minItems: 1 },
              { slot: 'x', minItems: 1 },
              { slot: 'y', minItems: 1 },
            ],
          },
        },
      ] as const),
      constraints: [{ anyOf: ['x', 'y'] }],
    },
  },
  loadingSkeleton: 'scatter',
});
