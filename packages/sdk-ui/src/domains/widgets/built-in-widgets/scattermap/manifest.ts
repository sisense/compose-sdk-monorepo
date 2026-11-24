import {
  CHART_ABILITIES,
  CLICK_ONLY_INTERACTIONS,
  withAbilityOverrides,
} from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { defineSlots } from '../../widget-metadata/slot-presets';

/**
 * Manifest of the built-in scatter map chart.
 */
export const scattermap = defineBuiltInWidget({
  key: 'scattermap',
  displayName: 'Scatter Map',
  description:
    'Places measures as markers on a map by location. Use it for values tied to cities or coordinates.',
  widgetType: 'chart',
  chartType: 'scattermap',
  fusionType: 'map/scatter',
  abilities: withAbilityOverrides(CHART_ABILITIES, {
    interactions: CLICK_ONLY_INTERACTIONS,
    // No chart builder: the renderer reports no paint, so the chart's `onReady` never fires.
    signalsReady: false,
  }),
  dataPanel: {
    config: {
      // In the order of the Fusion scatter map data panel. `colorBy` is the data options key of
      // Fusion's `color` panel, which the widget translation reads.
      inputs: defineSlots([
        { name: 'geo', type: 'dimension', minItems: 1, maxItems: 10 },
        {
          name: 'colorBy',
          type: 'measure',
          maxItems: 1,
          cardinality: 'single',
          canFormat: true,
          canColor: true,
          coloringModes: ['single', 'range', 'condition'],
        },
        { name: 'size', type: 'measure', maxItems: 1, cardinality: 'single', canFormat: true },
        {
          name: 'details',
          type: 'dimension',
          acceptsBoth: { mixed: false },
          maxItems: 1,
          cardinality: 'single',
        },
      ] as const),
      // Fusion selects by location only: `details` does not drive selection.
      selection: ['geo'],
    },
  },
  loadingSkeleton: 'scattermap',
});
