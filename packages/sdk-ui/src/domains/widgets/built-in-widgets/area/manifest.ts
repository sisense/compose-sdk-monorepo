import { DRILLABLE_CHART_ABILITIES } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { CARTESIAN_SLOTS } from '../../widget-metadata/slot-presets';

/**
 * Manifest of the built-in area chart.
 */
export const area = defineBuiltInWidget({
  key: 'area',
  displayName: 'Area Chart',
  description:
    'Shows how measures change over time as filled areas, optionally stacked. Use it for totals and their parts over time.',
  widgetType: 'chart',
  chartType: 'area',
  fusionType: 'chart/area',
  abilities: DRILLABLE_CHART_ABILITIES,
  dataPanel: { config: { inputs: CARTESIAN_SLOTS, selection: ['category'] } },
  loadingSkeleton: 'area',
});
