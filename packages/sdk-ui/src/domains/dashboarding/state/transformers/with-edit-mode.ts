import type { DashboardInternalActionOf } from '../actions/index.js';
import type { DashboardStoreState } from '../types.js';

/**
 * Records whether the dashboard is in edit mode, as decided by the view.
 *
 * @param payload - The `editMode/set` payload.
 * @returns A transformer over the store state; the input reference for an unchanged value.
 */
export const withEditMode =
  (payload: DashboardInternalActionOf<'editMode/set'>['payload']) =>
  (state: DashboardStoreState): DashboardStoreState => {
    const { isEditing } = payload;
    return state.session.editMode.isEditing === isEditing
      ? state
      : {
          ...state,
          session: { ...state.session, editMode: { ...state.session.editMode, isEditing } },
        };
  };
