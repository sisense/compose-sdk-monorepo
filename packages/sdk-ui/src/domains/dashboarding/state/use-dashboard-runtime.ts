import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import type { Filter, FilterRelations } from '@sisense/sdk-data';
import isEqual from 'lodash-es/isEqual';
import { v4 as uuid } from 'uuid';

import { findDeletedWidgetsFromLayout } from '@/domains/dashboarding/components/editable-layout/helpers.js';
import type { DashboardUserAuth } from '@/domains/dashboarding/dashboard-model';
import type { DashboardPersistenceManager } from '@/domains/dashboarding/persistence/types';
import type { DashboardChangeEvent, DashboardProps } from '@/domains/dashboarding/types';
import type { ComposableDashboardProps } from '@/domains/dashboarding/use-composed-dashboard';
import { getDefaultWidgetsPanelLayout } from '@/domains/dashboarding/utils.js';
import { useWidgetDefinitionRegistryRoot } from '@/domains/widgets/widget-definitions';
import type { WidgetMetadataLookup } from '@/domains/widgets/widget-identity';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context.js';

import type { DocumentSyncPayload } from './actions/index.js';
import {
  createDashboardController,
  type DashboardController,
  getDashboardControllerInternals,
} from './controller.js';
import { createDispatcher } from './dispatcher.js';
import { initialStateFromProps } from './initial-state.js';
import { createPersistenceManagerPort, type DashboardPersistencePort } from './persistence-port.js';
import { createDashboardStore } from './store.js';
import { withoutLinkedFilterWidgetFilters } from './transformers/index.js';
import type { DashboardStore } from './types.js';

/**
 * Options of {@link useDashboardRuntime}.
 */
export type UseDashboardRuntimeOptions = {
  /** Persistence manager for the dashboard; read at write time. */
  persistence?: DashboardPersistenceManager;
  /** Receives every change event. */
  onChange?: (event: DashboardChangeEvent) => void;
  /** Receives the filters of every `filters/updated` event (headless consumers). */
  onFiltersChange?: (filters: Filter[] | FilterRelations) => void;
  /**
   * Receives the controller when it is ready and `null` when it is disposed. A new callback on a live
   * dashboard receives the same controller, once.
   */
  onControllerReady?: (controller: DashboardController | null) => void;
  /** The current user's rights on the dashboard. */
  userAuth?: DashboardUserAuth;
  /** Reuse an existing runtime (`Dashboard` creates it before the composition hook). */
  controller?: DashboardController;
};

/** Everything a slot reads at call time; refreshed after every render. */
type RuntimeDeps = Omit<UseDashboardRuntimeOptions, 'controller'> & {
  props: ComposableDashboardProps | DashboardProps;
  appDefaultDataSource?: DashboardProps['defaultDataSource'];
  widgetRegistry: WidgetMetadataLookup;
};

type OwnedRuntime = {
  port: DashboardPersistencePort;
  dispose: () => void;
  getDeps: () => RuntimeDeps;
  setDeps: (deps: RuntimeDeps) => void;
};

type Slot = {
  key: string;
  store: DashboardStore;
  controller: DashboardController;
  /** Only an owned slot syncs props, announces readiness and disposes. */
  owned?: OwnedRuntime;
};

/** The slot whose controller was announced, and the callback it was announced to. */
type Announcement = {
  slot: Slot;
  callback: UseDashboardRuntimeOptions['onControllerReady'];
};

/**
 * Creates the store, persistence port, dispatcher and controller of one dashboard instance, or
 * wraps an existing controller.
 *
 * @param key - The dashboard identity.
 * @param initialDeps - Props, callbacks and persistence at creation time.
 * @param external - A controller to reuse instead.
 * @returns The slot.
 */
