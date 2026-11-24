import { CHART_ABILITIES, withAbilityOverrides } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { defineSlots, NEVER_VISIBLE } from '../../widget-metadata/slot-presets';
import {
  KPI_COMPARISON_TYPES,
  KPI_COMPARISON_TYPES_WITH_VALUE,
  KPI_VALUE_MODES,
  kpiDataOptionsMapping,
} from './data-options-mapping';
import { KPI_STYLE_DEFAULTS } from './style-defaults';

/**
 * Manifest of the built-in KPI chart.
 */
export const kpi = defineBuiltInWidget({
  key: 'kpi',
  displayName: 'KPI',
  description:
    'Shows one key value with an optional comparison and sparkline. Use it for headline metrics.',
  widgetType: 'chart',
  chartType: 'kpi',
  fusionType: 'kpi',
  abilities: withAbilityOverrides(CHART_ABILITIES, {
    interactions: ['dataPointClick', 'dataPointContextMenu'],
    // No selectable attributes: dashboard selections always filter it.
    highlights: false,
    tableView: false,
  }),
  dataPanel: {
    config: {
      // The slots of the Fusion KPI data panel, in its order. The legacy `target` slot keeps its
      // place (index 2) in that order.
      inputs: defineSlots([
        {
          name: 'value',
          displayName: 'Value',
          type: 'measure',
          minItems: 1,
          maxItems: 1,
          cardinality: 'single',
          canFormat: true,
          canColor: true,
          coloringModes: ['single', 'condition'],
          // Draws the sparkline's missing buckets as zero (`treatNullDataAsZeros`). The headline
          // and its comparison are unaffected.
          itemCapabilities: ['nullAsZero'],
        },
        {
          name: 'category',
          displayName: 'Category (Sparkline)',
          type: 'dimension',
          maxItems: 1,
          cardinality: 'single',
          canColor: true,
          coloringModes: ['single'],
          allowDimensionColor: true,
        },
        // Legacy: never shown and mapped to nothing; kept for the positions of the slots after it.
        {
          name: 'target',
          type: 'measure',
          maxItems: 1,
          cardinality: 'single',
          visibleWhen: NEVER_VISIBLE,
        },
        // The baseline of every comparison type that has one. No display name: the Fusion data
        // panel labels it by its name. Visible by the `comparison.type` setting, not by the
        // `comparison` data option, which exists only once this slot is filled.
        {
          name: 'comparisonValue',
          type: 'measure',
          maxItems: 1,
          cardinality: 'single',
          acceptsConstant: true,
          canFormat: true,
          visibleWhen: { path: 'settings.comparison.type', in: KPI_COMPARISON_TYPES_WITH_VALUE },
        },
      ] as const),
      settings: {
        type: 'object',
        properties: {
          valueMode: { enum: [...KPI_VALUE_MODES] },
          comparison: {
            type: 'object',
            properties: { type: { enum: [...KPI_COMPARISON_TYPES] } },
          },
        },
      },
      // A KPI emits no selections, which matches its `highlights: false` ability: dashboard
      // selections always filter it. A deliberate difference from Fusion, whose default is every
      // dimension panel (`category`).
      selection: [],
    },
  },
  dataOptionsMapping: kpiDataOptionsMapping,
  styleOptions: { defaults: KPI_STYLE_DEFAULTS },
  loadingSkeleton: 'kpicard',
});
