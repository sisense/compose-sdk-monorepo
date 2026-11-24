import { DEFAULT_PIVOT_TABLE_SIZE } from '@/shared/components/dynamic-size-container/default-sizes';

import { CHART_ABILITIES, withAbilityOverrides } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { defineSlots } from '../../widget-metadata/slot-presets';

/**
 * Manifest of the built-in pivot widget.
 */
export const pivot = defineBuiltInWidget({
  key: 'pivot',
  displayName: 'Pivot',
  description: 'Summarizes measures by row and column dimensions, with subtotals and grand totals.',
  widgetType: 'pivot',
  fusionType: 'pivot2',
  fusionTypeAliases: ['pivot'],
  abilities: withAbilityOverrides(CHART_ABILITIES, {
    interactions: ['dataPointClick', 'dataPointContextMenu'],
    drilldown: true,
    // Already a table.
    tableView: false,
    // The pivot renderer reports no readiness signal of its own.
    signalsReady: false,
    layout: { autoHeight: true, defaultSize: DEFAULT_PIVOT_TABLE_SIZE },
  }),
  dataPanel: {
    config: {
      // In the order of the Fusion pivot data panel.
      inputs: defineSlots([
        { name: 'rows', type: 'dimension', maxItems: 20, canSort: true },
        {
          name: 'values',
          type: 'measure',
          maxItems: 20,
          canFormat: true,
          canColor: true,
          coloringModes: ['single', 'condition'],
          itemCapabilities: ['dataBars'],
        },
        { name: 'columns', type: 'dimension', maxItems: 3, canSort: true },
      ] as const),
      settings: {
        type: 'object',
        properties: {
          grandTotals: {
            type: 'object',
            properties: {
              rows: { type: 'boolean' },
              columns: { type: 'boolean' },
            },
          },
        },
      },
      // A pivot cell is identified by its row and column path; `values` carries measures.
      selection: ['rows', 'columns'],
      selectionMode: 'identifyingPath',
    },
  },
  loadingSkeleton: 'pivot',
});
