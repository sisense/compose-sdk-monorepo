import { DRILLABLE_CHART_ABILITIES } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { PIE_SLOTS } from '../../widget-metadata/slot-presets';
import { PIE_STYLE_DEFAULTS } from './style-defaults';

/**
 * Manifest of the built-in pie chart.
 */
export const pie = defineBuiltInWidget({
  key: 'pie',
  displayName: 'Pie Chart',
  description:
    'Shows how a total splits into parts. Use it for a few categories that add up to a whole.',
  widgetType: 'chart',
  chartType: 'pie',
  fusionType: 'chart/pie',
  abilities: DRILLABLE_CHART_ABILITIES,
  dataPanel: { config: { inputs: PIE_SLOTS, selection: ['category'] } },
  styleOptions: { defaults: PIE_STYLE_DEFAULTS },
  loadingSkeleton: 'pie',
});
