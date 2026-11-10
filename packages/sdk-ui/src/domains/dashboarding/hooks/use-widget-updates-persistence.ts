import { useCallback, useEffect, useMemo, useRef } from 'react';

import debounce from 'lodash-es/debounce';

import { deepMerge } from '@/domains/dashboarding/persistence/deep-merge';
import type { DashboardPersistenceManager } from '@/domains/dashboarding/persistence/types';
import type { WidgetPropsUpdate } from '@/domains/dashboarding/persistence/update-types';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import { persistenceStrategyOf } from './widget-persistence-strategies';

const DEBOUNCE_MS = 500;

type Persistence = Pick<DashboardPersistenceManager, 'updateWidget'> | undefined;

type DebouncedSaver = ReturnType<typeof debounce>;

/**
 * Composition middleware that adds persistable widget-update plumbing to a
 * widget list. Each widget family has its own persistence strategy (see
 * `widget-persistence-strategies`): charts wire `styleOptions.navigator.onScrollerChange`
 * when a navigator exists and `styleOptions.columns.onColumnsResize` for table charts with
 * resizable columns; custom widgets wire `onChange` for `visualizationState/changed`.
 * Families without a strategy persist nothing. Each injected handler:
 *
 * 1. Applies the update optimistically to local widget state (the parent
 *    `useComposedDashboardInternal` re-renders with the new value).
 * 2. Schedules a debounced (500 ms) call to `persistence.updateWidget` with
 *    a {@link WidgetPropsUpdate}-shaped payload.
 * 3. Calls the widget's original callback (if any) with the same arguments.
 *
 * When `persistence` is `undefined`, the optimistic apply still runs (so
 * visualizations behave correctly in read-only mode) and the persist call
 * is skipped.
 *
 * Errors during persistence are logged via `console.error`; the hook does
 * not roll back local state.
 *
 * @param widgets - The composed widget list.
 * @param setWidgets - Updates the composed widget list (used for the optimistic apply).
 * @param persistence - The persistence manager; `undefined` skips the persist call.
 * @returns The widgets with the persistence handlers injected.
 */
export function useWidgetUpdatesPersistence(
  widgets: WidgetProps[],
  setWidgets: (updater: (prev: WidgetProps[]) => WidgetProps[]) => void,
  persistence?: Persistence,
): { widgets: WidgetProps[] } {
  const debouncersRef = useRef(new Map<string, DebouncedSaver>());
  // Per-widget accumulator of not-yet-flushed updates. Multiple updates emitted
  // within a single debounce window (e.g. a plugin changing `styleOptions` and
  // `customOptions` in the same handler) are deep-merged here so none is lost —
  // `debounce` alone keeps only the last call's arguments.
  const pendingRef = useRef(new Map<string, WidgetPropsUpdate>());

  useEffect(() => {
    const debouncers = debouncersRef.current;
    const pending = pendingRef.current;
    return () => {
      debouncers.forEach((d) => d.cancel());
      debouncers.clear();
      pending.clear();
    };
  }, [persistence]);

  const emit = useCallback(
    (oid: string, update: WidgetPropsUpdate) => {
      setWidgets((prev) => prev.map((w) => (w.id === oid ? applyOptimistic(w, update) : w)));
      if (!persistence) return;
      pendingRef.current.set(oid, mergeUpdates(pendingRef.current.get(oid), update));
      let saver = debouncersRef.current.get(oid);
      if (!saver) {
        saver = debounce(() => {
          const pendingUpdate = pendingRef.current.get(oid);
          pendingRef.current.delete(oid);
          if (!pendingUpdate) return;
          void persistence.updateWidget(oid, pendingUpdate).catch((err) => {
            console.error('[useWidgetUpdatesPersistence] updateWidget failed:', err);
          });
        }, DEBOUNCE_MS);
        debouncersRef.current.set(oid, saver);
      }
      saver();
    },
    [persistence, setWidgets],
  );

  const wiredWidgets = useMemo(
    () => widgets.map((widget) => wireWidget(widget, (update) => emit(widget.id, update))),
    [widgets, emit],
  );

  return { widgets: wiredWidgets };
}

/**
 * Injects the persistence handlers of the widget's family.
 *
 * @param widget - The widget props.
 * @param emit - Emits a persistable update for this widget.
 * @returns The wired widget, or the same object when its family has no strategy.
 */
function wireWidget(widget: WidgetProps, emit: (update: WidgetPropsUpdate) => void): WidgetProps {
  return persistenceStrategyOf(widget)?.wire(widget, emit) ?? widget;
}

/**
 * Deep-merges two persistable updates so distinct fields emitted within the same
 * debounce window are all retained (see {@link deepMerge} for the semantics).
 *
 * @param prev - The pending update, if any.
 * @param next - The new update.
 * @returns The merged update.
 */
function mergeUpdates(
  prev: WidgetPropsUpdate | undefined,
  next: WidgetPropsUpdate,
): WidgetPropsUpdate {
  return prev ? deepMerge(prev, next) : next;
}

/**
 * Applies an emitted update to local widget state through the widget's family strategy.
 *
 * @param widget - The widget props.
 * @param update - The emitted update.
 * @returns The updated widget, or the same object when its family has no strategy.
 */
function applyOptimistic(widget: WidgetProps, update: WidgetPropsUpdate): WidgetProps {
  return persistenceStrategyOf(widget)?.apply(widget, update) ?? widget;
}
