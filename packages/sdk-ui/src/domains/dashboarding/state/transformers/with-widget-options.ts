import isEmpty from 'lodash-es/isEmpty';
import isEqual from 'lodash-es/isEqual';

import type { DashboardInternalActionOf } from '../actions/index.js';
import type { DashboardStoreState } from '../types.js';

/**
 * Merges a patch into one widget's dashboard-level options.
 *
 * @param payload - The `widgetOptions/set` payload.
 * @returns A transformer over the store state; the input reference when the patch changes nothing.
 */
export const withWidgetOptions =
  (payload: DashboardInternalActionOf<'widgetOptions/set'>['payload']) =>
  (state: DashboardStoreState): DashboardStoreState => {
    const { widgetId, patch } = payload;
    const current = state.document.widgetsOptions[widgetId];
    const next = { ...current, ...patch };
    if (current === undefined ? isEmpty(patch) : isEqual(current, next)) return state;
    return {
      ...state,
      document: {
        ...state.document,
        widgetsOptions: { ...state.document.widgetsOptions, [widgetId]: next },
      },
    };
  };
