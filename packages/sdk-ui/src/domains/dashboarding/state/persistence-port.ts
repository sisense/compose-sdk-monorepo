import debounce from 'lodash-es/debounce';

import type {
  SpecificWidgetOptions,
  WidgetsPanelLayout,
} from '@/domains/dashboarding/dashboard-model';
import type { TabberConfig } from '@/domains/dashboarding/hooks/use-tabber';
import {
  type LooseWidgetDelta,
  persistenceStrategyOf,
  WIDGET_PERSISTENCE_STRATEGIES,
  type WidgetPersistenceStrategies,
} from '@/domains/dashboarding/hooks/widget-persistence-strategies';
import { deepMerge } from '@/domains/dashboarding/persistence/deep-merge';
import type {
  DashboardPersistenceManager,
  WidgetPropsUpdate,
} from '@/domains/dashboarding/persistence/types';
import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import type { DashboardInternalAction } from './actions/index.js';
import type { DashboardDocument } from './types.js';

/**
 * What the backend may correct after a write. Phase 1: the `addWidget` manager result.
 */
export type DocumentCorrection = {
  widget?: WidgetProps;
  layout?: WidgetsPanelLayout;
  widgetOptions?: SpecificWidgetOptions;
  tabberConfig?: TabberConfig;
};

/**
 * Where committed dashboard changes are written.
 */
export type DashboardPersistencePort = {
  /** Resolves when the backend accepted the write (awaited actions) or after scheduling it (fire-and-forget). */
  persist: (
    action: DashboardInternalAction,
    prev: DashboardDocument,
    next: DashboardDocument,
  ) => Promise<DocumentCorrection | void>;
  /** Flushes pending debounced writes, then stops accepting new ones. */
  dispose: () => Promise<void>;
};

/** Debounce window of visualization-originated widget updates (scroll, column widths, plugin state). */
const WIDGET_UPDATE_DEBOUNCE_MS = 500;

/**
 * Picks the subset of a widget delta that persists through `DashboardPersistenceManager.updateWidget`:
 * the title, which every family persists, plus whatever the widget's family persistence strategy
 * keeps (`persistable`) — the navigator scroll position and table column widths for charts, the
 * whole `styleOptions` and `customOptions` bags for custom widgets. The single source of truth for
 * "what persists through `updateWidget`"; the per-family part of that rule lives in one table.
 *
 * Without a widget there is no family, so only the title persists: a delta cannot be read against a
 * family rule that is unknown.
 *
 * @param delta - The widget delta.
 * @param widget - The widget the delta applies to (its family decides what persists).
 * @param strategies - The persistence strategies by family.
 * @returns The persistable update, or `undefined` when nothing in the delta persists.
 */
export function toWidgetPropsUpdate(
  delta: Partial<WidgetProps> | WidgetPropsUpdate,
  widget?: WidgetProps,
  strategies: WidgetPersistenceStrategies = WIDGET_PERSISTENCE_STRATEGIES,
): WidgetPropsUpdate | undefined {
  const looseDelta = delta as LooseWidgetDelta;
  const { title } = looseDelta;
  const strategy = widget && persistenceStrategyOf(widget, strategies);

  const update: WidgetPropsUpdate = {
    ...(typeof title === 'string' && { title }),
    ...strategy?.persistable(looseDelta),
  };
  return Object.keys(update).length ? update : undefined;
}

/**
 * The settings of a filter widget that its whole-widget save carries, as the document holds them.
 *
 * @param document - The dashboard document.
 * @param widgetId - The filter widget.
 * @returns Its dimensions, type, ranking measure and dimension filters; nothing for another widget.
 */
const filterWidgetSettingsOf = (document: DashboardDocument, widgetId: string) => {
  const widget = document.widgets.find((w) => w.id === widgetId);
  if (!widget || !isFilterWidgetProps(widget)) return {};
  const { dimensions, filterType, rankBy, dimensionFilters } = widget;
  return Object.fromEntries(
    Object.entries({ dimensions, filterType, rankBy, dimensionFilters }).filter(
      ([, value]) => value !== undefined,
    ),
  );
};

/**
 * Creates the Phase 1 persistence port over a {@link DashboardPersistenceManager}. The manager is
 * read at call time, so a pending debounced update is written through the manager current when
 * it flushes, not the one current when it was scheduled.
 *
 * - `widgets/add` awaits `manager.addWidget` and returns its result as a correction.
 * - `widget/update` and `widget/viewState/merge` persist the {@link toWidgetPropsUpdate} subset:
 *   a title or a filter widget update immediately (after flushing that widget's pending update),
 *   anything else debounced per widget (500 ms) with updates of the same window deep-merged. A
 *   filter widget update carries the widget's settings as the store holds them after the change,
 *   and waits for that widget's previous filter write.
 * - The `widget/update` members of a `batch` persist as they would alone.
 * - Everything else is not persisted here (it flows through `onChange` in Phase 1).
 *
 * @param getManager - Returns the current persistence manager, if any.
 * @returns The port.
 */
