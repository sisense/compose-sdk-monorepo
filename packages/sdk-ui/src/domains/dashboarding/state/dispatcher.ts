import isUndefined from 'lodash-es/isUndefined';
import omitBy from 'lodash-es/omitBy';

import type { WidgetsPanelLayout } from '@/domains/dashboarding/dashboard-model';
import { withReplacedWidgetId } from '@/domains/dashboarding/hooks/duplicate-widget/duplicate-widget-utils.js';
import type { DashboardChangeEvent } from '@/domains/dashboarding/types';

import {
  type DashboardAction,
  type DashboardActionOf,
  type DashboardInternalAction,
  type DocumentSyncPayload,
  isDashboardAction,
  type UserOriginAction,
} from './actions/index.js';
import { DashboardControllerError } from './errors.js';
import { toChangeEvents } from './events.js';
import type { DashboardPersistencePort, DocumentCorrection } from './persistence-port.js';
import { reduceDashboard } from './reducer.js';
import { withWidgetPlacedAsIn } from './transformers/with-widget-placed-as-in.js';
import type { DashboardStore, DashboardStoreState } from './types.js';
import { validateAction } from './validators.js';

/**
 * What the dispatcher needs from its owner, read at call time.
 */
export type DispatcherDeps = {
  /** The persistence port, if the dashboard has one. */
  getPort: () => DashboardPersistencePort | undefined;
  /** Delivers one change event to the host (`onChange`). */
  announce: (event: DashboardChangeEvent) => void;
  /** Whether the dashboard currently persists changes. */
  hasPersistence: () => boolean;
};

/**
 * What the dispatcher resolves. Internal: the controller maps it to the public `DispatchResult`.
 */
export type InternalDispatchResult<A extends DashboardInternalAction = DashboardInternalAction> = {
  /** Whether the state changed; false for a no-op. */
  changed: boolean;
  /** The committed action, after the backend's corrections (for example the persisted widget id). */
  action: A;
  /** The store state after the dispatch. */
  state: DashboardStoreState;
};

/**
 * The single mutation funnel of a dashboard store. Each entry point fixes which actions it accepts
 * and how they are treated, so an illegal combination (for example prop sync from an outside
 * caller) cannot be expressed.
 */
export type Dispatcher = {
  /** Outside callers: allow-list guard, then validation, then the shared pipeline. */
  dispatchPublic: (action: unknown) => Promise<InternalDispatchResult<DashboardAction>>;
  /** The dashboard's own interaction code: trusted, never validated. */
  dispatchInternal: (action: UserOriginAction) => Promise<InternalDispatchResult>;
  /** Prop sync: applied at once, never announced or saved. No-op once disposed. */
  sync: (payload: DocumentSyncPayload) => void;
  /** Rejects every later dispatch with `code: 'disposed'`. */
  dispose: () => void;
};

type AddAction = DashboardActionOf<'widgets/add'>;

/**
 * Whether an action's commit waits for the backend (await-then-commit).
 *
 * @param action - The action.
 * @returns True for `widgets/add`.
 */
const isAwaitedAction = (action: DashboardInternalAction): action is AddAction =>
  action.type === 'widgets/add';

/**
 * The error of a value that is not a public action. It names the type rather than carrying the
 * value, so no internal action reaches a host.
 *
 * @param value - The rejected value.
 * @returns The `unsupportedAction` error.
 */
const unsupportedActionError = (value: unknown) => {
  const type =
    typeof value === 'object' && value !== null && 'type' in value ? String(value.type) : undefined;
  return new DashboardControllerError(
    'unsupportedAction',
    type === undefined
      ? 'Not a dashboard action'
      : `"${type}" is not an action outside callers may dispatch`,
  );
};

/**
 * Applies the backend's correction (persisted widget, id, layout, options) to an awaited add.
 *
 * @param action - The add action.
 * @param correction - The backend's correction, if any.
 * @returns The corrected action.
 */
const withCorrection = (action: AddAction, correction: DocumentCorrection | void): AddAction =>
  correction
    ? { ...action, payload: { ...action.payload, ...omitBy(correction, isUndefined) } }
    : action;

