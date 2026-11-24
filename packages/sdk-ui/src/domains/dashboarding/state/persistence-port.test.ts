import { act } from 'react';

import {
  createFakePersistenceManager,
  FAKE_PERSISTENCE_ERROR,
} from '@/domains/dashboarding/__test-helpers__/fake-persistence-manager.js';
import { chartPersistenceStrategy } from '@/domains/dashboarding/hooks/widget-persistence-strategies/chart-persistence-strategy';
import type { WidgetPersistenceStrategies } from '@/domains/dashboarding/hooks/widget-persistence-strategies/types';
import type { DashboardPersistenceManager } from '@/domains/dashboarding/persistence/types';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import {
  createTestState,
  newPieWidget,
  singleColumnLayout,
} from './__test-helpers__/state-fixtures.js';
import type { DashboardInternalAction } from './actions/index.js';
import { createPersistenceManagerPort, toWidgetPropsUpdate } from './persistence-port.js';
import { reduceDashboard } from './reducer.js';

const customWidget: WidgetProps = {
  id: 'w-custom',
  widgetType: 'custom',
  customWidgetType: 'my-plugin',
  dataOptions: {},
};

const persistAction = (
  port: ReturnType<typeof createPersistenceManagerPort>,
  action: DashboardInternalAction,
  state = createTestState(),
) => port.persist(action, state.document, reduceDashboard(state, action).document);

const scroll = (min: number, max: number): DashboardInternalAction => ({
  type: 'widget/viewState/merge',
  payload: {
    widgetId: 'w-line',
    update: { styleOptions: { navigator: { scrollerLocation: { min, max } } } },
  },
});

describe('toWidgetPropsUpdate', () => {
  it('maps the title, navigator scroll and table widths of charts and drops the rest', () => {
    const chart = newPieWidget('w');
    expect(toWidgetPropsUpdate({ title: 'T' }, chart)).toEqual({ title: 'T' });
    expect(
      toWidgetPropsUpdate(
        {
          styleOptions: {
            navigator: { enabled: true, scrollerLocation: { min: 1, max: 2 } },
            columns: { widths: [10] },
            legend: { enabled: false },
          },
        },
        chart,
      ),
    ).toEqual({
      styleOptions: {
        navigator: { scrollerLocation: { min: 1, max: 2 } },
        columns: { widths: [10] },
      },
    });
    expect(toWidgetPropsUpdate({ drilldownOptions: {} }, chart)).toBeUndefined();
    expect(toWidgetPropsUpdate({ customOptions: { a: 1 } }, chart)).toBeUndefined();
  });

  it('maps the whole styleOptions and customOptions bags of custom widgets', () => {
    expect(
      toWidgetPropsUpdate(
        { styleOptions: { theme: 'dark' }, customOptions: { page: 2 } },
        customWidget,
      ),
    ).toEqual({ styleOptions: { theme: 'dark' }, customOptions: { page: 2 } });
  });

  it("leaves everything but the title to the widget family's strategy", () => {
    const persistable = vi.fn(() => ({ customOptions: { fromStrategy: true } }));
    const strategies: WidgetPersistenceStrategies = {
      chart: { ...chartPersistenceStrategy, persistable },
    };
    const delta = { title: 'T', styleOptions: { legend: {} } } as Partial<WidgetProps>;

    expect(toWidgetPropsUpdate(delta, newPieWidget('w'), strategies)).toEqual({
      title: 'T',
      customOptions: { fromStrategy: true },
    });
    expect(persistable).toHaveBeenCalledWith(delta);
  });

  it('maps only the title of a family with no strategy, and of an unknown widget', () => {
    const pivot = { id: 'w-pivot', widgetType: 'pivot', dataOptions: {} } as WidgetProps;
    const delta = {
      title: 'T',
      styleOptions: { navigator: { scrollerLocation: { min: 1, max: 2 } } },
    } as Partial<WidgetProps>;

    expect(toWidgetPropsUpdate(delta, pivot)).toEqual({ title: 'T' });
    expect(toWidgetPropsUpdate(delta)).toEqual({ title: 'T' });
  });
});

