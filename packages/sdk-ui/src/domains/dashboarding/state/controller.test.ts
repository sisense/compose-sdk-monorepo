import { filterFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { createFakePersistenceManager } from '@/domains/dashboarding/__test-helpers__/fake-persistence-manager.js';
import type { DashboardUserAuth } from '@/domains/dashboarding/dashboard-model';
import { WidgetDefinitionRegistry } from '@/domains/widgets/widget-definitions';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';

import {
  createTestState,
  newPieWidget,
  singleColumnLayout,
} from './__test-helpers__/state-fixtures.js';
import { createDashboardController, getDashboardControllerInternals } from './controller.js';
import { createDispatcher } from './dispatcher.js';
import { isDashboardControllerError } from './errors.js';
import { initialStateFromProps } from './initial-state.js';
import { createPersistenceManagerPort } from './persistence-port.js';
import { createDashboardStore } from './store.js';

const setup = ({ withPersistence = false } = {}) => {
  const announce = vi.fn();
  const store = createDashboardStore(createTestState({ defaultDataSource: undefined }));
  const manager = createFakePersistenceManager();
  const port = createPersistenceManagerPort(() => manager);
  const dispatcher = createDispatcher(store, {
    getPort: () => (withPersistence ? port : undefined),
    announce,
    hasPersistence: () => withPersistence,
  });
  const dispatch = vi.spyOn(dispatcher, 'dispatchPublic');
  const controller = createDashboardController({
    store,
    dispatcher,
    getDefaultDataSources: () => [undefined, DM.DataSource],
    getWidgetRegistry: () => new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS),
  });
  return { store, controller, dispatch, manager, announce };
};

