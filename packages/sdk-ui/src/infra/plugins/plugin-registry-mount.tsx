import { type ReactNode } from 'react';

import { WidgetDefinitionRegistryProvider } from '@/domains/widgets/widget-definitions';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';

import { PluginProvider } from './plugin-provider.js';
import type { Plugin } from './types.js';
import { useValidatedPlugins } from './use-validated-plugins.js';

/** Props for `PluginRegistryMount`. */
export interface PluginRegistryMountProps {
  /** The plugins passed to the mount point. */
  plugins: readonly Plugin[];
  /** Child components. */
  children: ReactNode;
}

/**
 * Mounts the widget definition registry and the plugin context for a mount point
 * (`SisenseContextProvider`, `CustomPluginContextProvider`): validates the plugins once, then renders
 * `WidgetDefinitionRegistryProvider` with the built-in definitions and the plugins' custom widgets
 * around `PluginProvider`.
 *
 * It is a component rather than a hook in the mount point so that validation runs inside the
 * mount point's error boundary: a malformed plugin reaches `onError` and the error box instead of
 * throwing out of the provider.
 *
 * @param props - The plugins and the child components.
 * @returns The registry provider around the plugin provider.
 */
export const PluginRegistryMount = (props: PluginRegistryMountProps) => {
  const { plugins, children } = props;
  const { widgetPlugins, widgetDefinitions } = useValidatedPlugins(plugins);
  return (
    <WidgetDefinitionRegistryProvider
      internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}
      definitions={widgetDefinitions}
    >
      <PluginProvider widgetPlugins={widgetPlugins}>{children}</PluginProvider>
    </WidgetDefinitionRegistryProvider>
  );
};
