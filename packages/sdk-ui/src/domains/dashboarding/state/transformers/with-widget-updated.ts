import isEqual from 'lodash-es/isEqual';

import { defaultMerger } from '@/shared/hooks/use-with-change-detection';

import type { DashboardActionOf } from '../actions/index.js';
import type { DashboardStoreState } from '../types.js';

/**
 * Updates one widget: merges the delta over a deep clone of the widget (the change-detection
 * merge), so a top-level prop in the delta replaces the widget's one wholesale.
 *
 * @param payload - The `widget/update` payload.
 * @returns A transformer over the store state; the input reference for an unknown widget id or
 * when the merge changes nothing.
 */
export const withWidgetUpdated =
  (payload: DashboardActionOf<'widget/update'>['payload']) =>
  (state: DashboardStoreState): DashboardStoreState => {
    const { widgets } = state.document;
    const index = widgets.findIndex((w) => w.id === payload.widgetId);
    if (index < 0) return state;
    const widget = widgets[index];
    const updated = defaultMerger(widget, payload.delta);
    if (isEqual(widget, updated)) return state;
    return {
      ...state,
      document: {
        ...state.document,
        widgets: widgets.map((w, i) => (i === index ? updated : w)),
      },
    };
  };
