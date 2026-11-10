import type { WidgetProps } from '../components/widget/types';
import type { WidgetMetadata } from '../widget-metadata/types';
import { UNKNOWN_WIDGET_ABILITIES } from './ability-defaults';
import type { WidgetAbilities } from './types';
import { type WidgetKey, widgetKeyOf } from './widget-key';
import {
  type WidgetMetadataLookup,
  widgetMetadataOfAnyKey,
  widgetMetadataOfKey,
} from './widget-metadata-lookup';

/**
 * Reads the abilities of a widget type from its metadata: the one place their default lives. A
 * widget type with no metadata (an unregistered plugin, a custom key with no registry, or an untyped
 * type that is no widget key) gets {@link UNKNOWN_WIDGET_ABILITIES}.
 *
 * @param metadata - The metadata of the widget type, or `undefined` when it is unknown.
 * @returns The resolved, complete abilities.
 */
export const abilitiesOfMetadata = (metadata: WidgetMetadata | undefined): WidgetAbilities =>
  metadata?.abilities ?? UNKNOWN_WIDGET_ABILITIES;

/**
 * Resolves the declared abilities of a widget type: the `abilities` of
 * {@link widgetMetadataOfKey}, or {@link UNKNOWN_WIDGET_ABILITIES} when the type is unknown.
 *
 * @param key - The registry key of the widget type.
 * @param registry - The registry holding the plugin and legacy custom widget definitions.
 * @returns The resolved, complete abilities.
 */
export const abilitiesOfKey = (key: WidgetKey, registry?: WidgetMetadataLookup): WidgetAbilities =>
  abilitiesOfMetadata(widgetMetadataOfKey(key, registry));

/**
 * Resolves the declared abilities of any widget or chart type string, for callers holding untyped
 * input: the `abilities` of {@link widgetMetadataOfAnyKey}, or {@link UNKNOWN_WIDGET_ABILITIES} when
 * the type is unknown.
 *
 * @param key - The widget key, chart type or widget type, possibly unknown or missing.
 * @param registry - The registry holding the plugin and legacy custom widget definitions.
 * @returns The resolved, complete abilities.
 */
export const abilitiesOfAnyKey = (
  key: string | undefined,
  registry?: WidgetMetadataLookup,
): WidgetAbilities => abilitiesOfMetadata(widgetMetadataOfAnyKey(key, registry));

/**
 * Resolves the declared abilities of a widget from its props. See {@link abilitiesOfAnyKey}: props
 * from untyped callers (JavaScript, Angular, Vue) with no widget type, or a widget or chart type
 * that is no widget key, get {@link UNKNOWN_WIDGET_ABILITIES}.
 *
 * @param widgetProps - The widget props.
 * @param registry - The registry holding the plugin and legacy custom widget definitions.
 * @returns The resolved, complete abilities.
 */
export const abilitiesOf = (
  widgetProps: WidgetProps,
  registry?: WidgetMetadataLookup,
): WidgetAbilities => abilitiesOfAnyKey(widgetKeyOf(widgetProps), registry);