function createRuntimeSlot(
  key: string,
  initialDeps: RuntimeDeps,
  external?: DashboardController,
): Slot {
  if (external) {
    return { key, store: getDashboardControllerInternals(external).store, controller: external };
  }
  let deps = initialDeps;
  const store = createDashboardStore(initialStateFromProps(deps.props, deps.userAuth));
  const port = createPersistenceManagerPort(() => deps.persistence);
  const dispatcher = createDispatcher(store, {
    getPort: () => port,
    hasPersistence: () => Boolean(deps.persistence),
    announce: (event) => {
      deps.onChange?.(event);
      if (event.type === 'filters/updated') deps.onFiltersChange?.(event.payload);
    },
  });
  const controller = createDashboardController({
    store,
    dispatcher,
    getDefaultDataSources: () => [
      (deps.props as Partial<DashboardProps>).defaultDataSource,
      deps.appDefaultDataSource,
    ],
    getWidgetRegistry: () => deps.widgetRegistry,
  });
  return {
    key,
    store,
    controller,
    owned: {
      port,
      dispose: controller.dispose,
      getDeps: () => deps,
      setDeps: (next) => {
        deps = next;
      },
    },
  };
}

/**
 * Owns the state of one dashboard instance: creates its store and controller, keeps the store in
 * sync with the props ("props win"), announces the controller through `onControllerReady` (again to
 * each new callback), and disposes it on unmount or when the dashboard identity (`props.id`) changes. With
 * `options.controller` it reuses that controller's store and does none of this.
 *
 * @param props - The dashboard props.
 * @param options - Callbacks, persistence and an optional controller to reuse.
 * @returns The store and the controller.
 */
export function useDashboardRuntime(
  props: ComposableDashboardProps | DashboardProps,
  options: UseDashboardRuntimeOptions,
): { store: DashboardStore; controller: DashboardController } {
  const { app } = useSisenseContext();
  const [instanceId] = useState(() => uuid());
  const identityKey = (props as Partial<DashboardProps>).id ?? instanceId;
  const { persistence, onChange, onFiltersChange, onControllerReady, userAuth } = options;
  const appDefaultDataSource = app?.defaultDataSource;
  // The stable root, which the controller reads at call time against the live contents. The view
  // would subscribe the whole dashboard runtime to the registry, so every plugin registration would
  // re-render it.
  const widgetRegistry = useWidgetDefinitionRegistryRoot();
  const deps: RuntimeDeps = {
    props,
    persistence,
    onChange,
    onFiltersChange,
    onControllerReady,
    userAuth,
    appDefaultDataSource,
    widgetRegistry,
  };

  const [slot, setSlot] = useState(() => createRuntimeSlot(identityKey, deps, options.controller));
  const isStale = options.controller
    ? slot.controller !== options.controller
    : !slot.owned || slot.key !== identityKey || slot.controller.isDisposed;
  // Adjusting state while rendering: a new identity gets a fresh slot before anything reads the old one.
  const current = isStale ? createRuntimeSlot(identityKey, deps, options.controller) : slot;
  if (isStale) setSlot(current);

  useLayoutEffect(() => {
    current.owned?.setDeps({
      props,
      persistence,
      onChange,
      onFiltersChange,
      onControllerReady,
      userAuth,
      appDefaultDataSource,
      widgetRegistry,
    });
  }, [
    current,
    props,
    persistence,
    onChange,
    onFiltersChange,
    onControllerReady,
    userAuth,
    appDefaultDataSource,
    widgetRegistry,
  ]);

  // The slot whose controller was announced, and the callback it was announced to.
  const announcedRef = useRef<Announcement | null>(null);

  // Ready / dispose. The previous slot is disposed (and `null` announced) before the next one is
  // announced.
  useEffect(() => {
    const { owned, controller, key } = current;
    if (!owned) return undefined;
    if (controller.isDisposed) {
      // StrictMode replays effects after a cleanup that disposed this controller: start over.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the replacement must render before it is announced
      setSlot(createRuntimeSlot(key, owned.getDeps()));
      return undefined;
    }
    // The layout effect above has already stored this render's callback in the deps.
    const callback = owned.getDeps().onControllerReady;
    announcedRef.current = { slot: current, callback };
    callback?.(controller);
    return () => {
      owned.dispose();
      owned.port.dispose().catch((error: unknown) => {
        console.error('[useDashboardRuntime] failed to flush pending writes:', error);
      });
      owned.getDeps().onControllerReady?.(null);
    };
  }, [current]);

  // A new callback on a live, announced dashboard receives the same controller, once. Nothing goes
  // to the callback it replaces: when one callback moves between two dashboards, the `null` of the
  // one that lost it could run after the announcement of the one that got it (effects run in tree
  // order) and undo it. On a new identity the ready effect has already recorded the new slot and
  // its callback, so this one does nothing.
  useEffect(() => {
    const announced = announcedRef.current;
    if (current.controller.isDisposed || announced?.slot !== current) return;
    if (announced.callback === onControllerReady) return;
    announcedRef.current = { slot: current, callback: onControllerReady };
    onControllerReady?.(current.controller);
  }, [current, onControllerReady]);

  usePropsSync(current, syncedSlicesOf(props, userAuth));

  return useMemo(() => ({ store: current.store, controller: current.controller }), [current]);
}

