import isEqual from 'lodash-es/isEqual';

import type { DashboardActionOf } from '../actions/index.js';
import type { DashboardStoreState } from '../types.js';

/**
 * Sets the dashboard filters or filter relations.
 *
 * @param payload - The `filters/set` payload.
 * @returns A transformer over the store state; the input reference for deep-equal filters.
 */
export const withFilters =
  (payload: DashboardActionOf<'filters/set'>['payload']) =>
  (state: DashboardStoreState): DashboardStoreState => {
    const { filters } = payload;
    return isEqual(state.document.filters, filters)
      ? state
      : { ...state, document: { ...state.document, filters } };
  };
