import { DRILLABLE_CHART_ABILITIES } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { CARTESIAN_SLOTS } from '../../widget-metadata/slot-presets';

/**
 * Manifest of the built-in column chart.
 */
export const column = defineBuiltInWidget({
  key: 'column',
  displayName: 'Column Chart',
  description: 'Compares measures across categories or time periods with vertical bars.',
  widgetType: 'chart',
  chartType: 'column',
  fusionType: 'chart/column',
  abilities: DRILLABLE_CHART_ABILITIES,
  dataPanel: { config: { inputs: CARTESIAN_SLOTS, selection: ['category'] } },
  loadingSkeleton: 'columns',
});
