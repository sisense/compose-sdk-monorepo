import { DEFAULT_TABLE_SIZE } from '@/shared/components/dynamic-size-container/default-sizes';

import { CHART_ABILITIES, withAbilityOverrides } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { defineSlots } from '../../widget-metadata/slot-presets';

/**
 * Manifest of the built-in table chart.
 */
export const table = defineBuiltInWidget({
  key: 'table',
  displayName: 'Table',
  description: 'Lists data in rows and columns. Use it for detailed records or exact values.',
  widgetType: 'chart',
  chartType: 'table',
  fusionType: 'tablewidget',
  fusionTypeAliases: ['tablewidgetagg'],
  abilities: withAbilityOverrides(CHART_ABILITIES, {
    // The table renderer emits no data-point events and never renders highlights.
    interactions: [],
    highlights: false,
    // Already a table.
    tableView: false,
    // No chart builder: the renderer reports no paint, so the chart's `onReady` never fires.
    signalsReady: false,
    layout: { autoHeight: true, defaultSize: DEFAULT_TABLE_SIZE },
  }),
  dataPanel: {
    config: {
      inputs: defineSlots([
        {
          name: 'columns',
          type: 'dimension',
          acceptsBoth: { mixed: true },
          minItems: 1,
          maxItems: 100,
          canSort: true,
          maxSortedItems: 1,
          canFormat: true,
        },
      ] as const),
      // A table emits no selections: dashboard selections always filter it.
      selection: [],
    },
  },
  loadingSkeleton: 'table',
});
