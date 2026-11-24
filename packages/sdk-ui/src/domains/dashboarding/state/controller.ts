import type { DataSource, Filter, FilterRelations } from '@sisense/sdk-data';

import type {
  SpecificWidgetOptions,
  WidgetsPanelLayout,
} from '@/domains/dashboarding/dashboard-model';
import type { TabberConfig } from '@/domains/dashboarding/hooks/use-tabber';
import { withResolvedWidgetDataSource } from '@/domains/dashboarding/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import type { WidgetMetadataLookup } from '@/domains/widgets/widget-identity';

import type { DashboardAction, DocumentSyncPayload, UserOriginAction } from './actions/index.js';
import type { Dispatcher, InternalDispatchResult } from './dispatcher.js';
import type { DashboardStateSnapshot, DashboardStore, DashboardStoreState } from './types.js';

/**
 * Outcome of a {@link DashboardController.dispatch}.
 *
 * @sisenseInternal
 */
export type DispatchResult = {
  /** Whether the state changed; false for a no-op. */
  changed: boolean;
  /** The committed action, after the backend's corrections (for example the persisted widget id). */
  action: DashboardAction;
  /** The state after the dispatch: `getState()` once the action committed. */
  state: DashboardStateSnapshot;
};

/**
 * Options of {@link DashboardController.addWidget}.
 *
 * @sisenseInternal
 */
export type AddWidgetOptions = {
  /** Dashboard-level options of the new widget, such as `filtersOptions` or `jtdConfig`. */
  widgetOptions?: SpecificWidgetOptions;
  /**
   * The widgets panel layout placing the new widget. When omitted, the widget is appended in a new
   * full-width row at the end of the first column.
   */
  widgetsPanelLayout?: WidgetsPanelLayout;
  /** Tabber config of the new widget, when it is a tabber. */
  tabberConfig?: TabberConfig;
};

/**
 * A stable handle on one live dashboard: read its raw state, observe it, and change it the way a
 * user would (same `onChange` events, same persistence). One instance per dashboard, disposed when
 * the dashboard unmounts or switches; every call then rejects with `code: 'disposed'`.
 *
 * Calls reject with a `DashboardControllerError` when their input is invalid; nothing is applied
 * then.
 *
 * @sisenseInternal
 */
export interface DashboardController {
  /** Returns the current raw state; the same object until the next change. */
  getState: () => DashboardStateSnapshot;
  /** Notifies `listener` synchronously after every committed change, with the new state; returns the unsubscribe function. */
  subscribe: (listener: (state: DashboardStateSnapshot) => void) => () => void;
  /** Validates and applies one action. Resolves after the local commit. */
  dispatch: (action: DashboardAction) => Promise<DispatchResult>;
  /**
   * Adds a widget. A missing `dataSource` is resolved from the dashboard's default. When the
   * dashboard persists changes, the widget is saved first and committed with its persisted id; a
   * failed save rejects with `code: 'persistenceFailed'` and applies nothing.
   *
   * Resolves with the id of the added widget (the persisted id when saved).
   */
  addWidget: (widget: WidgetProps, options?: AddWidgetOptions) => Promise<{ widgetId: string }>;
  /** Merges `delta` into a widget's props. Saved asynchronously; a failed save is logged. */
  updateWidget: (widgetId: string, delta: Partial<WidgetProps>) => Promise<void>;
  /** Removes widgets with their layout cells and linked filters. Saved asynchronously; a failed save is logged. */
  removeWidgets: (widgetIds: readonly string[]) => Promise<void>;
  /** Replaces the widgets panel layout. Saved asynchronously; a failed save is logged. */
  setWidgetsLayout: (layout: WidgetsPanelLayout) => Promise<void>;
  /** Replaces the dashboard filters. Saved asynchronously; a failed save is logged. */
  setFilters: (filters: Filter[] | FilterRelations) => Promise<void>;
  /** True after the dashboard unmounted or switched. */
  readonly isDisposed: boolean;
}

/**
 * Access the composition layer needs beyond the public controller surface.
 */
export type DashboardControllerInternals = {
  /** The controller's store. */
  store: DashboardStore;
  /** Dispatches from the dashboard's own interaction code: trusted, never validated. */
  dispatch: (action: UserOriginAction) => Promise<InternalDispatchResult>;
  /** Applies host props to the store: never announced or saved. No-op once disposed. */
  sync: (payload: DocumentSyncPayload) => void;
  /** Disposes the controller. */
  dispose: () => void;
};

