import { NO_QUERY_ABILITIES, withAbilityOverrides } from '../../widget-identity/ability-defaults';
import { defineBuiltInWidget } from '../../widget-metadata/built-in-widget';

/**
 * Manifest of the built-in filter widget.
 */
export const filter = defineBuiltInWidget({
  key: 'filter',
  displayName: 'Filter',
  description: 'Lets viewers filter the dashboard by the members of one dimension.',
  widgetType: 'filter',
  fusionType: 'filter',
  abilities: withAbilityOverrides(NO_QUERY_ABILITIES, {
    data: 'members',
    // A copy would be a second, conflicting filter linked to the same dashboard filter.
    duplicable: false,
    // Reports readiness once its members have loaded, from either state it draws without a
    // dimension, and from every mode that runs no members query.
    signalsReady: true,
    // Time Frame chips grow the widget when they wrap or stack; the translator
    // switches it on for them only.
    layout: { autoHeight: true },
  }),
});
