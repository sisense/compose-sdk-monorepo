import { DRILLABLE_CHART_ABILITIES } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { defineSlots } from '../../widget-metadata/slot-presets';

/**
 * Manifest of the built-in polar chart.
 */
export const polar = defineBuiltInWidget({
  key: 'polar',
  displayName: 'Polar Chart',
  description:
    'Plots measures around a circle, one axis per category. Use it to compare a few categories across measures.',
  widgetType: 'chart',
  chartType: 'polar',
  fusionType: 'chart/polar',
  abilities: DRILLABLE_CHART_ABILITIES,
  dataPanel: {
    config: {
      inputs: defineSlots([
        {
          name: 'category',
          type: 'dimension',
          minItems: 1,
          maxItems: 1,
          canSort: true,
          itemCapabilities: ['continuous'],
        },
        {
          name: 'value',
          type: 'measure',
          minItems: 1,
          canSort: true,
          // Fusion sorts by one value at most.
          maxSortedItems: 1,
          canFormat: true,
          canColor: true,
          coloringModes: ['single'],
          itemCapabilities: ['nullAsZero'],
        },
        // Fusion shows the break-by only while there are fewer than two values.
        {
          name: 'breakBy',
          type: 'dimension',
          maxItems: 1,
          canColorMembers: true,
          visibleWhen: { not: { slot: 'value', minItems: 2 } },
        },
      ] as const),
      selection: ['category'],
    },
  },
  loadingSkeleton: 'polar',
});