/**
 * The props slices the store follows, with the defaults `documentFromProps` applies.
 *
 * @param props - The dashboard props.
 * @param userAuth - The current user's rights.
 * @returns The slices.
 */
function syncedSlicesOf(
  props: ComposableDashboardProps | DashboardProps,
  userAuth: DashboardUserAuth | undefined,
) {
  return {
    title: (props as Partial<DashboardProps>).title ?? '',
    widgets: props.widgets,
    layout: props.layoutOptions?.widgetsPanel ?? getDefaultWidgetsPanelLayout(props.widgets),
    widgetsOptions: props.widgetsOptions ?? {},
    filters: props.filters ?? [],
    tabbers: props.config?.tabbers ?? {},
    userAuth,
  };
}

type SyncedSlices = ReturnType<typeof syncedSlicesOf>;

/**
 * Syncs (`document/sync`, never announced or saved) the props slices that changed since the previous
 * render, compared by deep equality with the previous props, as `useSyncedState` did. When the
 * synced layout drops FilterWidgets, their linked filters are removed through an announced
 * `filters/set`, as the former deletion effect did.
 *
 * @param slot - The runtime slot.
 * @param slices - The current props slices.
 */
function usePropsSync(slot: Slot, slices: SyncedSlices) {
  const previousRef = useRef(slices);
  const { title, widgets, layout, widgetsOptions, filters, tabbers, userAuth } = slices;

  // A layout effect: the sync is synchronous and the store re-renders its readers before paint, so
  // they never show the previous props.
  useLayoutEffect(() => {
    const previous = previousRef.current;
    const next = { title, widgets, layout, widgetsOptions, filters, tabbers, userAuth };
    previousRef.current = next;
    if (!slot.owned || slot.controller.isDisposed) return;
    const changed = (Object.keys(next) as (keyof SyncedSlices)[]).filter(
      (key) => !isEqual(previous[key], next[key]),
    );
    if (changed.length === 0) return;

    const { dispatch, sync } = getDashboardControllerInternals(slot.controller);
    const log = (error: unknown) =>
      console.error('[useDashboardRuntime] props sync failed:', error);
    const layoutBefore = slot.store.getState().document.layout;
    const payload: DocumentSyncPayload = Object.fromEntries(changed.map((key) => [key, next[key]]));
    sync(payload);

    if (!changed.includes('layout')) return;
    const synced = slot.store.getState();
    const dropped = findDeletedWidgetsFromLayout(layoutBefore, synced.document.layout);
    const withoutLinked = withoutLinkedFilterWidgetFilters(dropped)(synced);
    if (withoutLinked !== synced) {
      dispatch({ type: 'filters/set', payload: { filters: withoutLinked.document.filters } }).catch(
        log,
      );
    }
  }, [slot, title, widgets, layout, widgetsOptions, filters, tabbers, userAuth]);
}
