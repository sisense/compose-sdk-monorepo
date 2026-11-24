import isEqual from 'lodash-es/isEqual';

import { findDeletedWidgetsFromLayout } from '@/domains/dashboarding/components/editable-layout/helpers.js';

import type { DashboardActionOf } from '../actions/index.js';
import type { DashboardStoreState } from '../types.js';
import { withoutLinkedFilterWidgetFilters } from './without-linked-filter-widget-filters.js';

/**
 * Sets the pre-tabber layout. Widgets whose cells disappear stay in the document (the host, or
 * `DashboardById` through the layout diff, removes them), but the filters linked to dropped
 * FilterWidgets are removed.
 *
 * @param payload - The `layout/set` payload.
 * @returns A transformer over the store state; the input reference for a deep-equal layout.
 */
export const withLayout =
  (payload: DashboardActionOf<'layout/set'>['payload']) =>
  (state: DashboardStoreState): DashboardStoreState => {
    const { layout } = payload;
    const previous = state.document.layout;
    if (isEqual(previous, layout)) return state;
    const withNewLayout = { ...state, document: { ...state.document, layout } };
    return withoutLinkedFilterWidgetFilters(findDeletedWidgetsFromLayout(previous, layout))(
      withNewLayout,
    );
  };
