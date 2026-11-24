import { CHART_ABILITIES } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { defineSlots } from '../../widget-metadata/slot-presets';

/**
 * Manifest of the built-in calendar heatmap chart.
 */
export const calendarHeatmap = defineBuiltInWidget({
  key: 'calendar-heatmap',
  displayName: 'Calendar Heatmap',
  description:
    'Colors the days of a calendar by a measure. Use it for daily patterns over weeks and months.',
  widgetType: 'chart',
  chartType: 'calendar-heatmap',
  fusionType: 'heatmap',
  abilities: CHART_ABILITIES,
  dataPanel: {
    config: {
      inputs: defineSlots([
        {
          name: 'date',
          type: 'dimension',
          minItems: 1,
          maxItems: 1,
          cardinality: 'single',
          dataTypes: ['datetime'],
        },
        {
          name: 'value',
          type: 'measure',
          minItems: 1,
          maxItems: 1,
          cardinality: 'single',
          canFormat: true,
          canColor: true,
          coloringModes: ['range', 'condition'],
        },
      ] as const),
      selection: ['date'],
    },
  },
  loadingSkeleton: 'calendar',
});
