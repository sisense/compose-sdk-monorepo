import { filterFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import {
  createFakePersistenceManager,
  FAKE_PERSISTENCE_ERROR,
  type FakePersistenceManager,
} from '@/domains/dashboarding/__test-helpers__/fake-persistence-manager.js';
import { withReplacedWidgetId } from '@/domains/dashboarding/hooks/duplicate-widget/duplicate-widget-utils.js';
import type { DashboardChangeEvent } from '@/domains/dashboarding/types';

import {
  createTestState,
  newPieWidget,
  singleColumnLayout,
} from './__test-helpers__/state-fixtures.js';
import type { DashboardAction } from './actions/index.js';
import { createDispatcher } from './dispatcher.js';
import { isDashboardControllerError } from './errors.js';
import { createPersistenceManagerPort, type DashboardPersistencePort } from './persistence-port.js';
import { createDashboardStore } from './store.js';

const setup = (
  options: { manager?: FakePersistenceManager; port?: DashboardPersistencePort } = {},
) => {
  const store = createDashboardStore(createTestState());
  const events: DashboardChangeEvent[] = [];
  const listener = vi.fn();
  store.subscribe(listener);
  const port =
    options.port ??
    (options.manager ? createPersistenceManagerPort(() => options.manager) : undefined);
  const dispatcher = createDispatcher(store, {
    getPort: () => port,
    announce: (event) => events.push(event),
    hasPersistence: () => Boolean(options.manager ?? options.port),
  });
  return { store, dispatcher, events, listener };
};

const male = () => filterFactory.members(DM.Commerce.Gender, ['Male']);
const addAction = (id: string): DashboardAction => ({
  type: 'widgets/add',
  payload: { widget: newPieWidget(id) },
});
const widgetIds = (store: ReturnType<typeof createDashboardStore>) =>
  store.getState().document.widgets.map(({ id }) => id);

describe('createDispatcher', () => {
  afterEach(() => vi.restoreAllMocks());

  it('DP-01 a no-op notifies nobody, announces nothing and resolves unchanged', async () => {
    const { store, dispatcher, events, listener } = setup();
    const before = store.getState();

    const result = await dispatcher.dispatchInternal({
      type: 'filters/set',
      payload: { filters: [] },
    });

    expect(result).toEqual({ changed: false, action: expect.any(Object), state: before });
    expect(store.getState()).toBe(before);
    expect(listener).not.toHaveBeenCalled();
    expect(events).toEqual([]);
  });

  it('DP-02 a local action commits synchronously, before the returned promise settles', () => {
    const { store, dispatcher, listener } = setup();
    const filters = [male()];

    void dispatcher.dispatchInternal({ type: 'filters/set', payload: { filters } });

    expect(store.getState().document.filters).toBe(filters);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('DP-03 subscribers run after the new state is readable, once per committed change', async () => {
    const { store, dispatcher } = setup();
    const seen: unknown[] = [];
    store.subscribe(() => seen.push(store.getState().document.filters));
    const first = [male()];
    const second = [filterFactory.members(DM.Commerce.Gender, ['Female'])];

    await dispatcher.dispatchInternal({ type: 'filters/set', payload: { filters: first } });
    await dispatcher.dispatchInternal({ type: 'filters/set', payload: { filters: second } });

    expect(seen).toEqual([first, second]);
  });

  it('DP-04 announces the change events of the action', async () => {
    const { dispatcher, events } = setup();
    const layout = singleColumnLayout(['w-pie', 'w-indicator']);

    await dispatcher.dispatchInternal({ type: 'layout/set', payload: { layout } });

    expect(events).toEqual([
      { type: 'widgetsPanel/layout/updated', payload: layout },
      { type: 'widgets/deleted', payload: ['w-line'] },
    ]);
  });

  it('DP-05 sync commits synchronously without announcing or persisting', () => {
    const persist = vi.fn().mockResolvedValue(undefined);
    const { store, dispatcher, events, listener } = setup({ port: { persist, dispose: vi.fn() } });

    dispatcher.sync({ title: 'Synced' });

    expect(store.getState().document.title).toBe('Synced');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(events).toEqual([]);
    expect(persist).not.toHaveBeenCalled();
  });

  it('DP-06 persists a committed local action fire-and-forget with the documents around it', async () => {
    const persist = vi.fn().mockResolvedValue(undefined);
    const { store, dispatcher } = setup({ port: { persist, dispose: vi.fn() } });
    const prev = store.getState().document;
    const action: DashboardAction = {
      type: 'widget/update',
      payload: { widgetId: 'w-pie', delta: { title: 'T' } },
    };

    await dispatcher.dispatchInternal(action);

    expect(persist).toHaveBeenCalledWith(action, prev, store.getState().document);
  });

  it('DP-07 validates public dispatches only and rejects without touching the state', async () => {
    const { store, dispatcher, events, listener } = setup();
    const before = store.getState();
    const unknown: DashboardAction = { type: 'widgets/remove', payload: { widgetIds: ['nope'] } };

    await expect(dispatcher.dispatchPublic(unknown)).rejects.toMatchObject({
      code: 'unknownWidget',
    });
    expect(store.getState()).toBe(before);
    expect(listener).not.toHaveBeenCalled();
    expect(events).toEqual([]);

    // The same action from the hook's own code skips validation (and is a reducer no-op).
    await expect(dispatcher.dispatchInternal(unknown)).resolves.toMatchObject({ changed: false });
  });

  it('DP-08 a persisted add commits the server result after the save and announces it once', async () => {
    const manager = createFakePersistenceManager();
    const { store, dispatcher, events } = setup({ manager });

    const pending = dispatcher.dispatchPublic(addAction('w-new'));
    expect(widgetIds(store)).toEqual(['w-indicator', 'w-pie', 'w-line']);
    await manager.resolveNext();
    const result = await pending;

    expect(widgetIds(store)).toEqual(['w-indicator', 'w-pie', 'w-line', 'server-1']);
    expect(result.changed).toBe(true);
    expect(result.action).toMatchObject({ payload: { widget: { id: 'server-1' } } });
    expect(events).toEqual([
      {
        type: 'widgets/added',
        payload: {
          widget: expect.objectContaining({ id: 'server-1' }),
          widgetsPanelLayout: store.getState().document.layout,
        },
      },
    ]);
  });

  it('DP-09 a failed add rejects with persistenceFailed, commits and announces nothing', async () => {
    const manager = createFakePersistenceManager({ addWidget: 'reject' });
    const { store, dispatcher, events, listener } = setup({ manager });
    const before = store.getState();

    const pending = dispatcher.dispatchPublic(addAction('w-new'));
    await manager.resolveNext();
    const error = await pending.catch((e: unknown) => e);

    expect(isDashboardControllerError(error) && error.code).toBe('persistenceFailed');
    expect(isDashboardControllerError(error) && error.cause).toBe(FAKE_PERSISTENCE_ERROR);
    expect(store.getState()).toBe(before);
    expect(listener).not.toHaveBeenCalled();
    expect(events).toEqual([]);
  });

  it('DP-10 serializes persisted adds first-in first-out', async () => {
    const manager = createFakePersistenceManager();
    const { store, dispatcher } = setup({ manager });

    const first = dispatcher.dispatchPublic(addAction('w-a'));
    const second = dispatcher.dispatchPublic(addAction('w-b'));
    await manager.resolveNext();
    expect(manager.calls.addWidget.map(({ widget }) => widget.id)).toEqual(['w-a', 'w-b']);
    await manager.resolveNext();
    await Promise.all([first, second]);

    expect(widgetIds(store).slice(-2)).toEqual(['server-1', 'server-2']);
  });

  it('DP-11 local actions commit while an add is in flight; the add commits on top', async () => {
    const manager = createFakePersistenceManager();
    const { store, dispatcher } = setup({ manager });
    const filters = [male()];

    const pending = dispatcher.dispatchPublic(addAction('w-new'));
    await dispatcher.dispatchInternal({ type: 'filters/set', payload: { filters } });
    expect(store.getState().document.filters).toBe(filters);
    await manager.resolveNext();
    await pending;

    expect(store.getState().document.filters).toBe(filters);
    expect(widgetIds(store)).toContain('server-1');
  });

  it('DP-11b a layout change made while an add is in flight survives the add', async () => {
    const manager = createFakePersistenceManager();
    const { store, dispatcher, events } = setup({ manager });
    const moved = singleColumnLayout(['w-pie', 'w-indicator', 'w-line']);

    const pending = dispatcher.dispatchPublic(addAction('w-new'));
    await dispatcher.dispatchInternal({ type: 'layout/set', payload: { layout: moved } });
    await manager.resolveNext();
    await pending;

    const layout = JSON.stringify(store.getState().document.layout);
    expect(layout.indexOf('w-pie')).toBeLessThan(layout.indexOf('w-indicator'));
    expect(layout).toContain('server-1');
    // The save carried the layout from before the move, so the rebased one is announced to be saved.
    expect(events.at(-1)).toEqual({
      type: 'widgetsPanel/layout/updated',
      payload: store.getState().document.layout,
    });
  });

  it('DP-11c an add with no layout change in flight announces no layout update', async () => {
    const manager = createFakePersistenceManager();
    const { dispatcher, events } = setup({ manager });

    const pending = dispatcher.dispatchPublic(addAction('w-new'));
    await manager.resolveNext();
    await pending;

    expect(events.map(({ type }) => type)).toEqual(['widgets/added']);
  });

  it('DP-11d a layout change made while an add is in flight survives the add arriving through the props first', async () => {
    const manager = createFakePersistenceManager();
    const { store, dispatcher, events } = setup({ manager });
    const moved = singleColumnLayout(['w-line', 'w-pie', 'w-indicator']);

    const pending = dispatcher.dispatchPublic(addAction('w-new'));
    await dispatcher.dispatchInternal({ type: 'layout/set', payload: { layout: moved } });
    // `DashboardById` under React 17: the saved add, with the layout it started with, reaches the
    // props before the save resolves.
    const [{ widgetsPanelLayout }] = manager.calls.addWidget;
    dispatcher.sync({
      widgets: [...store.getState().document.widgets, { ...newPieWidget('w-new'), id: 'server-1' }],
      layout: withReplacedWidgetId('w-new', 'server-1')(widgetsPanelLayout),
    });
    await manager.resolveNext();
    const result = await pending;

    const expected = singleColumnLayout(['w-line', 'w-pie', 'w-indicator', 'server-1']);
    expect(result.changed).toBe(true);
    expect(store.getState().document.layout).toEqual(expected);
    expect(events.slice(-2)).toEqual([
      {
        type: 'widgets/added',
        payload: {
          widget: expect.objectContaining({ id: 'server-1' }),
          widgetsPanelLayout: expected,
        },
      },
      { type: 'widgetsPanel/layout/updated', payload: expected },
    ]);
  });

  it('DP-11e a widget removed while an add is in flight stays removed from the layout', async () => {
    const manager = createFakePersistenceManager();
    const { store, dispatcher, events } = setup({ manager });

    const pending = dispatcher.dispatchPublic(addAction('w-new'));
    await dispatcher.dispatchInternal({
      type: 'widgets/remove',
      payload: { widgetIds: ['w-pie'] },
    });
    await manager.resolveNext();
    await pending;

    const { layout } = store.getState().document;
    expect(JSON.stringify(layout)).not.toContain('w-pie');
    expect(JSON.stringify(layout)).toContain('server-1');
    expect(events.at(-1)).toEqual({ type: 'widgetsPanel/layout/updated', payload: layout });
  });

  it('DP-11f an add placed beside a widget stays beside it after the layout changed in flight', async () => {
    const manager = createFakePersistenceManager();
    const { store, dispatcher, events } = setup({ manager });
    const full = (widgetId: string) => ({ cells: [{ widgetId, widthPercentage: 100 }] });
    const half = (widgetId: string) => ({ widgetId, widthPercentage: 50 });
    const layoutOfRows = (
      ...rows: { cells: { widgetId: string; widthPercentage: number }[] }[]
    ) => ({
      columns: [{ widthPercentage: 100, rows }],
    });

    // A duplicate of `w-pie`, placed beside it; the user then reorders the rows.
    const pending = dispatcher.dispatchInternal({
      type: 'widgets/add',
      payload: {
        widget: newPieWidget('w-new'),
        layout: layoutOfRows(
          full('w-indicator'),
          { cells: [half('w-pie'), half('w-new')] },
          full('w-line'),
        ),
      },
    });
    await dispatcher.dispatchInternal({
      type: 'layout/set',
      payload: { layout: singleColumnLayout(['w-line', 'w-pie', 'w-indicator']) },
    });
    await manager.resolveNext();
    await pending;

    const expected = layoutOfRows(
      full('w-line'),
      { cells: [half('w-pie'), half('server-1')] },
      full('w-indicator'),
    );
    expect(store.getState().document.layout).toEqual(expected);
    expect(events.at(-1)).toEqual({ type: 'widgetsPanel/layout/updated', payload: expected });
  });

  it('DP-12 a batch notifies once and announces each member', async () => {
    const { dispatcher, events, listener } = setup();
    const filters = [male()];

    await dispatcher.dispatchInternal({
      type: 'batch',
      payload: {
        actions: [
          { type: 'filters/set', payload: { filters } },
          {
            type: 'widgetOptions/set',
            payload: { widgetId: 'w-line', patch: { jtdConfig: undefined } },
          },
          { type: 'widgets/remove', payload: { widgetIds: ['w-indicator'] } },
        ],
      },
    });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(events.map(({ type }) => type)).toEqual([
      'filters/updated',
      'widgets/deleted',
      'widgetsPanel/layout/updated',
    ]);
  });

  it('DP-13 an add whose result arrived through the props first still commits once and announces once', async () => {
    const manager = createFakePersistenceManager();
    const { store, dispatcher, events } = setup({ manager });

    const pending = dispatcher.dispatchPublic(addAction('w-new'));
    // The DashboardById echo: the model update reaches the props before the add commits.
    const [{ widgetsPanelLayout }] = manager.calls.addWidget;
    const serverLayout = withReplacedWidgetId('w-new', 'server-1')(widgetsPanelLayout);
    dispatcher.sync({
      widgets: [...store.getState().document.widgets, { ...newPieWidget('w-new'), id: 'server-1' }],
      layout: serverLayout,
    });
    await manager.resolveNext();
    const result = await pending;

    expect(result.changed).toBe(false);
    expect(widgetIds(store)).toEqual(['w-indicator', 'w-pie', 'w-line', 'server-1']);
    expect(events).toEqual([
      {
        type: 'widgets/added',
        payload: {
          widget: expect.objectContaining({ id: 'server-1' }),
          widgetsPanelLayout: serverLayout,
        },
      },
    ]);
  });

  it('DP-14 rejects every dispatch with disposed after dispose', async () => {
    const { store, dispatcher } = setup();
    const before = store.getState();
    dispatcher.dispose();

    await expect(
      dispatcher.dispatchInternal({ type: 'filters/set', payload: { filters: [male()] } }),
    ).rejects.toMatchObject({ code: 'disposed' });
    expect(store.getState()).toBe(before);
  });
});
