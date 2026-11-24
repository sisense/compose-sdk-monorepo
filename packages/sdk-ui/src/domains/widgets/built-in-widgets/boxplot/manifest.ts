import {
  DRILLABLE_CHART_ABILITIES,
  withAbilityOverrides,
} from '../../widget-identity/ability-defaults';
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
  abilities: withAbilityOverrides(DRILLABLE_CHART_ABILITIES, {
    // No chart builder: the renderer reports no paint, so the chart's `onReady` never fires.
    signalsReady: false,
  }),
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
          // Required: the box metrics are computed per box type, so a boxplot has no data options
          // without one. The default is the box type a new boxplot widget starts with in Sisense
          // dashboards: the interquartile range, with outliers off.
          boxType: { enum: ['iqr', 'extremums', 'standardDeviation'], default: 'iqr' },
          outliersEnabled: { type: 'boolean' },
        },
        required: ['boxType'],
      },
      // The box metrics come from `value`, a dimension slot: only the category selects.
      selection: ['category'],
    },
  },
  loadingSkeleton: 'boxplot',
});
