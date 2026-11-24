import type { WidgetMetadata } from '@/domains/widgets/widget-metadata/types';

/** The `customWidgetType` of the plugin fixture. */
export const MOCK_CUSTOM_WIDGET_TYPE = 'my-widget';

/**
 * The metadata of one plugin widget type, as a host's registered view holds it: three data slots
 * — a required dimension, an optional dimension whose name is two words (so its data options key
 * is camelCased to `breakBy`) and a measure — and one cross-slot rule.
 *
 * Shared by the NLQ translator tests and the data options schema test, so both prove the same
 * fixture: the schema describes the JSON the translator accepts.
 */
export const MOCK_CUSTOM_WIDGET_METADATA: WidgetMetadata = {
  key: `custom:${MOCK_CUSTOM_WIDGET_TYPE}`,
  displayName: 'My Widget',
  widgetType: 'custom',
  abilities: {
    data: 'query',
    interactions: [],
    highlights: false,
    drilldown: false,
    duplicable: true,
    editableTitle: true,
    tableView: false,
    signalsReady: false,
    layout: { autoHeight: false, defaultSize: { width: 512, height: 320 } },
  },
  dataPanel: {
    config: {
      inputs: [
        { name: 'category', type: 'dimension', minItems: 1 },
        { name: 'break by', type: 'dimension' },
        { name: 'value', type: 'measure' },
      ],
      constraints: [{ anyOf: ['category', 'break by'] }],
    },
  },
};

/** The registered metadata view of a host that has the plugin fixture. */
export const MOCK_CUSTOM_WIDGET_VIEW: readonly WidgetMetadata[] = [MOCK_CUSTOM_WIDGET_METADATA];
