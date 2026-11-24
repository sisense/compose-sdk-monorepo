import { DRILLABLE_CHART_ABILITIES } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { CARTESIAN_SLOTS } from '../../widget-metadata/slot-presets';

/**
 * Manifest of the built-in bar chart.
 */
export const bar = defineBuiltInWidget({
  key: 'bar',
  displayName: 'Bar Chart',
  description:
    'Compares measures across categories with horizontal bars. Use it for rankings and long category names.',
  widgetType: 'chart',
  chartType: 'bar',
  fusionType: 'chart/bar',
  abilities: DRILLABLE_CHART_ABILITIES,
  dataPanel: { config: { inputs: CARTESIAN_SLOTS, selection: ['category'] } },
  loadingSkeleton: 'bars',
});
