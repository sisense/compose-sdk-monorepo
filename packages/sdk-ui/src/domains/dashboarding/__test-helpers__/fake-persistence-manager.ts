import type {
  SpecificWidgetOptions,
  WidgetsPanelLayout,
} from '@/domains/dashboarding/dashboard-model';
import { withReplacedWidgetId } from '@/domains/dashboarding/hooks/duplicate-widget/duplicate-widget-utils.js';
import type { TabberConfig } from '@/domains/dashboarding/hooks/use-tabber.js';
import type {
  DashboardPersistenceManager,
  WidgetPropsUpdate,
} from '@/domains/dashboarding/persistence/types.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

type Outcome = 'resolve' | 'reject';

/** Arguments of one `addWidget` call, as received. */
export type AddWidgetCall = {
  widget: WidgetProps;
  widgetsPanelLayout: WidgetsPanelLayout;
  widgetOptions?: SpecificWidgetOptions;
  tabberConfig?: TabberConfig;
};

/** Arguments of one `updateWidget` call, as received. */
export type UpdateWidgetCall = {
  widgetOid: string;
  update: WidgetPropsUpdate;
};

type AddWidgetResult = Awaited<ReturnType<DashboardPersistenceManager['addWidget']>>;

/** A {@link DashboardPersistenceManager} test double that records calls and defers `addWidget`. */
export type FakePersistenceManager = DashboardPersistenceManager & {
  /** Every call received so far, in order. */
  calls: { addWidget: AddWidgetCall[]; updateWidget: UpdateWidgetCall[] };
  /**
   * Settles the oldest pending `addWidget` call (resolves or rejects per the configured outcome)
   * and waits for the microtasks queued by its settlement to run.
   */
  resolveNext(): Promise<void>;
};

/** Enough microtask turns for an `await` / `.then().catch()` chain on the settled promise. */
const MICROTASK_FLUSH_DEPTH = 10;

/** Error `addWidget` / `updateWidget` reject with when configured to reject. */
export const FAKE_PERSISTENCE_ERROR = new Error('fake persistence failure');

/**
 * Creates a {@link FakePersistenceManager}.
 *
 * `addWidget` stays pending until {@link FakePersistenceManager.resolveNext} is called, so a test
 * can observe the state before and after the server answers. On resolve it re-keys the widget to
 * `${serverIdPrefix}${n}` (n counts from 1) and swaps the id in the layout, mirroring the
 * persistence middleware. `updateWidget` settles immediately.
 *
 * @param opts - Outcome of each method and the server id prefix (`'server-'` by default).
 * @returns The fake persistence manager.
 */
export function createFakePersistenceManager(
  opts: { addWidget?: Outcome; updateWidget?: Outcome; serverIdPrefix?: string } = {},
): FakePersistenceManager {
  const { addWidget: addOutcome = 'resolve', updateWidget: updateOutcome = 'resolve' } = opts;
  const serverIdPrefix = opts.serverIdPrefix ?? 'server-';
  const calls: FakePersistenceManager['calls'] = { addWidget: [], updateWidget: [] };
  const pending: Array<() => void> = [];
  let serverIdCounter = 0;

  const addWidget = vi.fn<DashboardPersistenceManager['addWidget']>(
    (widget, widgetsPanelLayout, widgetOptions, tabberConfig) => {
      calls.addWidget.push({ widget, widgetsPanelLayout, widgetOptions, tabberConfig });
      return new Promise<AddWidgetResult>((resolve, reject) => {
        pending.push(() => {
          if (addOutcome === 'reject') {
            reject(FAKE_PERSISTENCE_ERROR);
            return;
          }
          serverIdCounter += 1;
          const serverId = `${serverIdPrefix}${serverIdCounter}`;
          resolve({
            widget: { ...widget, id: serverId },
            widgetsPanelLayout: withReplacedWidgetId(widget.id, serverId)(widgetsPanelLayout),
            widgetOptions,
            tabberConfig,
          });
        });
      });
    },
  );

  const updateWidget = vi.fn<DashboardPersistenceManager['updateWidget']>((widgetOid, update) => {
    calls.updateWidget.push({ widgetOid, update });
    return updateOutcome === 'reject' ? Promise.reject(FAKE_PERSISTENCE_ERROR) : Promise.resolve();
  });

  const resolveNext = async () => {
    const settle = pending.shift();
    if (!settle) throw new Error('resolveNext: no pending addWidget call');
    settle();
    // Let the caller's `.then` / `await` continuations run before returning. Microtasks only, so
    // this also works under fake timers.
    for (let i = 0; i < MICROTASK_FLUSH_DEPTH; i += 1) {
      await Promise.resolve();
    }
  };

  return { addWidget, updateWidget, calls, resolveNext };
}
