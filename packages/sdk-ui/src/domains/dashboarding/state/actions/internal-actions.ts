import type {
  DashboardUserAuth,
  SpecificWidgetOptions,
} from '@/domains/dashboarding/dashboard-model';
import type { TabbersConfig } from '@/domains/dashboarding/hooks/use-tabber';
import type { WidgetPropsUpdate } from '@/domains/dashboarding/persistence/update-types';

import type { DashboardDocument } from '../types.js';
import type { DashboardAction } from './public-actions.js';

/** Props slices the store follows ("props win"). */
export type DocumentSyncPayload = Partial<
  Pick<DashboardDocument, 'title' | 'widgets' | 'layout' | 'widgetsOptions' | 'filters' | 'tabbers'>
> & { userAuth?: DashboardUserAuth };

/**
 * Actions only the dashboard's own code may dispatch. Exported for the disjointness contract test
 * only; not re-exported from the actions index.
 */
export type InternalOnlyAction =
  | {
      type: 'widget/viewState/merge';
      /**
       * Visualization-originated view state (scroll position, column widths, plugin state),
       * deep-merged into the widget and saved with a debounce.
       */
      payload: { widgetId: string; update: WidgetPropsUpdate };
    }
  | {
      type: 'widgetOptions/set';
      /**
       * Merges `patch` into a widget's dashboard-level options. Not announced and not saved: no
       * change event carries widget options yet.
       */
      payload: { widgetId: string; patch: Partial<SpecificWidgetOptions> };
    }
  | { type: 'editMode/set'; payload: { isEditing: boolean } }
  | { type: 'tabbers/set'; payload: { tabbers: TabbersConfig } }
  | { type: 'document/sync'; payload: DocumentSyncPayload }
  | { type: 'batch'; payload: { actions: readonly DashboardInternalAction[] } };

/** Everything the reducer, events and port understand: the public set plus the internal-only one. */
export type DashboardInternalAction = DashboardAction | InternalOnlyAction;

/** What the dashboard's own interaction code dispatches (`dispatchInternal`): everything but prop sync. */
export type UserOriginAction = Exclude<DashboardInternalAction, { type: 'document/sync' }>;

/**
 * Narrows the {@link DashboardInternalAction} union to the member with the given `type`.
 */
export type DashboardInternalActionOf<T extends DashboardInternalAction['type']> = Extract<
  DashboardInternalAction,
  { type: T }
>;
