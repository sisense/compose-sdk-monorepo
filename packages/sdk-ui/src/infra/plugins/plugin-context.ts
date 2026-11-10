import { createContext } from 'react';

import type { AnyWidgetPlugin } from './widget-plugins/types.js';

/**
 * Context for accessing registered plugins.
 */
export interface PluginContextValue {
  /**
   * Validated widget plugin declarations (metadata).
   */
  widgetPlugins: readonly AnyWidgetPlugin[];
}

/**
 * Error message when a plugin hook/component is used outside PluginProvider.
 */
export const PLUGIN_CONTEXT_MISSING_MESSAGE =
  'PluginContext is missing. Ensure PluginProvider (or a compatible provider) is an ancestor.';

/**
 * React context for plugin management.
 * Default is null so no plugin state is shared at module load (cross-test/consumer pollution).
 * PluginProvider supplies a real value; consumers must check for null and throw if missing.
 */
export const PluginContext = createContext<PluginContextValue | null>(null);
