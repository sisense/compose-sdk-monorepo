import pick from 'lodash-es/pick';

import { findDeletedWidgetsFromLayout } from '@/domains/dashboarding/components/editable-layout/helpers.js';
import type { DashboardChangeEvent } from '@/domains/dashboarding/types';

import type { DashboardInternalAction } from './actions/index.js';
import { reduceDashboard } from './reducer.js';
import type { DashboardDocument, DashboardStoreState } from './types.js';

/** Session used to replay batch members; events depend on the document only. */
const BATCH_SESSION: DashboardStoreState['session'] = {
  editMode: { isEditing: false, batch: null },
  pendingWrites: new Set(),
  status: 'ready',
};

const filtersUpdatedIfChanged = (
  prev: DashboardDocument,
  next: DashboardDocument,
): DashboardChangeEvent[] =>
  prev.filters === next.filters ? [] : [{ type: 'filters/updated', payload: next.filters }];

/**
 * `widget/updated` with the new values of the touched top-level props.
 *
 * @param widgetId - The updated widget.
 * @param touchedProps - The top-level props the action touched.
 * @param next - The document after the action.
 * @returns The event, or none for an unknown widget.
 */
const widgetUpdatedEvents = (
  widgetId: string,
  touchedProps: readonly string[],
  next: DashboardDocument,
): DashboardChangeEvent[] => {
  const updated = next.widgets.find((w) => w.id === widgetId);
  return updated
    ? [
        {
          type: 'widget/updated',
          payload: { widgetId, delta: pick(updated, touchedProps) },
        },
      ]
    : [];
};

/**
 * Translates a committed action into the `DashboardChangeEvent`s a host receives through
 * `onChange`, in the order the equivalent user interaction emits them.
 *
 * @param action - The committed action.
 * @param prev - The document before the action.
 * @param next - The document after the action.
 * @returns The events, possibly none.
 */
export function toChangeEvents(
  action: DashboardInternalAction,
  prev: DashboardDocument,
  next: DashboardDocument,
): DashboardChangeEvent[] {
  switch (action.type) {
    case 'widgets/add': {
      const { widget, widgetOptions } = action.payload;
      // No `widgetsPanel/layout/updated`: a persisted add already wrote the layout.
      return [
        {
          type: 'widgets/added',
          payload: {
            widget,
            widgetsPanelLayout: next.layout,
            ...(widgetOptions && { widgetOptions }),
          },
        },
      ];
    }
    case 'widget/update': {
      const { widgetId, delta } = action.payload;
      return widgetUpdatedEvents(widgetId, Object.keys(delta), next);
    }
    case 'widget/viewState/merge': {
      const { widgetId, update } = action.payload;
      // The merged bags, not the partial update.
      return widgetUpdatedEvents(widgetId, Object.keys(update), next);
    }
    case 'widgets/remove':
      return [
        {
          type: 'widgets/deleted',
          payload: action.payload.widgetIds.filter((id) => prev.widgets.some((w) => w.id === id)),
        },
        { type: 'widgetsPanel/layout/updated', payload: next.layout },
        ...filtersUpdatedIfChanged(prev, next),
      ];
    case 'layout/set': {
      const deleted = findDeletedWidgetsFromLayout(prev.layout, next.layout);
      return [
        { type: 'widgetsPanel/layout/updated', payload: next.layout },
        ...(deleted.length ? [{ type: 'widgets/deleted' as const, payload: deleted }] : []),
        ...filtersUpdatedIfChanged(prev, next),
      ];
    }
    case 'filters/set':
      return [{ type: 'filters/updated', payload: next.filters }];
    // No change event carries widget options yet; this is why the action is internal-only.
    case 'widgetOptions/set':
      return [];
    // The view owns edit mode and announces its own `widgetsPanel/editMode/isEditing/changed`.
    case 'editMode/set':
      return [];
    // No producer yet; the Phase 3 Apply decides what it announces.
    case 'tabbers/set':
      return [];
    // Prop sync is silent by design: the host already holds the values it passed in.
    case 'document/sync':
      return [];
    case 'batch': {
      const events: DashboardChangeEvent[] = [];
      action.payload.actions.reduce<DashboardStoreState>(
        (state, member) => {
          const after = reduceDashboard(state, member);
          if (after !== state)
            events.push(...toChangeEvents(member, state.document, after.document));
          return after;
        },
        { document: prev, session: BATCH_SESSION },
      );
      return events;
    }
    default: {
      // A new action, public or internal, must decide its events here.
      const unhandled: never = action;
      return unhandled;
    }
  }
}
