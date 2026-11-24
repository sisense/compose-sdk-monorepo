import isEqual from 'lodash-es/isEqual';

import { withWidgetAppendedToPanelLayout } from '@/domains/dashboarding/utils.js';

import type { DashboardActionOf } from '../actions/index.js';
import type { DashboardStoreState } from '../types.js';

/**
 * Adds a widget: appends it (or replaces a different widget with the same id), uses the given
 * layout or appends a full-width row to the first column, and stores its widget options and
 * tabber config when given. Data-source resolution is a boundary concern (the controller's).
 *
 * @param payload - The `widgets/add` payload.
 * @returns A transformer over the store state; the input reference when a deep-equal widget with
 * the same id already exists.
 */
export const withWidgetAdded =
  (payload: DashboardActionOf<'widgets/add'>['payload']) =>
  (state: DashboardStoreState): DashboardStoreState => {
    const { widget, layout, widgetOptions, tabberConfig } = payload;
    const { document } = state;
    const index = document.widgets.findIndex((w) => w.id === widget.id);
    if (index >= 0 && isEqual(document.widgets[index], widget)) return state;
    const isNew = index < 0;
    return {
      ...state,
      document: {
        ...document,
        widgets: isNew
          ? [...document.widgets, widget]
          : document.widgets.map((w, i) => (i === index ? widget : w)),
        layout:
          layout ??
          (isNew ? withWidgetAppendedToPanelLayout(widget.id)(document.layout) : document.layout),
        widgetsOptions: widgetOptions
          ? { ...document.widgetsOptions, [widget.id]: widgetOptions }
          : document.widgetsOptions,
        tabbers: tabberConfig
          ? { ...document.tabbers, [widget.id]: tabberConfig }
          : document.tabbers,
      },
    };
  };
