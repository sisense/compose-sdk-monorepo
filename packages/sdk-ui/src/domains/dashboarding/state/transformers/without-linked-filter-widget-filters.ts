import {
  claimFilterWidgetFilters,
  isClaimedElsewhereBy,
  resolveFilterWidgetDimensionFilters,
} from '@/domains/dashboarding/common-filters/filter-widget-connector.js';
import { getFilterWidgetDimensions } from '@/domains/widgets/components/filter-widget/filter-widget-dimensions.js';
import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import { getFiltersArray } from '@/shared/utils/filter-relations.js';

import type { DashboardStoreState } from '../types.js';

/**
 * Drops the dashboard filters linked to the FilterWidgets among `removedWidgetIds`: deleting a
 * FilterWidget removes its filters — one per dimension, a filter a dimension follows included — with
 * it. The widgets must still be in the document. Filter
 * relations are flattened to their filters, as the former deletion effect did.
 *
 * @param removedWidgetIds - Ids of the widgets that left the dashboard or its layout.
 * @returns A transformer over the store state; the input reference when no filter is dropped.
 */
export const withoutLinkedFilterWidgetFilters =
  (removedWidgetIds: readonly string[]) =>
  (state: DashboardStoreState): DashboardStoreState => {
    if (removedWidgetIds.length === 0) return state;
    const { widgets, widgetsOptions, filters } = state.document;
    const allFilters = getFiltersArray(filters);
    const peers = widgets.filter(isFilterWidgetProps).map((w) => ({
      widgetId: w.id,
      dimensions: getFilterWidgetDimensions(w),
      links: widgetsOptions[w.id]?.filterWidgetOptions,
    }));
    const claims = claimFilterWidgetFilters(allFilters, peers);
    const removedGuids = new Set<string>();
    removedWidgetIds.forEach((id) => {
      const widget = widgets.find((w) => w.id === id);
      if (!widget || !isFilterWidgetProps(widget)) return;
      // Every dimension's filter is removed together with the widget.
      resolveFilterWidgetDimensionFilters(
        allFilters,
        getFilterWidgetDimensions(widget),
        widgetsOptions[id]?.filterWidgetOptions,
        (index) => isClaimedElsewhereBy(claims, id, index),
      ).forEach((filter) => {
        if (filter) removedGuids.add(filter.config.guid);
      });
    });
    if (removedGuids.size === 0) return state;
    return {
      ...state,
      document: {
        ...state.document,
        filters: allFilters.filter((f) => !removedGuids.has(f.config.guid)),
      },
    };
  };
