import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import type { ErasedWidgetDefinition } from './types';
import {
  type InternalWidgetDefinitions,
  WidgetDefinitionRegistry,
} from './widget-definition-registry';

/**
 * Error message when the widget definition registry is read outside a
 * `WidgetDefinitionRegistryProvider`.
 */
export const WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE =
  'WidgetDefinitionRegistryContext is missing. Ensure WidgetDefinitionRegistryProvider (mounted by SisenseContextProvider and CustomPluginContextProvider) is an ancestor.';

/**
 * React context holding the widget definition registry.
 *
 * Default is `null`, so no registry is created at module load (cross-test/consumer pollution).
 * `WidgetDefinitionRegistryProvider` supplies a real value.
 */
export const WidgetDefinitionRegistryContext = createContext<WidgetDefinitionRegistry | null>(null);

/**
 * React context holding the stable root of the widget definition registry. It changes only when new
 * definitions or plugins re-create the registry, so a change to the registry's contents does not
 * re-render its readers.
 *
 * Read by code that writes to the registry and by long-lived objects that keep it and read it at
 * call time. Default is `null`, like {@link WidgetDefinitionRegistryContext}.
 */
export const WidgetDefinitionRegistryRootContext = createContext<WidgetDefinitionRegistry | null>(
  null,
);

/** Shared empty definitions list, so the default keeps the memoized registry stable. */
const EMPTY_DEFINITIONS: readonly ErasedWidgetDefinition[] = Object.freeze([]);

/**
 * Props for `WidgetDefinitionRegistryProvider`.
 */
export interface WidgetDefinitionRegistryProviderProps {
  /**
   * The static `'internal'` tier. Required, with no default here, so that code which only reads the
   * registry does not import every built-in body. Pass a module-level map: a new map re-creates the
   * registry.
   */
  internalDefinitions: InternalWidgetDefinitions;
  /** Definitions to register into the `'plugin'` tier. */
  definitions?: readonly ErasedWidgetDefinition[];
  /** Child components. */
  children: ReactNode;
}

/** The registry a provider last synced to, and that registry's version at the time. */
interface RegistrySnapshot {
  readonly registry: WidgetDefinitionRegistry;
  readonly version: number;
}

/**
 * Follows a registry: re-renders the caller after each change to its contents. A registration that
 * changes nothing keeps the snapshot, so it causes no render.
 *
 * The snapshot pairs the version with its registry, so a registry created on new inputs always
 * gives a new snapshot, even when its version equals the previous registry's.
 *
 * The update is deferred to a microtask after the change: several changes in a row give one
 * re-render, and a registration made while another component renders (supported since the public
 * `useCustomWidgets` guide showed it) does not set this component's state during that render. A
 * pending update is dropped when the caller unmounts first.
 *
 * Subscribes in an effect, not through `useSyncExternalStore`, since React 17 is supported.
 *
 * @param registry - The registry to follow.
 * @returns The snapshot of the registry's last synced change.
 */
const useRegistrySnapshot = (registry: WidgetDefinitionRegistry): RegistrySnapshot => {
  const [snapshot, setSnapshot] = useState<RegistrySnapshot>(() => ({
    registry,
    version: registry.getVersion(),
  }));
  useEffect(() => {
    let subscribed = true;
    let flushPending = false;
    const flush = () => {
      flushPending = false;
      if (!subscribed) return;
      const version = registry.getVersion();
      setSnapshot((previous) =>
        previous.registry === registry && previous.version === version
          ? previous
          : { registry, version },
      );
    };
    const scheduleFlush = () => {
      if (flushPending) return;
      flushPending = true;
      queueMicrotask(flush);
    };
    const unsubscribe = registry.subscribe(scheduleFlush);
    // Catches a change made between the render and this effect, through the same deferral.
    scheduleFlush();
    return () => {
      subscribed = false;
      unsubscribe();
    };
  }, [registry]);
  return snapshot;
};

/**
 * Provides a widget definition registry to its subtree.
 *
 * Creates its own registry over `internalDefinitions` and registers `definitions` into the
 * `'plugin'` tier. The registry is re-created only when either input changes; the legacy tier
 * registers into it at runtime.
 *
 * It provides two contexts:
 * - the view ({@link useWidgetDefinitionRegistry}) changes on every change to the registry's
 *   contents (a new {@link WidgetDefinitionRegistry.view}), so values computed during render that key
 *   their memos on it see a late registration or an unregistration at once;
 * - the root ({@link useWidgetDefinitionRegistryRoot}) is stable: it changes only when new
 *   definitions or plugins re-create the registry. Writers and long-lived objects that read the
 *   registry at call time take it, so a registration neither re-renders nor re-creates them.
 *
 * The mount points, `SisenseContextProvider` and `CustomPluginContextProvider` (the Angular/Vue
 * plugin context connector), render it around `PluginProvider` with the built-in definitions and the
 * plugins' custom widgets. Tests mount it directly.
 *
 * @param props - The internal definitions, the definitions to register and the child components.
 * @returns The registry context provider.
 */
export const WidgetDefinitionRegistryProvider = (props: WidgetDefinitionRegistryProviderProps) => {
  const { internalDefinitions, definitions = EMPTY_DEFINITIONS, children } = props;
  const registry = useMemo(() => {
    const newRegistry = new WidgetDefinitionRegistry(internalDefinitions);
    definitions.forEach((definition) => newRegistry.register(definition, 'plugin'));
    return newRegistry;
  }, [internalDefinitions, definitions]);
  const snapshot = useRegistrySnapshot(registry);
  // `snapshot` is the memo key: each change gives readers a new object over the same contents.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(() => registry.view(), [registry, snapshot]);

  return (
    <WidgetDefinitionRegistryRootContext.Provider value={registry.root}>
      <WidgetDefinitionRegistryContext.Provider value={value}>
        {children}
      </WidgetDefinitionRegistryContext.Provider>
    </WidgetDefinitionRegistryRootContext.Provider>
  );
};

/**
 * Hook for accessing the widget definition registry view of the nearest
 * `WidgetDefinitionRegistryProvider`. The caller re-renders on every change to the registry's
 * contents: key render-time memos on the result, and never keep it in a long-lived object (take
 * {@link useWidgetDefinitionRegistryRoot} there).
 *
 * @returns The registry.
 * @throws When there is no `WidgetDefinitionRegistryProvider` ancestor.
 */
export const useWidgetDefinitionRegistry = (): WidgetDefinitionRegistry => {
  const registry = useContext(WidgetDefinitionRegistryContext);
  if (registry === null) {
    throw new Error(WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE);
  }
  return registry;
};

/**
 * Hook for accessing the stable root of the widget definition registry of the nearest
 * `WidgetDefinitionRegistryProvider`. The result is stable: it changes only when new definitions or
 * plugins re-create the registry, and a change to the registry's contents does not re-render the
 * caller.
 *
 * For writers (`useCustomWidgets`, the legacy adapter) and for long-lived objects that keep the
 * registry and read it at call time (the dashboard persistence manager).
 *
 * @returns The registry root.
 * @throws When there is no `WidgetDefinitionRegistryProvider` ancestor.
 */
export const useWidgetDefinitionRegistryRoot = (): WidgetDefinitionRegistry => {
  const registry = useContext(WidgetDefinitionRegistryRootContext);
  if (registry === null) {
    throw new Error(WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE);
  }
  return registry;
};