const INTERNALS = new WeakMap<DashboardController, DashboardControllerInternals>();

/**
 * Returns the internals of a controller created by {@link createDashboardController}.
 *
 * @param controller - The controller.
 * @returns Its internals.
 */
export function getDashboardControllerInternals(
  controller: DashboardController,
): DashboardControllerInternals {
  const internals = INTERNALS.get(controller);
  if (!internals)
    throw new Error('Not a dashboard controller created by createDashboardController');
  return internals;
}

const toSnapshot = (state: DashboardStoreState): DashboardStateSnapshot =>
  Object.freeze({
    document: state.document,
    userAuth: state.session.userAuth,
    isEditing: state.session.editMode.isEditing,
  });

/**
 * What {@link createDashboardController} needs.
 */
export type CreateDashboardControllerArgs = {
  /** The dashboard store. */
  store: DashboardStore;
  /** The store's dispatcher. */
  dispatcher: Dispatcher;
  /** Data sources to resolve a new widget's missing `dataSource` from, in order. */
  getDefaultDataSources: () => readonly (DataSource | undefined)[];
  /** Resolves widget abilities; a widget without data (`data: 'none'`) gets no data source. */
  getWidgetRegistry: () => WidgetMetadataLookup;
};

/**
 * Creates the controller of a dashboard store.
 *
 * @param args - The store, its dispatcher, and the fallback data sources and widget registry of
 * new widgets.
 * @returns The controller, plus `dispose`.
 */
export function createDashboardController(
  args: CreateDashboardControllerArgs,
): DashboardController & { dispose: () => void } {
  const { store, dispatcher, getDefaultDataSources, getWidgetRegistry } = args;
  let snapshot = toSnapshot(store.getState());

  const getState = () => {
    const { document, session } = store.getState();
    if (
      document !== snapshot.document ||
      session.userAuth !== snapshot.userAuth ||
      session.editMode.isEditing !== snapshot.isEditing
    ) {
      snapshot = toSnapshot(store.getState());
    }
    return snapshot;
  };

  const dispatch = (action: DashboardAction): Promise<DispatchResult> =>
    dispatcher.dispatchPublic(action).then(({ changed, action: committed }) => ({
      changed,
      action: committed,
      state: getState(),
    }));
  const run = (action: DashboardAction) => dispatch(action).then(() => undefined);

  const dispose = () => {
    const state = store.getState();
    if (state.session.status === 'disposed') return;
    // Listeners go first: disposal changes no state a subscriber reads.
    dispatcher.dispose();
    store.destroy();
    store.setState({ ...state, session: { ...state.session, status: 'disposed' } });
  };

  const controller: DashboardController & { dispose: () => void } = {
    getState,
    subscribe: (listener) => store.subscribe(() => listener(getState())),
    dispatch,
    async addWidget(widget, options = {}) {
      const { widgetOptions, widgetsPanelLayout, tabberConfig } = options;
      const result = await dispatch({
        type: 'widgets/add',
        payload: {
          widget: withResolvedWidgetDataSource({
            fallbackDataSources: [...getDefaultDataSources()],
            registry: getWidgetRegistry(),
          })(widget),
          ...(widgetsPanelLayout && { layout: widgetsPanelLayout }),
          ...(widgetOptions && { widgetOptions }),
          ...(tabberConfig && { tabberConfig }),
        },
      });
      return {
        widgetId:
          result.action.type === 'widgets/add' ? result.action.payload.widget.id : widget.id,
      };
    },
    updateWidget: (widgetId, delta) => run({ type: 'widget/update', payload: { widgetId, delta } }),
    removeWidgets: (widgetIds) => run({ type: 'widgets/remove', payload: { widgetIds } }),
    setWidgetsLayout: (layout) => run({ type: 'layout/set', payload: { layout } }),
    setFilters: (filters) => run({ type: 'filters/set', payload: { filters } }),
    get isDisposed() {
      return store.getState().session.status === 'disposed';
    },
    dispose,
  };

  INTERNALS.set(controller, {
    store,
    dispatch: dispatcher.dispatchInternal,
    sync: dispatcher.sync,
    dispose,
  });
  return controller;
}
