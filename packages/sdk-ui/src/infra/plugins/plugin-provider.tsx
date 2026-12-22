import { type ReactNode, useMemo } from 'react';

import { PluginContext } from './plugin-context.js';
import type { AnyWidgetPlugin } from './widget-plugins/types.js';

/**
 * Props for PluginProvider component.
 */
export interface PluginProviderProps {
  /**
   * Validated widget plugins, from `useValidatedPlugins`.
   */
  widgetPlugins: readonly AnyWidgetPlugin[];

  /**
   * Child components.
   */
  children: ReactNode;
}

/**
 * Plugin Provider component that provides access to the validated widget plugins (`usePlugins`).
 *
 * It does not validate plugins or mount the widget definition registry: `PluginRegistryMount`, which
 * both mount points (`SisenseContextProvider`, `CustomPluginContextProvider`) render, validates once
 * with `useValidatedPlugins` and renders `WidgetDefinitionRegistryProvider` around it, with the
 * plugins' custom widgets in the registry's `'plugin'` tier.
 *
 * @param props - Component props.
 * @returns The children inside the plugin context.
 */
export const PluginProvider: React.FC<PluginProviderProps> = (props) => {
  const { widgetPlugins, children } = props;
  const contextValue = useMemo(() => ({ widgetPlugins }), [widgetPlugins]);

  return <PluginContext.Provider value={contextValue}>{children}</PluginContext.Provider>;
};