export function createPersistenceManagerPort(
  getManager: () => DashboardPersistenceManager | undefined,
): DashboardPersistencePort {
  const pending = new Map<string, WidgetPropsUpdate>();
  const debouncers = new Map<string, ReturnType<typeof debounce>>();
  // A filter widget's writes in flight, by widget: each sends the whole widget, so the next one
  // waits for it, or an older body landing last would undo the newer one on the server.
  const filterWrites = new Map<string, Promise<unknown>>();
  let isDisposed = false;

  const logWriteFailure = (error: unknown) => {
    console.error('[DashboardPersistencePort] updateWidget failed:', error);
  };

  const write = (widgetId: string, update: WidgetPropsUpdate) => {
    const manager = getManager();
    if (!manager) return;
    manager.updateWidget(widgetId, update).catch(logWriteFailure);
  };

  const writeFilterWidget = (widgetId: string, update: WidgetPropsUpdate) => {
    const previous = filterWrites.get(widgetId);
    const send = () => getManager()?.updateWidget(widgetId, update);
    const sent = (previous ? previous.then(send) : Promise.resolve(send())).catch(logWriteFailure);
    filterWrites.set(widgetId, sent);
    void sent.then(() => {
      if (filterWrites.get(widgetId) === sent) filterWrites.delete(widgetId);
    });
  };

  const flushWidget = (widgetId: string) => {
    const update = pending.get(widgetId);
    pending.delete(widgetId);
    if (update) write(widgetId, update);
  };

  const schedule = (widgetId: string, update: WidgetPropsUpdate) => {
    const previous = pending.get(widgetId);
    pending.set(widgetId, previous ? deepMerge(previous, update) : update);
    let debouncer = debouncers.get(widgetId);
    if (!debouncer) {
      debouncer = debounce(() => flushWidget(widgetId), WIDGET_UPDATE_DEBOUNCE_MS);
      debouncers.set(widgetId, debouncer);
    }
    debouncer();
  };

  const persistWidgetUpdate = (
    widgetId: string,
    delta: Partial<WidgetProps> | WidgetPropsUpdate,
    prev: DashboardDocument,
    next: DashboardDocument,
  ) => {
    const widget = prev.widgets.find((w) => w.id === widgetId);
    const update = toWidgetPropsUpdate(delta, widget);
    if (!update) return;
    // A filter widget is saved whole, so the write carries the widget's settings as the store holds
    // them after this change — every earlier change included — not only this delta; and it is
    // written at once, since its dimension list is built of class instances a deep merge would
    // flatten.
    if (update.filterWidget !== undefined) {
      debouncers.get(widgetId)?.cancel();
      flushWidget(widgetId);
      writeFilterWidget(widgetId, {
        ...update,
        filterWidget: { ...update.filterWidget, ...filterWidgetSettingsOf(next, widgetId) },
      });
      return;
    }
    if (update.title !== undefined) {
      debouncers.get(widgetId)?.cancel();
      flushWidget(widgetId);
      write(widgetId, update);
    } else {
      schedule(widgetId, update);
    }
  };

  return {
    async persist(action, prev, next) {
      if (isDisposed || !getManager()) return undefined;
      switch (action.type) {
        case 'widgets/add': {
          const manager = getManager();
          if (!manager) return undefined;
          const { widget, layout, widgetOptions, tabberConfig } = action.payload;
          const result = await manager.addWidget(
            widget,
            layout ?? next.layout,
            widgetOptions,
            tabberConfig,
          );
          return {
            widget: result.widget,
            layout: result.widgetsPanelLayout,
            widgetOptions: result.widgetOptions,
            tabberConfig: result.tabberConfig,
          };
        }
        case 'widget/update':
          persistWidgetUpdate(action.payload.widgetId, action.payload.delta, prev, next);
          return undefined;
        case 'widget/viewState/merge':
          persistWidgetUpdate(action.payload.widgetId, action.payload.update, prev, next);
          return undefined;
        // The widget updates of a batch — the types filter widgets take with the filters a
        // selection writes — persist as they would alone.
        case 'batch':
          action.payload.actions.forEach((member) => {
            if (member.type === 'widget/update') {
              persistWidgetUpdate(member.payload.widgetId, member.payload.delta, prev, next);
            }
          });
          return undefined;
        default:
          return undefined;
      }
    },
    dispose() {
      if (!isDisposed) {
        debouncers.forEach((debouncer) => debouncer.flush());
        debouncers.clear();
        isDisposed = true;
      }
      return Promise.resolve();
    },
  };
}
