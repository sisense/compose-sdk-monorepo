import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import type { WidgetKey } from '../widget-identity/widget-key';
import type { ErasedWidgetDefinition } from './types';
import {
  type InternalWidgetDefinitions,
  type ReadonlyWidgetDefinitionRegistry,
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
 * React context holding the stable root of the widget definition registry. It holds the one registry
 * of its mount point for the provider's lifetime, so neither a change to the registry's contents nor
 * a new definitions list re-renders its readers.
 *
 * Read by code that writes to the registry and by long-lived objects that keep it and read it at
 * call time. Default is `null`, like {@link WidgetDefinitionRegistryContext}.
 */
export const WidgetDefinitionRegistryRootContext = createContext<WidgetDefinitionRegistry | null>(
  null,
);

/** Shared empty definitions list, so the default reconciles to nothing on every render. */
const EMPTY_DEFINITIONS: readonly ErasedWidgetDefinition[] = Object.freeze([]);

/**
 * Indexes the definitions of the `'plugin'` tier by key, keeping the first of a repeated key, as
 * registering them in order does.
 *
 * @param definitions - The definitions to register into the `'plugin'` tier.
 * @returns The definitions by key.
 */
const pluginTierOf = (
  definitions: readonly ErasedWidgetDefinition[],
): ReadonlyMap<WidgetKey, ErasedWidgetDefinition> => {
  const tier = new Map<WidgetKey, ErasedWidgetDefinition>();
  definitions.forEach((definition) => {
    if (!tier.has(definition.key)) tier.set(definition.key, definition);
  });
  return tier;
};

/**
 * Brings the registry's `'plugin'` tier to the given definitions, touching only the keys that
 * differ: the same rule the legacy adapter applies to its tier. A key whose definition is unchanged
 * is left alone, so its body is neither re-registered nor remounted, and the registry's version
 * does not move.
 *
 * @param registry - The registry to reconcile.
 * @param current - The definitions the tier must hold.
 * @param previous - The definitions it was last reconciled to.
 */
const reconcilePluginTier = (
  registry: WidgetDefinitionRegistry,
  current: ReadonlyMap<WidgetKey, ErasedWidgetDefinition>,
  previous: ReadonlyMap<WidgetKey, ErasedWidgetDefinition>,
): void => {
  current.forEach((definition, key) => {
    if (previous.get(key) === definition) return;
    registry.unregister(key, 'plugin');
    registry.register(definition, 'plugin');
  });
  previous.forEach((_, key) => {
    if (!current.has(key)) registry.unregister(key, 'plugin');
  });
};

/**
 * Props for `WidgetDefinitionRegistryProvider`.
 */
export interface WidgetDefinitionRegistryProviderProps {
  /**
   * The static `'internal'` tier. Required, with no default here, so that code which only reads the
   * registry does not import every built-in body. Pass a module-level map: the registry is created
   * with it once, and a later map is ignored for the provider's lifetime.
   */
  internalDefinitions: InternalWidgetDefinitions;
  /**
   * Definitions to register into the `'plugin'` tier. A later list is reconciled into the same
   * registry by diff, so the list need not keep a stable reference.
   */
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
 * The snapshot pairs the version with its registry, so another registry always gives a new snapshot,
 * even when its version equals the previous registry's. A provider keeps one registry for its
 * lifetime, so the pairing only guards a caller that swaps registries.
 *
 * The update is scheduled on a microtask after the change: changes made while that flush is still
 * pending give one re-render, while a change made after it ran schedules another one — `flush`
 * clears the pending flag before anything else. A registration made while another component
 * renders (supported since the public `useCustomWidgets` guide showed it) does not set this
 * component's state during that render. A pending update is dropped when the caller unmounts
 * first.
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
 * Creates one registry over `internalDefinitions` and registers `definitions` into the `'plugin'`
 * tier. That registry lives for the provider's lifetime: a later `definitions` list is reconciled
 * into it by diff, so the root is stable by construction and a caller that passes an inline
 * `plugins={[plugin]}` array does not re-create the registry — nor the long-lived objects keyed on
 * it, such as the dashboard persistence manager — on every parent render. The legacy tier registers
 * into the same registry at runtime, and keeps its entries across those renders for the same reason.
 *
 * It provides two contexts:
 * - the view ({@link useWidgetDefinitionRegistry}) changes after a change to the definition a key
 *   resolves to (a new {@link WidgetDefinitionRegistry.view}), deferred to a microtask, so values
 *   computed during render that key their memos on it pick up a late registration or an
 *   unregistration on the next render;
 * - the root ({@link useWidgetDefinitionRegistryRoot}) is the registry itself and never changes for
 *   the provider's lifetime. Writers and long-lived objects that read the registry at call time take
 *   it, so neither a registration nor a new definitions list re-renders or re-creates them.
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
  const pluginTier = useMemo(() => pluginTierOf(definitions), [definitions]);
  // One registry per mount point, for the provider's lifetime. The first plugin tier is registered
  // here, not in the effect below, so the first render already serves the plugins' widgets.
  const [registry] = useState(() => {
    const created = new WidgetDefinitionRegistry(internalDefinitions);
    pluginTier.forEach((definition) => created.register(definition, 'plugin'));
    return created;
  });
  const reconciledTier = useRef(pluginTier);
  // A layout effect, not a passive one: every layout effect of a commit runs before any passive
  // effect of it, so every passive effect of the same commit — a child dashboard's
  // `onControllerReady`, which reads the registry at call time — sees the reconciled tier. Layout
  // effects run child-first, so a child's own layout effect runs before this one and would not. The
  // render pass of that same commit still sees the previous view, since the view update is deferred
  // to a microtask; that one-frame lag is intended, and is the one the legacy tier has too.
  useLayoutEffect(() => {
    if (reconciledTier.current === pluginTier) return;
    reconcilePluginTier(registry, pluginTier, reconciledTier.current);
    reconciledTier.current = pluginTier;
  }, [registry, pluginTier]);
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
 * `WidgetDefinitionRegistryProvider`, which `SisenseContextProvider` and
 * `CustomPluginContextProvider` mount. Use it to look up or test the definition of a widget type,
 * the registered plugins included. A host outside this package reads the metadata of those types
 * through `useWidgetMetadata` instead; no entry exports this hook or the registry.
 *
 * A change to the definition a key RESOLVES to refreshes the caller with a new view object over
 * the same registry. The refresh is eventual, not per change: it is scheduled on a microtask, and
 * further changes made while that flush is still pending are folded into it — a change made after
 * it ran schedules another one, so two changes in one event-loop turn can arrive as two updates.
 * The microtask only starts the refresh: it sets state, so the caller holds the new view from the
 * following render on. Key render-time memos on the result and read it again on every render
 * instead of holding on to one. A write confined to a shadowed tier refreshes nothing: registering
 * a legacy definition under a key a plugin already holds leaves every key resolving to what it
 * resolved to before, so no update is scheduled, although a tier-scoped read such as
 * `getAll('legacy')` now answers differently.
 *
 * Hand the view to nothing that outlives the component that read it. A retained view keeps reading
 * its registry's live contents, so it does not go stale by itself; what goes stale is everything
 * around it — a memo keyed on a view whose identity never changes is never recomputed, nothing
 * re-renders the holder when the contents change, and a view kept across a remount of the provider
 * goes on reading the registry of the provider that is gone.
 *
 * The view is read-only. Registering a widget type goes through `useCustomWidgets`, and a writer
 * or a long-lived object that keeps the registry and reads it at call time takes
 * {@link useWidgetDefinitionRegistryRoot} below instead of this view.
 *
 * @returns The registry view.
 * @throws An error when there is no `WidgetDefinitionRegistryProvider` ancestor: call it under a
 *   provider that mounts one, which both `SisenseContextProvider` and
 *   `CustomPluginContextProvider` do.
 */
export const useWidgetDefinitionRegistry = (): ReadonlyWidgetDefinitionRegistry => {
  const registry = useContext(WidgetDefinitionRegistryContext);
  if (registry === null) {
    throw new Error(WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE);
  }
  return registry;
};

/**
 * Hook for accessing the stable root of the widget definition registry of the nearest
 * `WidgetDefinitionRegistryProvider`. The result is stable for that provider's lifetime, and neither
 * a change to the registry's contents nor a new definitions list re-renders the caller.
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
