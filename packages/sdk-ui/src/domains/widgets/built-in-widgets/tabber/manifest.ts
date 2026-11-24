import { freezeAbilities } from '../../widget-identity/ability-defaults';
import type { WidgetMetadata } from '../../widget-metadata/types';

/**
 * Manifest of the SDK-shipped tabber: a custom widget type (`custom:tabber-buttons`) that travels as
 * the Fusion plugin widget `'WidgetsTabber'`. It sits beside `BUILT_IN_WIDGETS`, not in it, since
 * that table holds the built-in widget keys only.
 *
 * The tabber runs no query, emits no data-point events and shows no highlights. Its default size is
 * the Fusion tabber widget's: a 32 px button bar (the width follows the layout row; 512 is the
 * stored default width).
 */
export const tabberButtons = {
  // A literal, not `customWidgetKey(…)`: `widget-key.ts` imports the manifests.
  key: 'custom:tabber-buttons',
  displayName: 'Tabber',
  widgetType: 'custom',
  // A literal too, for the same reason as the key.
  customWidgetType: 'tabber-buttons',
  fusionType: 'WidgetsTabber',
  abilities: freezeAbilities({
    data: 'none',
    interactions: [],
    highlights: false,
    drilldown: false,
    // TODO: is duplicating the tabber useful? Copies share the tab list and their configs overlap;
    // set false if not.
    duplicable: true,
    editableTitle: true,
    tableView: false,
    signalsReady: false,
    layout: { autoHeight: false, defaultSize: { width: 512, height: 32 } },
  }),
} as const satisfies WidgetMetadata<'custom:tabber-buttons'>;
