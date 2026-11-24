import { NO_QUERY_ABILITIES, withAbilityOverrides } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';

/**
 * Manifest of the built-in narrative widget.
 */
export const narrative = defineBuiltInWidget({
  key: 'narrative',
  displayName: 'Narrative',
  description: "Shows a generated text summary of the dashboard's data.",
  widgetType: 'narrative',
  fusionType: 'dashboardnarrative',
  abilities: withAbilityOverrides(NO_QUERY_ABILITIES, {
    // A dashboard holds at most one narrative.
    duplicable: false,
    // Reports readiness once the generation has settled, ready or error.
    signalsReady: true,
    layout: { autoHeight: true },
  }),
  loadingSkeleton: 'narrative',
});
