import { BUILT_IN_WIDGETS, TABBER_WIDGET } from '../built-in-widgets';
import type { BuiltInWidget } from '../widget-metadata/built-in-widget';
import type { WidgetMetadata } from '../widget-metadata/types';
import { isBuiltInWidgetKey, isCustomWidgetKey, type WidgetKey } from './widget-key';

/**
 * Where {@link widgetMetadataOfKey} reads the metadata of plugin and legacy custom widget types: a
 * widget definition registry (one per `WidgetDefinitionRegistryProvider`), or anything with the
 * same `get`.
 */
export interface WidgetMetadataLookup {
  /**
   * Looks up the definition registered under a key.
   *
   * @param key - The registry key.
   * @returns The definition, or `undefined` when none is registered.
   */
  get(key: WidgetKey): WidgetMetadata | undefined;
}

/**
 * The manifest of every SDK-shipped widget type, by key: the built-in widget types of
 * `BUILT_IN_WIDGETS` and the tabber beside them. The only projection the lookup reads.
 */
const MANIFEST_BY_KEY: ReadonlyMap<WidgetKey, WidgetMetadata> = new Map<WidgetKey, WidgetMetadata>(
  [...Object.values<BuiltInWidget>(BUILT_IN_WIDGETS), TABBER_WIDGET].map(
    (manifest) => [manifest.key, manifest] as const,
  ),
);

/**
 * Resolves the metadata of a widget type: the one lookup for every fact of a widget type. Each fact
 * is a field of the result, with its default applied by its reader.
 *
 * A built-in key, or the tabber's key, returns its manifest and ignores the registry. Any other
 * `custom:` key returns the definition registered in `registry`. Anything else, an unregistered
 * custom key, or a custom key with no registry, returns `undefined`.
 *
 * @param key - The registry key of the widget type.
 * @param registry - The registry holding the plugin and legacy custom widget definitions.
 * @returns The metadata of the widget type, or `undefined` when it is unknown.
 */
export const widgetMetadataOfKey = (
  key: WidgetKey,
  registry?: WidgetMetadataLookup,
): WidgetMetadata | undefined =>
  MANIFEST_BY_KEY.get(key) ?? (isCustomWidgetKey(key) ? registry?.get(key) : undefined);

/**
 * Resolves the metadata of any widget or chart type string, for callers holding untyped input. A
 * built-in or `custom:` key resolves as in {@link widgetMetadataOfKey}; anything else (no type, or a
 * type that is no widget key) returns `undefined`.
 *
 * @param key - The widget key, chart type or widget type, possibly unknown or missing.
 * @param registry - The registry holding the plugin and legacy custom widget definitions.
 * @returns The metadata of the widget type, or `undefined` when it is unknown.
 */
export const widgetMetadataOfAnyKey = (
  key: string | undefined,
  registry?: WidgetMetadataLookup,
): WidgetMetadata | undefined =>
  isBuiltInWidgetKey(key) || (key !== undefined && isCustomWidgetKey(key))
    ? widgetMetadataOfKey(key, registry)
    : undefined;