/**
 * Sets the layout an awaited add commits with.
 *
 * @param action - The add action.
 * @param layout - The layout, or undefined to append the widget to the layout at commit time.
 * @returns The add action with that layout.
 */
const withAddLayout = (action: AddAction, layout: WidgetsPanelLayout | undefined): AddAction => ({
  ...action,
  payload: { ...action.payload, layout },
});

/** How a commit treats the host: whether it announces and persists the change. */
type CommitMode = {
  /** Announce the change events (`onChange`); false for prop sync. */
  announce: boolean;
  /** Persist through the port (fire-and-forget); false for prop sync and awaited actions. */
  persist: boolean;
  /** Announce even a no-op: a persisted add whose result already arrived through the props. */
  announceNoOp: boolean;
  /** Record a layout change as a local one, which an awaited add in flight rebases onto. */
  isLocal: boolean;
};

const LOCAL: CommitMode = { announce: true, persist: true, announceNoOp: false, isLocal: true };
const AWAITED: CommitMode = { announce: true, persist: false, announceNoOp: true, isLocal: false };
const SILENT: CommitMode = { announce: false, persist: false, announceNoOp: false, isLocal: false };

/**
 * Creates the dispatcher of a store. Local actions run synchronously in the caller's stack:
 * guard and validate (`dispatchPublic` only) → reduce → commit (subscribers notified) → announce
 * the change events → persist (fire-and-forget). Awaited actions (`widgets/add` with persistence)
 * persist first and commit with the backend's corrections; they are serialized FIFO among
 * themselves, while local actions keep committing in the meantime. `sync` is neither announced
 * nor persisted.
 *
 * @param store - The store to mutate.
 * @param deps - Persistence and announcement dependencies.
 * @returns The dispatcher.
 */