describe('createPersistenceManagerPort', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('PP-01 awaits addWidget with the candidate layout and returns the server result as a correction', async () => {
    const manager = createFakePersistenceManager();
    const port = createPersistenceManagerPort(() => manager);
    const state = createTestState();
    const action: DashboardInternalAction = {
      type: 'widgets/add',
      payload: { widget: newPieWidget('w-new'), widgetOptions: { filtersOptions: {} } },
    };
    const next = reduceDashboard(state, action);

    const pending = port.persist(action, state.document, next.document);
    expect(manager.calls.addWidget).toEqual([
      {
        widget: newPieWidget('w-new'),
        widgetsPanelLayout: next.document.layout,
        widgetOptions: { filtersOptions: {} },
        tabberConfig: undefined,
      },
    ]);
    await manager.resolveNext();

    await expect(pending).resolves.toEqual({
      widget: { ...newPieWidget('w-new'), id: 'server-1' },
      layout: expect.objectContaining({ columns: expect.any(Array) }),
      widgetOptions: { filtersOptions: {} },
      tabberConfig: undefined,
    });
  });

  it('PP-02 propagates an addWidget rejection', async () => {
    const manager = createFakePersistenceManager({ addWidget: 'reject' });
    const port = createPersistenceManagerPort(() => manager);

    const pending = persistAction(port, {
      type: 'widgets/add',
      payload: { widget: newPieWidget('w-new') },
    });
    await manager.resolveNext();

    await expect(pending).rejects.toBe(FAKE_PERSISTENCE_ERROR);
  });

  it('PP-03 writes a title immediately, after flushing the pending update of that widget', () => {
    vi.useFakeTimers();
    const manager = createFakePersistenceManager();
    const port = createPersistenceManagerPort(() => manager);

    void persistAction(port, scroll(1, 2));
    void persistAction(port, {
      type: 'widget/update',
      payload: { widgetId: 'w-line', delta: { title: 'Renamed' } },
    });

    expect(manager.calls.updateWidget).toEqual([
      {
        widgetOid: 'w-line',
        update: { styleOptions: { navigator: { scrollerLocation: { min: 1, max: 2 } } } },
      },
      { widgetOid: 'w-line', update: { title: 'Renamed' } },
    ]);
    vi.advanceTimersByTime(1000);
    expect(manager.calls.updateWidget).toHaveLength(2);
  });

  it('PP-04 debounces other updates per widget and merges the updates of one window', () => {
    vi.useFakeTimers();
    const manager = createFakePersistenceManager();
    const port = createPersistenceManagerPort(() => manager);

    void persistAction(port, scroll(1, 2));
    vi.advanceTimersByTime(200);
    void persistAction(port, scroll(3, 4));
    expect(manager.updateWidget).not.toHaveBeenCalled();
    vi.advanceTimersByTime(500);

    expect(manager.calls.updateWidget).toEqual([
      {
        widgetOid: 'w-line',
        update: { styleOptions: { navigator: { scrollerLocation: { min: 3, max: 4 } } } },
      },
    ]);
  });

  it('PP-05 writes a pending update through the manager current at flush time', () => {
    vi.useFakeTimers();
    const first = createFakePersistenceManager();
    const second = createFakePersistenceManager();
    let current: DashboardPersistenceManager = first;
    const port = createPersistenceManagerPort(() => current);

    void persistAction(port, scroll(1, 2));
    current = second;
    vi.advanceTimersByTime(500);

    expect(first.updateWidget).not.toHaveBeenCalled();
    expect(second.updateWidget).toHaveBeenCalledTimes(1);
  });

  it('PP-06 dispose flushes pending updates and stops accepting new ones', async () => {
    vi.useFakeTimers();
    const manager = createFakePersistenceManager();
    const port = createPersistenceManagerPort(() => manager);

    void persistAction(port, scroll(1, 2));
    await port.dispose();
    expect(manager.updateWidget).toHaveBeenCalledTimes(1);

    void persistAction(port, scroll(3, 4));
    await expect(
      persistAction(port, { type: 'widgets/add', payload: { widget: newPieWidget('w-new') } }),
    ).resolves.toBeUndefined();
    vi.advanceTimersByTime(1000);
    expect(manager.updateWidget).toHaveBeenCalledTimes(1);
    expect(manager.addWidget).not.toHaveBeenCalled();
  });

  it('PP-07 logs an updateWidget rejection', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const manager = createFakePersistenceManager({ updateWidget: 'reject' });
    const port = createPersistenceManagerPort(() => manager);

    await act(() =>
      persistAction(port, {
        type: 'widget/update',
        payload: { widgetId: 'w-pie', delta: { title: 'T' } },
      }),
    );

    expect(consoleError).toHaveBeenCalledWith(
      '[DashboardPersistencePort] updateWidget failed:',
      FAKE_PERSISTENCE_ERROR,
    );
  });

  it('PP-08 persists nothing without a manager, for unmapped deltas, or for other actions', async () => {
    vi.useFakeTimers();
    const manager = createFakePersistenceManager();
    const withoutManager = createPersistenceManagerPort(() => undefined);
    const port = createPersistenceManagerPort(() => manager);

    await expect(persistAction(withoutManager, scroll(1, 2))).resolves.toBeUndefined();
    await expect(
      persistAction(port, {
        type: 'widget/update',
        payload: { widgetId: 'w-pie', delta: { drilldownOptions: {} } },
      }),
    ).resolves.toBeUndefined();
    await expect(
      persistAction(port, {
        type: 'layout/set',
        payload: { layout: singleColumnLayout(['w-pie']) },
      }),
    ).resolves.toBeUndefined();
    await expect(
      persistAction(port, { type: 'filters/set', payload: { filters: [] } }),
    ).resolves.toBeUndefined();
    vi.advanceTimersByTime(1000);

    expect(manager.addWidget).not.toHaveBeenCalled();
    expect(manager.updateWidget).not.toHaveBeenCalled();
  });
});
