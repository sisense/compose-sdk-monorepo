import { DRILLABLE_CHART_ABILITIES } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';
import { FUNNEL_SLOTS } from '../../widget-metadata/slot-presets';
import { FUNNEL_STYLE_DEFAULTS } from './style-defaults';

/**
 * Manifest of the built-in funnel chart.
 */
export const funnel = defineBuiltInWidget({
  key: 'funnel',
  displayName: 'Funnel Chart',
  description:
    'Shows a value that narrows through ordered stages. Use it for conversion and pipeline steps.',
  widgetType: 'chart',
  chartType: 'funnel',
  fusionType: 'chart/funnel',
  abilities: DRILLABLE_CHART_ABILITIES,
  dataPanel: { config: { inputs: FUNNEL_SLOTS, selection: ['category'] } },
  styleOptions: { defaults: FUNNEL_STYLE_DEFAULTS },
  loadingSkeleton: 'funnel',
});
