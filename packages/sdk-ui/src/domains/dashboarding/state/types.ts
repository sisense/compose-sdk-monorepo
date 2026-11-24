import type { DataSource, Filter, FilterRelations } from '@sisense/sdk-data';

import type {
  DashboardUserAuth,
  WidgetsOptions,
  WidgetsPanelLayout,
} from '@/domains/dashboarding/dashboard-model';
import type { TabbersConfig } from '@/domains/dashboarding/hooks/use-tabber';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

/**
 * Raw, undecorated dashboard content: the single source of truth of one dashboard instance.
 * Serializable apart from `sdk-data` instances.
 *
 * @sisenseInternal
 */
export type DashboardDocument = {
  /** Dashboard identifier, when the dashboard has one. */
  readonly id?: string;
  /** Dashboard title. */
  readonly title: string;
  /** Data source used by widgets that do not set their own. */
  readonly defaultDataSource?: DataSource;
  /** Authored widgets: no injected handlers, menus, filters or siblings. */
  readonly widgets: readonly WidgetProps[];
  /** Pre-tabber layout: the source of truth. The rendered layout is derived. */
  readonly layout: WidgetsPanelLayout;
  /** Dashboard-level options of each widget, keyed by widget id. */
  readonly widgetsOptions: WidgetsOptions;
  /** Dashboard filters or filter relations. */
  readonly filters: Filter[] | FilterRelations;
  /** The only config slice the document owns; rendered config is `{ ...props.config, tabbers }`. */
  readonly tabbers: TabbersConfig;
};

/**
 * Runtime state of one dashboard instance that is not part of the document.
 */
export type DashboardSession = {
  /** The current user's rights on the dashboard; absent when unknown. */
  readonly userAuth?: DashboardUserAuth;
  /** Edit mode as decided by the view. `batch` holds the edit session from Phase 3 on. */
  readonly editMode: { readonly isEditing: boolean; readonly batch: null };
  /** Ids of widgets with an unconfirmed write. Always empty until Phase 2. */
  readonly pendingWrites: ReadonlySet<string>;
  /** `disposed` once the dashboard unmounted or switched; every dispatch is then rejected. */
  readonly status: 'ready' | 'disposed';
};

/**
 * Everything a `DashboardStore` holds.
 */
export type DashboardStoreState = {
  /** The dashboard content. */
  readonly document: DashboardDocument;
  /** Runtime state outside the content. */
  readonly session: DashboardSession;
};

/**
 * What `DashboardController.getState()` returns and `subscribe` listeners receive. Frozen
 * (shallow) and reference-stable between commits.
 *
 * @sisenseInternal
 */
export type DashboardStateSnapshot = Readonly<{
  /** The raw dashboard content. */
  document: DashboardDocument;
  /** The current user's rights on the dashboard; absent when unknown. */
  userAuth?: DashboardUserAuth;
  /** Whether the dashboard is in edit mode. */
  isEditing: boolean;
}>;

/**
 * A framework-free external store holding one dashboard's state.
 */
export type DashboardStore = {
  /** Returns the current state. */
  getState: () => DashboardStoreState;
  /** Replaces the state and notifies the listeners synchronously. Dispatcher only. */
  setState: (next: DashboardStoreState) => void;
  /** Registers a listener; returns the unsubscribe function. */
  subscribe: (listener: () => void) => () => void;
  /** Drops all listeners; `getState` keeps working. */
  destroy: () => void;
};
