import type { ErasedWidgetDefinition } from '@/domains/widgets/widget-definitions';
import { customWidgetKey, PLUGIN_ABILITY_DEFAULTS } from '@/domains/widgets/widget-identity';

import type { AnyCustomVisualization } from './types.js';

/**
 * Maps a legacy custom widget registration (`useCustomWidgets`, and the wrappers' adapter) to a
 * widget definition keyed `custom:<customWidgetType>`, in the `'custom'` family and carrying the
 * bare type name.
 *
 * A legacy registration declares nothing but a component, so the definition takes the plugin
 * default abilities and the type name as its display name.
 *
 * @param customWidgetType - The custom widget type name, without the `custom:` prefix.
 * @param component - The component rendering the custom widget.
 * @returns The widget definition to register in the legacy tier.
 */
export const toLegacyWidgetDefinition = (
  customWidgetType: string,
  component: AnyCustomVisualization,
): ErasedWidgetDefinition => ({
  key: customWidgetKey(customWidgetType),
  displayName: customWidgetType,
  widgetType: 'custom',
  customWidgetType,
  abilities: PLUGIN_ABILITY_DEFAULTS,
  visualization: { Component: component },
});
