import { useMemo } from 'react';

import type { ErasedWidgetDefinition } from '@/domains/widgets/widget-definitions';

import type { Plugin } from './types.js';
import { getValidPlugins } from './validate-plugins.js';
import { toWidgetDefinition } from './widget-plugins/to-widget-definition.js';
import type { AnyWidgetPlugin } from './widget-plugins/types.js';

/**
 * Shared empty plugins list used as the default when no plugins are passed.
 * A stable reference keeps the memoized plugins, definitions and registry from being re-created on
 * every render.
 */
export const EMPTY_PLUGINS: readonly Plugin[] = Object.freeze<Plugin[]>([]);

/** The validated plugins of a mount point, split by what consumes them. */
export interface ValidatedPlugins {
  /** Valid widget plugins, for `PluginProvider` (`usePlugins`). */
  widgetPlugins: readonly AnyWidgetPlugin[];
  /** Widget definitions of their custom widgets, for the registry's `'plugin'` tier. */
  widgetDefinitions: readonly ErasedWidgetDefinition[];
}

/**
 * Validates a mount point's plugins once and maps them for the registry and the plugin context.
 *
 * `PluginRegistryMount`, which both mount points (`SisenseContextProvider`,
 * `CustomPluginContextProvider`) render, calls it and passes `widgetDefinitions` to
 * `WidgetDefinitionRegistryProvider` and `widgetPlugins` to `PluginProvider`.
 * Results are memoized on the `plugins` reference, so validation warnings are logged once per list.
 *
 * @param plugins - The plugins passed to the mount point.
 * @returns The valid widget plugins and their widget definitions.
 */
export const useValidatedPlugins = (plugins: readonly Plugin[]): ValidatedPlugins => {
  const validPlugins = useMemo(() => getValidPlugins(plugins, __PACKAGE_VERSION__), [plugins]);
  const widgetPlugins = useMemo(
    () =>
      validPlugins.filter((plugin): plugin is AnyWidgetPlugin => plugin.pluginType === 'widget'),
    [validPlugins],
  );
  const widgetDefinitions = useMemo(
    () =>
      widgetPlugins.flatMap((plugin) =>
        plugin.customWidget ? [toWidgetDefinition(plugin.customWidget, plugin.name)] : [],
      ),
    [widgetPlugins],
  );
  return useMemo(() => ({ widgetPlugins, widgetDefinitions }), [widgetPlugins, widgetDefinitions]);
};