describe('createDashboardController', () => {
  it('CO-01 getState returns the raw document, userAuth and isEditing as one stable frozen object', async () => {
    const userAuth = { dashboards: { toggle_edit_mode: true } } as DashboardUserAuth;
    const store = createDashboardStore(initialStateFromProps({ widgets: [] }, userAuth));
    const controller = createDashboardController({
      store,
      dispatcher: createDispatcher(store, {
        getPort: () => undefined,
        announce: vi.fn(),
        hasPersistence: () => false,
      }),
      getDefaultDataSources: () => [],
      getWidgetRegistry: () => new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS),
    });

    const first = controller.getState();
    expect(first).toEqual({ document: store.getState().document, userAuth, isEditing: false });
    expect(Object.isFrozen(first)).toBe(true);
    expect(controller.getState()).toBe(first);

    await getDashboardControllerInternals(controller).dispatch({
      type: 'editMode/set',
      payload: { isEditing: true },
    });
    expect(controller.getState()).not.toBe(first);
    expect(controller.getState().isEditing).toBe(true);
  });

  it('CO-02 subscribe passes the new state and returns the unsubscribe', async () => {
    const { controller } = setup();
    const listener = vi.fn();
    const unsubscribe = controller.subscribe(listener);
    const filters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];

    await controller.setFilters(filters);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(controller.getState());
    expect(controller.getState().document.filters).toBe(filters);

    unsubscribe();
    await controller.setFilters([]);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('CO-03 addWidget resolves a missing data source and dispatches widgets/add as a public action', async () => {
    const { controller, dispatch } = setup();

    await expect(controller.addWidget(newPieWidget('w-new'))).resolves.toEqual({
      widgetId: 'w-new',
    });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'widgets/add',
      payload: { widget: { ...newPieWidget('w-new'), dataSource: DM.DataSource } },
    });
  });

  it('CO-04 addWidget forwards the layout, widget options and tabber config', async () => {
    const { controller, dispatch } = setup();
    const layout = singleColumnLayout(['w-new', 'w-indicator', 'w-pie', 'w-line']);
    const widgetOptions = { filtersOptions: { applyMode: 'filter' as const } };
    const tabberConfig = { tabs: [{ displayWidgetIds: ['w-pie'] }] };

    await controller.addWidget(newPieWidget('w-new'), {
      widgetsPanelLayout: layout,
      widgetOptions,
      tabberConfig,
    });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'widgets/add',
      payload: expect.objectContaining({ layout, widgetOptions, tabberConfig }),
    });
  });

  it('CO-05 addWidget resolves the persisted id when the dashboard persists changes', async () => {
    const { controller, manager } = setup({ withPersistence: true });

    const pending = controller.addWidget(newPieWidget('w-new'));
    await manager.resolveNext();

    await expect(pending).resolves.toEqual({ widgetId: 'server-1' });
  });

  it('CO-06 updateWidget dispatches a shallow widget/update and resolves void', async () => {
    const { controller, dispatch } = setup();

    await expect(controller.updateWidget('w-pie', { title: 'T' })).resolves.toBeUndefined();

    expect(dispatch).toHaveBeenCalledWith({
      type: 'widget/update',
      payload: { widgetId: 'w-pie', delta: { title: 'T' } },
    });
    expect((controller.getState().document.widgets[1] as { title?: string }).title).toBe('T');
  });

  it('CO-07 removeWidgets dispatches widgets/remove', async () => {
    const { controller, dispatch } = setup();

    await controller.removeWidgets(['w-line']);

    expect(dispatch).toHaveBeenCalledWith({
      type: 'widgets/remove',
      payload: { widgetIds: ['w-line'] },
    });
    expect(controller.getState().document.widgets.map(({ id }) => id)).toEqual([
      'w-indicator',
      'w-pie',
    ]);
  });

  it('CO-08 setWidgetsLayout dispatches layout/set', async () => {
    const { controller, dispatch } = setup();
    const layout = singleColumnLayout(['w-line', 'w-pie', 'w-indicator']);

    await controller.setWidgetsLayout(layout);

    expect(dispatch).toHaveBeenCalledWith({ type: 'layout/set', payload: { layout } });
    expect(controller.getState().document.layout).toBe(layout);
  });

  it('CO-09 setFilters dispatches filters/set', async () => {
    const { controller, dispatch } = setup();
    const filters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];

    await controller.setFilters(filters);

    expect(dispatch).toHaveBeenCalledWith({ type: 'filters/set', payload: { filters } });
    expect(controller.getState().document.filters).toBe(filters);
  });

  it('CO-10 surfaces validation rejections unchanged', async () => {
    const { controller } = setup();

    await expect(controller.removeWidgets(['nope'])).rejects.toMatchObject({
      code: 'unknownWidget',
    });
    await expect(
      controller.addWidget({
        id: 'w-pie',
        widgetType: 'chart',
        chartType: 'pie',
        dataOptions: { category: [DM.Commerce.Gender], value: [] },
        title: 'different',
      }),
    ).rejects.toMatchObject({ code: 'duplicateWidgetId' });
    await expect(
      controller.setWidgetsLayout(singleColumnLayout(['w-pie', 'w-pie'])),
    ).rejects.toMatchObject({ code: 'invalidLayout' });
  });

  it('CO-11 internals dispatch without validation', async () => {
    const { controller, dispatch } = setup();
    const action = { type: 'widgets/remove', payload: { widgetIds: ['nope'] } } as const;

    await expect(
      getDashboardControllerInternals(controller).dispatch(action),
    ).resolves.toMatchObject({
      changed: false,
    });
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('CO-12 dispose marks the controller disposed and rejects every call', async () => {
    const { controller, store } = setup();
    const listener = vi.fn();
    controller.subscribe(listener);
    const document = controller.getState().document;

    controller.dispose();
    controller.dispose();

    expect(controller.isDisposed).toBe(true);
    expect(store.getState().session.status).toBe('disposed');
    expect(listener).not.toHaveBeenCalled();
    expect(controller.getState().document).toBe(document);
    const calls = [
      controller.addWidget(newPieWidget('w-new')),
      controller.updateWidget('w-pie', { title: 'T' }),
      controller.removeWidgets(['w-pie']),
      controller.setWidgetsLayout(singleColumnLayout(['w-pie'])),
      controller.setFilters([]),
      controller.dispatch({ type: 'filters/set', payload: { filters: [] } }),
    ];
    const results = await Promise.allSettled(calls);
    expect(
      results.every(
        (r) =>
          r.status === 'rejected' &&
          isDashboardControllerError(r.reason) &&
          r.reason.code === 'disposed',
      ),
    ).toBe(true);
  });

  it.each([
    { type: 'widgetOptions/set', payload: { widgetId: 'w-pie', patch: { filtersOptions: {} } } },
    { type: 'widget/viewState/merge', payload: { widgetId: 'w-pie', update: { title: 'T' } } },
    { type: 'editMode/set', payload: { isEditing: true } },
    { type: 'tabbers/set', payload: { tabbers: { 'w-pie': { tabs: [] } } } },
    { type: 'document/sync', payload: { title: 'Replaced' } },
    {
      type: 'batch',
      payload: { actions: [{ type: 'widgets/add', payload: { widget: newPieWidget('w-new') } }] },
    },
  ])(
    'CO-13 dispatch rejects the internal-only $type with unsupportedAction and changes nothing',
    async (action) => {
      const { controller, store, announce } = setup({ withPersistence: true });
      const before = store.getState();

      // A plain-JS caller bypasses the type; the runtime guard still holds.
      const error = await controller.dispatch(action as never).catch((e: unknown) => e);

      expect(isDashboardControllerError(error) && error.code).toBe('unsupportedAction');
      expect(isDashboardControllerError(error) && error.action).toBeUndefined();
      expect(store.getState()).toBe(before);
      expect(announce).not.toHaveBeenCalled();
    },
  );

  it('CO-14 dispatch rejects a value that is not an action with unsupportedAction', async () => {
    const { controller } = setup();

    await expect(controller.dispatch(null as never)).rejects.toMatchObject({
      code: 'unsupportedAction',
    });
    await expect(
      controller.dispatch({ type: 'toString', payload: {} } as never),
    ).rejects.toMatchObject({ code: 'unsupportedAction' });
  });

  it('CO-15 dispatch resolves with the public snapshot, not the store state', async () => {
    const { controller, store } = setup();
    const filters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];

    const result = await controller.dispatch({ type: 'filters/set', payload: { filters } });

    expect(result.changed).toBe(true);
    expect(result.action).toEqual({ type: 'filters/set', payload: { filters } });
    expect(result.state).toBe(controller.getState());
    expect(result.state.document).toBe(store.getState().document);
    expect(result.state).not.toHaveProperty('session');
  });

  it('CO-16 a disposed internal dispatch rejects without attaching the internal action', async () => {
    const { controller } = setup();
    controller.dispose();

    const error = await getDashboardControllerInternals(controller)
      .dispatch({ type: 'editMode/set', payload: { isEditing: true } })
      .catch((e: unknown) => e);

    expect(isDashboardControllerError(error) && error.code).toBe('disposed');
    expect(isDashboardControllerError(error) && error.action).toBeUndefined();
    expect(isDashboardControllerError(error) && error.message).toContain('editMode/set');
  });
});
