import { DRILLABLE_CHART_ABILITIES } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { CARTESIAN_SLOTS } from '../../widget-metadata/slot-presets';

/**
 * Manifest of the built-in line chart.
 */
export const line = defineBuiltInWidget({
  key: 'line',
  displayName: 'Line Chart',
  description:
    'Shows how measures change over a continuous dimension, usually time. Use it for trends.',
  widgetType: 'chart',
  chartType: 'line',
  fusionType: 'chart/line',
  abilities: DRILLABLE_CHART_ABILITIES,
  dataPanel: { config: { inputs: CARTESIAN_SLOTS, selection: ['category'] } },
  loadingSkeleton: 'line',
});
