import isEqual from 'lodash-es/isEqual';

import type { DashboardInternalActionOf } from '../actions/index.js';
import type { DashboardStoreState } from '../types.js';

/**
 * Sets the tabbers config.
 *
 * @param payload - The `tabbers/set` payload.
 * @returns A transformer over the store state; the input reference for a deep-equal config.
 */
export const withTabbers =
  (payload: DashboardInternalActionOf<'tabbers/set'>['payload']) =>
  (state: DashboardStoreState): DashboardStoreState => {
    const { tabbers } = payload;
    return isEqual(state.document.tabbers, tabbers)
      ? state
      : { ...state, document: { ...state.document, tabbers } };
  };
