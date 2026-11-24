import type { DashboardInternalAction } from './actions/index.js';
import {
  withEditMode,
  withFilters,
  withLayout,
  withoutWidgets,
  withSyncedDocument,
  withTabbers,
  withWidgetAdded,
  withWidgetOptions,
  withWidgetUpdated,
  withWidgetViewStateMerged,
} from './transformers/index.js';
import type { DashboardStoreState } from './types.js';

/**
 * The dashboard reducer: pure, and reference-stable on no-op (an action that changes nothing
 * returns the input state).
 *
 * @param state - The current state.
 * @param action - The action to apply.
 * @returns The next state.
 */
export function reduceDashboard(
  state: DashboardStoreState,
  action: DashboardInternalAction,
): DashboardStoreState {
  switch (action.type) {
    case 'widgets/add':
      return withWidgetAdded(action.payload)(state);
    case 'widget/update':
      return withWidgetUpdated(action.payload)(state);
    case 'widget/viewState/merge':
      return withWidgetViewStateMerged(action.payload)(state);
    case 'widgets/remove':
      return withoutWidgets(action.payload)(state);
    case 'layout/set':
      return withLayout(action.payload)(state);
    case 'filters/set':
      return withFilters(action.payload)(state);
    case 'widgetOptions/set':
      return withWidgetOptions(action.payload)(state);
    case 'tabbers/set':
      return withTabbers(action.payload)(state);
    case 'editMode/set':
      return withEditMode(action.payload)(state);
    case 'document/sync':
      return withSyncedDocument(action.payload)(state);
    case 'batch':
      return action.payload.actions.reduce(reduceDashboard, state);
  }
}
