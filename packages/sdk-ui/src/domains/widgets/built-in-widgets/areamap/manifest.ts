import {
  CHART_ABILITIES,
  CLICK_ONLY_INTERACTIONS,
  withAbilityOverrides,
} from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { defineSlots } from '../../widget-metadata/slot-presets';

/**
 * Manifest of the built-in area map chart.
 */
export const areamap = defineBuiltInWidget({
  key: 'areamap',
  displayName: 'Area Map',
  description: 'Colors countries or states by a measure. Use it for regional comparisons.',
  widgetType: 'chart',
  chartType: 'areamap',
  fusionType: 'map/area',
  abilities: withAbilityOverrides(CHART_ABILITIES, { interactions: CLICK_ONLY_INTERACTIONS }),
  dataPanel: {
    config: {
      inputs: defineSlots([
        { name: 'geo', type: 'dimension', minItems: 1, maxItems: 1 },
        // `color` is reserved for plugins only; it is the areamap's own native panel name.
        {
          name: 'color',
          type: 'measure',
          maxItems: 1,
          // `AreamapChartDataOptions.color` is an optional one-item tuple: the body reads
          // `color[0]` whenever the key holds a value, so a cleared slot gives no value.
          cardinality: 'optional-tuple',
          canFormat: true,
          canColor: true,
          coloringModes: ['single', 'range', 'condition'],
        },
      ] as const),
      selection: ['geo'],
    },
  },
  loadingSkeleton: 'areamap',
});
