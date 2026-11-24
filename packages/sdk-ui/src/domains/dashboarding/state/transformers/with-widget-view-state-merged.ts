import isEqual from 'lodash-es/isEqual';

import { persistenceStrategyOf } from '@/domains/dashboarding/hooks/widget-persistence-strategies';
import type { WidgetPropsUpdate } from '@/domains/dashboarding/persistence/update-types';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import type { DashboardInternalActionOf } from '../actions/index.js';
import type { DashboardStoreState } from '../types.js';

/**
 * Applies a persistable widget update to a widget through its family's persistence strategy:
 * navigator scroll and table column widths on charts, deep-merged `styleOptions` and
 * `customOptions` on custom widgets; other families are returned as they are.
 *
 * @param widget - The widget to update.
 * @param update - The update.
 * @returns The updated widget.
 */
export function applyWidgetPropsUpdate(
  widget: WidgetProps,
  update: WidgetPropsUpdate,
): WidgetProps {
  return persistenceStrategyOf(widget)?.apply(widget, update) ?? widget;
}

/**
 * Deep-merges visualization-originated view state (scroll position, column widths, plugin state)
 * into one widget with {@link applyWidgetPropsUpdate}.
 *
 * @param payload - The `widget/viewState/merge` payload.
 * @returns A transformer over the store state; the input reference for an unknown widget id or
 * when the update does not apply to the widget.
 */
export const withWidgetViewStateMerged =
  (payload: DashboardInternalActionOf<'widget/viewState/merge'>['payload']) =>
  (state: DashboardStoreState): DashboardStoreState => {
    const { widgets } = state.document;
    const index = widgets.findIndex((w) => w.id === payload.widgetId);
    if (index < 0) return state;
    const widget = widgets[index];
    const updated = applyWidgetPropsUpdate(widget, payload.update);
    if (isEqual(widget, updated)) return state;
    return {
      ...state,
      document: {
        ...state.document,
        widgets: widgets.map((w, i) => (i === index ? updated : w)),
      },
    };
  };
