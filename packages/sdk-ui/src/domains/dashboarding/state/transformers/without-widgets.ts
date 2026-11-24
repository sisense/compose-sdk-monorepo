import flow from 'lodash-es/flow';
import omit from 'lodash-es/omit';

import { deleteWidgetsFromLayout } from '@/domains/dashboarding/components/editable-layout/helpers.js';

import type { DashboardActionOf } from '../actions/index.js';
import type { DashboardStoreState } from '../types.js';
import { withoutLinkedFilterWidgetFilters } from './without-linked-filter-widget-filters.js';

/**
 * Removes widgets with everything keyed by them: layout cells, widget options, tabber configs and
 * the filters linked to removed FilterWidgets. Unknown ids are ignored.
 *
 * @param payload - The `widgets/remove` payload.
 * @returns A transformer over the store state; the input reference when no id is known.
 */
export const withoutWidgets =
  (payload: DashboardActionOf<'widgets/remove'>['payload']) =>
  (state: DashboardStoreState): DashboardStoreState => {
    const { widgetIds } = payload;
    const known = widgetIds.filter((id) => state.document.widgets.some((w) => w.id === id));
    if (known.length === 0) return state;
    const removed = new Set(known);
    const withoutRemoved = (s: DashboardStoreState): DashboardStoreState => ({
      ...s,
      document: {
        ...s.document,
        widgets: s.document.widgets.filter((w) => !removed.has(w.id)),
        layout: deleteWidgetsFromLayout(s.document.layout, known),
        widgetsOptions: omit(s.document.widgetsOptions, known),
        tabbers: omit(s.document.tabbers, known),
      },
    });
    // Linked filters are resolved while the removed FilterWidgets are still in the document.
    return flow(withoutLinkedFilterWidgetFilters(known), withoutRemoved)(state);
  };