export function createDispatcher(store: DashboardStore, deps: DispatcherDeps): Dispatcher {
  let isDisposed = false;
  let awaitedTail: Promise<void> | undefined;
  // The layout of the last local commit that changed it. A new object per change, so an awaited
  // add tells by reference whether one happened while its save was in flight.
  let lastLocalLayout: { readonly layout: WidgetsPanelLayout } | undefined;

  const isDisposedNow = () => isDisposed || store.getState().session.status === 'disposed';
  // Only a public action is attached: errors of internal dispatches are logged, never surfaced.
  const disposedError = (action: DashboardInternalAction) =>
    isDashboardAction(action)
      ? new DashboardControllerError('disposed', 'The dashboard controller is disposed', action)
      : new DashboardControllerError(
          'disposed',
          `The dashboard controller is disposed (rejected "${action.type}")`,
        );

  const emit = (events: readonly DashboardChangeEvent[]) =>
    events.forEach((event) => {
      try {
        deps.announce(event);
      } catch (error) {
        console.error('[DashboardDispatcher] change listener failed:', error);
      }
    });

  const announce = (
    action: DashboardInternalAction,
    prev: DashboardStoreState,
    next: DashboardStoreState,
  ) => emit(toChangeEvents(action, prev.document, next.document));

  const commit = <A extends DashboardInternalAction>(
    action: A,
    mode: CommitMode,
  ): InternalDispatchResult<A> => {
    const prev = store.getState();
    const next = reduceDashboard(prev, action);
    if (next === prev) {
      if (mode.announce && mode.announceNoOp) announce(action, prev, prev);
      return { changed: false, action, state: prev };
    }
    store.setState(next);
    if (mode.isLocal && next.document.layout !== prev.document.layout) {
      lastLocalLayout = { layout: next.document.layout };
    }
    if (mode.announce) announce(action, prev, next);
    const port = deps.getPort();
    if (mode.persist && port) {
      port.persist(action, prev.document, next.document).catch((error) => {
        console.error('[DashboardDispatcher] failed to persist the change:', error);
      });
    }
    return { changed: true, action, state: next };
  };

  const dispatchAwaited = (
    action: AddAction,
    port: DashboardPersistencePort,
  ): Promise<InternalDispatchResult<AddAction>> => {
    const run = async (): Promise<InternalDispatchResult<AddAction>> => {
      if (isDisposedNow()) throw disposedError(action);
      const prev = store.getState();
      const localLayoutAtStart = lastLocalLayout;
      const candidate = reduceDashboard(prev, action);
      if (candidate === prev) return { changed: false, action, state: prev };
      let correction: DocumentCorrection | void;
      try {
        correction = await port.persist(action, prev.document, candidate.document);
      } catch (cause) {
        throw new DashboardControllerError(
          'persistenceFailed',
          'Failed to save the change; nothing was applied',
          action,
          { cause },
        );
      }
      if (isDisposedNow()) throw disposedError(action);
      const corrected = withCorrection(action, correction);
      const current = store.getState();
      // Local actions kept committing while the save was in flight, and the save (so the backend's
      // layout too) carried the layout the add started with. A local layout change made meanwhile
      // wins: the widget is placed into that layout, beside the neighbours it had in the saved one.
      // The layout is taken from the last local commit, not the store, because the props may
      // already have brought the saved add back with the stale layout (`DashboardById` under
      // React 17 renders its model's add synchronously, before the save resolves).
      const localLayout =
        lastLocalLayout !== localLayoutAtStart ? lastLocalLayout?.layout : undefined;
      if (!localLayout) {
        // A layout change through the props only: append the widget to the current layout.
        const isLayoutChanged = current.document.layout !== prev.document.layout;
        return commit(isLayoutChanged ? withAddLayout(corrected, undefined) : corrected, AWAITED);
      }
      const { widget, layout: savedLayout } = corrected.payload;
      // The saved layout (the backend's, else the action's, which names the widget by the id it
      // had before the save) tells where the widget was meant to go.
      const intended =
        savedLayout && withReplacedWidgetId(action.payload.widget.id, widget.id)(savedLayout);
      const rebased = withWidgetPlacedAsIn(intended, widget.id)(localLayout);
      // When the saved widget is already in the store, the add commits nothing, so set the layout
      // first; the add then announces it.
      const isLayoutSet =
        current.document.widgets.some(({ id }) => id === widget.id) &&
        commit({ type: 'layout/set', payload: { layout: rebased } }, SILENT).changed;
      const result = commit(withAddLayout(corrected, rebased), AWAITED);
      // Announce the rebased layout, also after a no-op commit, so the host saves it in place of
      // the stale one the add saved.
      emit([{ type: 'widgetsPanel/layout/updated', payload: result.state.document.layout }]);
      return { ...result, changed: result.changed || isLayoutSet };
    };
    // Start right away when no other awaited write is in flight, so the save is issued in the
    // caller's stack; otherwise wait for the previous one to settle (FIFO).
    const previous = awaitedTail;
    const result = previous ? previous.then(run) : run();
    const settled = result.then(
      () => undefined,
      () => undefined,
    );
    awaitedTail = settled;
    void settled.then(() => {
      if (awaitedTail === settled) awaitedTail = undefined;
    });
    return result;
  };

  /**
   * The pipeline shared by public and internal dispatches, after the guard and validation.
   *
   * @param action - The action to apply.
   * @returns The result; an awaited add resolves with the corrected action.
   */
  const run = <A extends DashboardInternalAction>(
    action: A,
  ): Promise<InternalDispatchResult<A | AddAction>> => {
    const port = deps.getPort();
    if (isAwaitedAction(action) && port && deps.hasPersistence()) {
      return dispatchAwaited(action, port);
    }
    try {
      return Promise.resolve(commit(action, LOCAL));
    } catch (error) {
      return Promise.reject(error);
    }
  };

  return {
    dispatchPublic(action) {
      if (!isDashboardAction(action)) return Promise.reject(unsupportedActionError(action));
      if (isDisposedNow()) return Promise.reject(disposedError(action));
      const error = validateAction(action, store.getState(), {
        hasPersistence: deps.hasPersistence(),
      });
      if (error) return Promise.reject(error);
      return run(action);
    },
    dispatchInternal(action) {
      if (isDisposedNow()) return Promise.reject(disposedError(action));
      return run(action);
    },
    sync(payload) {
      if (isDisposedNow()) return;
      try {
        commit({ type: 'document/sync', payload }, SILENT);
      } catch (error) {
        console.error('[DashboardDispatcher] props sync failed:', error);
      }
    },
    dispose() {
      isDisposed = true;
    },
  };
}
