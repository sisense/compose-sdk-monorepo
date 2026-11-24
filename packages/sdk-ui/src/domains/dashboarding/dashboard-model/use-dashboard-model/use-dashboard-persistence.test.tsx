import { useEffect, useMemo, useRef, useState } from 'react';

import { filterFactory } from '@sisense/sdk-data';
import type { Authenticator, HttpClient } from '@sisense/sdk-rest-client';
import { act, render, renderHook, waitFor } from '@testing-library/react';
import type { Mock } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { simpleDashboardProps } from '@/domains/dashboarding/__test-helpers__/dashboard-fixtures';
import type { FakePersistenceManager } from '@/domains/dashboarding/__test-helpers__/fake-persistence-manager';
import { createFakePersistenceManager } from '@/domains/dashboarding/__test-helpers__/fake-persistence-manager';
import type { DashboardModel } from '@/domains/dashboarding/dashboard-model';
import {
  dashboardModelTranslator,
  UseDashboardModelActionType,
} from '@/domains/dashboarding/dashboard-model';
import { createDashboardPersistenceManager } from '@/domains/dashboarding/persistence/persistence-manager';
import type { WidgetPropsUpdate } from '@/domains/dashboarding/persistence/types';
import { createTestState } from '@/domains/dashboarding/state/__test-helpers__/state-fixtures';
import type { DashboardController } from '@/domains/dashboarding/state/controller';
import { getDashboardControllerInternals } from '@/domains/dashboarding/state/controller';
import { createPersistenceManagerPort } from '@/domains/dashboarding/state/persistence-port';
import { useDashboardRuntime } from '@/domains/dashboarding/state/use-dashboard-runtime';
import type { DashboardProps } from '@/domains/dashboarding/types';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { useWidgetDefinitionRegistryRoot } from '@/domains/widgets/widget-definitions';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import type { ErasedWidgetDefinition } from '@/domains/widgets/widget-definitions/types';
import { WidgetDefinitionRegistryProvider } from '@/domains/widgets/widget-definitions/widget-definition-registry-context';
import { widgetModelTranslator } from '@/domains/widgets/widget-model';
import type { ClientApplication } from '@/infra/app/types';
import type { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import {
  BuiltInWidgetRegistryProvider,
  customWidgetOf,
} from '@/infra/plugins/__test-helpers__/widget-abilities-registry';
import { toLegacyWidgetDefinition } from '@/infra/plugins/widget-plugins/to-legacy-widget-definition';
import { toWidgetDefinition } from '@/infra/plugins/widget-plugins/to-widget-definition';

import { sampleEcommerceDashboard } from '../__mocks__/sample-ecommerce-dashboard';
import type { UseDashboardPersistenceResult } from './use-dashboard-persistence';
import { useDashboardPersistence } from './use-dashboard-persistence';

vi.mock('@sisense/sdk-tracking', async () => {
  const actual: typeof import('@sisense/sdk-tracking') = await vi.importActual(
    '@sisense/sdk-tracking',
  );
  return {
    ...actual,
    trackProductEvent: vi.fn().mockImplementation(() => {
      console.log('trackProductEvent');
      return Promise.resolve();
    }),
  };
});

vi.mock('@/infra/contexts/sisense-context/sisense-context', async () => {
  const actual: typeof import('@/infra/contexts/sisense-context/sisense-context') =
    await vi.importActual('@/infra/contexts/sisense-context/sisense-context');

  return {
    ...actual,
    useSisenseContext: vi.fn(),
  };
});

/**
 * The first widget of the sample dashboard.
 *
 * @returns Its DTO.
 */
const firstSampleWidgetDto = () => {
  const [widgetDto] = sampleEcommerceDashboard.widgets ?? [];
  if (!widgetDto) throw new Error('The sample dashboard has no widgets');
  return widgetDto;
};

const patchDashboardMock = vi.fn().mockImplementation(() => Promise.resolve());
const NEW_WIDGET_OID = 'widget-123';
const addWidgetToDashboardMock = vi.fn().mockImplementation(() =>
  Promise.resolve({
    ...firstSampleWidgetDto(),
    oid: NEW_WIDGET_OID,
  }),
);
const deleteWidgetFromDashboardMock = vi.fn().mockImplementation(() => Promise.resolve());
const patchWidgetInDashboardMock = vi.fn().mockImplementation(() => Promise.resolve());

// One object, as the real hook keeps: a new one per render would re-create the persistence manager.
const restApiMock = {
  patchDashboard: patchDashboardMock,
  addWidgetToDashboard: addWidgetToDashboardMock,
  deleteWidgetFromDashboard: deleteWidgetFromDashboardMock,
  patchWidgetInDashboard: patchWidgetInDashboardMock,
};

vi.mock('@/infra/api/rest-api', () => {
  return {
    useRestApi: () => ({
      isReady: true,
      restApi: restApiMock,
    }),
  };
});

const dashboardMock = dashboardModelTranslator.fromDashboardDto({
  oid: 'dashboard-123',
  title: 'Test Dashboard',
  datasource: {
    title: 'Test Datasource',
    id: 'Test Datasource',
  },
  widgets: [],
});

const useSisenseContextMock = useSisenseContext as Mock<typeof useSisenseContext>;

describe('useDashboardPersistence', () => {
  beforeEach(() => {
    patchDashboardMock.mockClear();
    addWidgetToDashboardMock.mockClear();
    deleteWidgetFromDashboardMock.mockClear();
    patchWidgetInDashboardMock.mockClear();
    useSisenseContextMock.mockReset();
    useSisenseContextMock.mockReturnValue({
      tracking: {},
      app: {
        httpClient: {
          auth: {
            type: 'bearer',
          } as Authenticator,
        } as HttpClient,
      } as ClientApplication,
    } as SisenseContextPayload);
  });

  it('should initialize with provided dashboard model', () => {
    const { result } = renderHook(
      () =>
        useDashboardPersistence({
          dashboard: dashboardMock,
          persist: true,
        }),
      { wrapper: BuiltInWidgetRegistryProvider },
    );

    expect(result.current.dashboard).toEqual(dashboardMock);
    expect(typeof result.current.dispatchChanges).toBe('function');
  });

  it('should handle null dashboard model', () => {
    const { result } = renderHook(
      () =>
        useDashboardPersistence({
          dashboard: null,
          persist: true,
        }),
      { wrapper: BuiltInWidgetRegistryProvider },
    );

    expect(result.current.dashboard).toBeNull();
    expect(typeof result.current.dispatchChanges).toBe('function');
  });

  it('should update dashboard model when external dashboard changes', () => {
    const { result, rerender } = renderHook(
      ({ dashboard }) =>
        useDashboardPersistence({
          dashboard,
          persist: true,
        }),
      { wrapper: BuiltInWidgetRegistryProvider, initialProps: { dashboard: dashboardMock } },
    );

    expect(result.current.dashboard).toEqual(dashboardMock);

    const updatedDashboard = {
      ...dashboardMock,
      title: 'Updated Dashboard',
    };

    rerender({ dashboard: updatedDashboard });

    expect(result.current.dashboard).toEqual(updatedDashboard);
  });

  it('should update and persist dashboard filters', async () => {
    const newFilters = [filterFactory.members(DM.Commerce.Date, ['02/01/2021'])];
    const { result } = renderHook(
      () =>
        useDashboardPersistence({
          dashboard: dashboardMock,
          persist: true,
        }),
      { wrapper: BuiltInWidgetRegistryProvider },
    );

    const { dispatchChanges } = result.current;
    act(() => {
      dispatchChanges({
        type: UseDashboardModelActionType.FILTERS_UPDATE,
        payload: newFilters,
      });
    });

    await waitFor(() => {
      expect(result.current.dashboard).toEqual({
        ...dashboardMock,
        filters: newFilters,
      });
    });
    expect(patchDashboardMock).toHaveBeenCalledTimes(1);
  });

  it('should update and persist dashboard widgets', async () => {
    const newWidget = widgetModelTranslator.fromWidgetDto(firstSampleWidgetDto());
    const { result } = renderHook(
      () =>
        useDashboardPersistence({
          dashboard: dashboardMock,
          persist: true,
        }),
      { wrapper: BuiltInWidgetRegistryProvider },
    );

    const { dispatchChanges } = result.current;
    act(() => {
      dispatchChanges({
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: newWidget,
      });
    });

    await waitFor(() => {
      // Widget data should match (server preserves client data)
      expect(result.current.dashboard?.widgets[0].dataOptions).toStrictEqual(
        expect.objectContaining(newWidget.dataOptions),
      );
      // Widget OID should be server-assigned, not client OID
      expect(result.current.dashboard?.widgets[0].oid).toBe(NEW_WIDGET_OID);
    });
    await waitFor(() => {
      expect(addWidgetToDashboardMock).toHaveBeenCalledTimes(1);
    });
  });

  it('should not persist changes when persist is false', () => {
    const newFilters = [filterFactory.members(DM.Commerce.Date, ['03/01/2021'])];
    const { result } = renderHook(
      () =>
        useDashboardPersistence({
          dashboard: dashboardMock,
          persist: false,
        }),
      { wrapper: BuiltInWidgetRegistryProvider },
    );

    const { dispatchChanges } = result.current;
    act(() => {
      dispatchChanges({
        type: UseDashboardModelActionType.FILTERS_UPDATE,
        payload: newFilters,
      });
    });

    expect(result.current.dashboard).toEqual({
      ...dashboardMock,
      filters: newFilters,
    });
    expect(patchDashboardMock).toHaveBeenCalledTimes(0);
  });

  it('should not persist changes with WAT authentication', async () => {
    useSisenseContextMock.mockReturnValue({
      app: {
        httpClient: {
          auth: {
            type: 'wat',
          } as Authenticator,
        } as HttpClient,
      } as ClientApplication,
    } as SisenseContextPayload);

    const newFilters = [filterFactory.members(DM.Commerce.Date, ['01/01/2021'])];
    const { result } = renderHook(
      () =>
        useDashboardPersistence({
          dashboard: dashboardMock,
          persist: true,
        }),
      { wrapper: BuiltInWidgetRegistryProvider },
    );

    const { dispatchChanges } = result.current;
    act(() => {
      dispatchChanges({
        type: UseDashboardModelActionType.FILTERS_UPDATE,
        payload: newFilters,
      });
    });

    await waitFor(() => {
      expect(result.current.dashboard).toEqual(
        expect.objectContaining({
          filters: newFilters,
        }),
      );
    });
    expect(patchDashboardMock).toHaveBeenCalledTimes(0);
  });

  it('should handle dashboard model updates without triggering unnecessary re-initialization', () => {
    const { result, rerender } = renderHook(
      ({ dashboard }) =>
        useDashboardPersistence({
          dashboard,
          persist: true,
        }),
      { wrapper: BuiltInWidgetRegistryProvider, initialProps: { dashboard: dashboardMock } },
    );

    // Same dashboard reference should not trigger re-initialization
    rerender({ dashboard: dashboardMock });
    expect(result.current.dashboard).toEqual(dashboardMock);

    // Different dashboard should trigger re-initialization
    const newDashboard = {
      ...dashboardMock,
      oid: 'different-dashboard',
    };
    rerender({ dashboard: newDashboard });
    expect(result.current.dashboard).toEqual(newDashboard);
  });

  it('should maintain local state when dashboard prop becomes null', () => {
    const initialProps: { dashboard: DashboardModel | null } = { dashboard: dashboardMock };
    const { result, rerender } = renderHook(
      ({ dashboard }: { dashboard: DashboardModel | null }) =>
        useDashboardPersistence({
          dashboard,
          persist: true,
        }),
      {
        wrapper: BuiltInWidgetRegistryProvider,
        initialProps,
      },
    );

    expect(result.current.dashboard).toEqual(dashboardMock);

    // Setting dashboard to null should not clear local state
    rerender({ dashboard: null });
    expect(result.current.dashboard).toEqual(dashboardMock);
  });

  it('should keep optimistic filter state when persistence fails', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    patchDashboardMock.mockRejectedValueOnce(new Error('Network error'));

    const { result } = renderHook(
      () =>
        useDashboardPersistence({
          dashboard: dashboardMock,
          persist: true,
        }),
      { wrapper: BuiltInWidgetRegistryProvider },
    );

    const newFilters = [filterFactory.members(DM.Commerce.Date, ['02/01/2021'])];
    const { dispatchChanges } = result.current;

    await act(async () => {
      await dispatchChanges({
        type: UseDashboardModelActionType.FILTERS_UPDATE,
        payload: newFilters,
      });
    });

    expect(result.current.dashboard).toEqual({
      ...dashboardMock,
      filters: newFilters,
    });
    expect(patchDashboardMock).toHaveBeenCalledTimes(1);
    expect(consoleSpy).toHaveBeenCalledWith(
      'Failed to update filters on dashboard:',
      expect.objectContaining({ message: 'Network error' }),
    );
    consoleSpy.mockRestore();
  });

  it('should update and persist dashboard widgets deletion', async () => {
    // First add a widget to the dashboard
    const newWidget = widgetModelTranslator.fromWidgetDto(firstSampleWidgetDto());
    const dashboardWithWidget = {
      ...dashboardMock,
      widgets: [newWidget],
    };

    const { result } = renderHook(
      () =>
        useDashboardPersistence({
          dashboard: dashboardWithWidget,
          persist: true,
        }),
      { wrapper: BuiltInWidgetRegistryProvider },
    );

    const { dispatchChanges } = result.current;

    // Delete the widget
    act(() => {
      dispatchChanges({
        type: UseDashboardModelActionType.WIDGETS_DELETE,
        payload: [newWidget.oid],
      });
    });

    await waitFor(() => {
      expect(result.current.dashboard?.widgets).toHaveLength(0);
    });

    await waitFor(() => {
      expect(deleteWidgetFromDashboardMock).toHaveBeenCalledTimes(1);
      expect(deleteWidgetFromDashboardMock).toHaveBeenCalledWith(
        dashboardMock.oid,
        newWidget.oid,
        false,
      );
    });
  });

  it('should update and persist dashboard layout changes', async () => {
    const newLayout = {
      columns: [
        {
          widthPercentage: 50,
          rows: [
            {
              cells: [
                {
                  widgetId: 'widget-1',
                  widthPercentage: 100,
                },
              ],
            },
          ],
        },
        {
          widthPercentage: 50,
          rows: [
            {
              cells: [
                {
                  widgetId: 'widget-2',
                  widthPercentage: 100,
                },
              ],
            },
          ],
        },
      ],
    };

    const { result } = renderHook(
      () =>
        useDashboardPersistence({
          dashboard: dashboardMock,
          persist: true,
        }),
      { wrapper: BuiltInWidgetRegistryProvider },
    );

    const { dispatchChanges } = result.current;

    act(() => {
      dispatchChanges({
        type: UseDashboardModelActionType.WIDGETS_PANEL_LAYOUT_UPDATE,
        payload: newLayout,
      });
    });

    await waitFor(() => {
      expect(result.current.dashboard?.layoutOptions.widgetsPanel).toEqual(newLayout);
    });

    await waitFor(() => {
      expect(patchDashboardMock).toHaveBeenCalledTimes(1);
      expect(patchDashboardMock).toHaveBeenCalledWith(
        dashboardMock.oid,
        {
          layout: expect.any(Object),
        },
        false,
      );
    });
  });

  it('does not delete again a widget whose cell outlived it', async () => {
    // An add saved while a removal was in flight writes back the layout it started with, so the
    // model can hold a cell for a widget it no longer has.
    const widget = widgetModelTranslator.fromWidgetDto(firstSampleWidgetDto());
    const cell = (widgetId: string) => ({ cells: [{ widgetId, widthPercentage: 100 }] });
    const dashboardWithStaleCell: DashboardModel = {
      ...dashboardMock,
      widgets: [widget],
      layoutOptions: {
        ...dashboardMock.layoutOptions,
        widgetsPanel: {
          columns: [{ widthPercentage: 100, rows: [cell('removed-widget'), cell(widget.oid)] }],
        },
      },
    };
    const newLayout = { columns: [{ widthPercentage: 100, rows: [cell(widget.oid)] }] };

    const { result } = renderHook(
      () => useDashboardPersistence({ dashboard: dashboardWithStaleCell, persist: true }),
      { wrapper: BuiltInWidgetRegistryProvider },
    );

    act(() => {
      void result.current.dispatchChanges({
        type: UseDashboardModelActionType.WIDGETS_PANEL_LAYOUT_UPDATE,
        payload: newLayout,
      });
    });

    await waitFor(() => {
      expect(result.current.dashboard?.layoutOptions.widgetsPanel).toEqual(newLayout);
    });
    expect(patchDashboardMock).toHaveBeenCalledTimes(1);
    expect(deleteWidgetFromDashboardMock).not.toHaveBeenCalled();
  });

  it('should not persist widget deletion when persist is false', () => {
    const newWidget = widgetModelTranslator.fromWidgetDto(firstSampleWidgetDto());
    const dashboardWithWidget = {
      ...dashboardMock,
      widgets: [newWidget],
    };

    const { result } = renderHook(
      () =>
        useDashboardPersistence({
          dashboard: dashboardWithWidget,
          persist: false,
        }),
      { wrapper: BuiltInWidgetRegistryProvider },
    );

    const { dispatchChanges } = result.current;

    act(() => {
      dispatchChanges({
        type: UseDashboardModelActionType.WIDGETS_DELETE,
        payload: [newWidget.oid],
      });
    });

    expect(result.current.dashboard?.widgets).toHaveLength(0);
    expect(deleteWidgetFromDashboardMock).toHaveBeenCalledTimes(0);
  });

  describe('with a registry change while a widget save is pending', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    const chartWidget = {
      id: 'chart-1',
      widgetType: 'chart',
      chartType: 'line',
      dataOptions: { category: [], value: [] },
      styleOptions: { navigator: { enabled: true } },
    } as WidgetProps;

    /** Wires the persistence manager into the store's persistence port, as `DashboardById` does. */
    const useDashboardWithWidgetUpdates = () => {
      const { dispatchChanges } = useDashboardPersistence({
        dashboard: dashboardMock,
        persist: true,
      });
      const persistence = useMemo(
        () => createDashboardPersistenceManager(dispatchChanges),
        [dispatchChanges],
      );
      const managerRef = useRef(persistence);
      useEffect(() => {
        managerRef.current = persistence;
      }, [persistence]);
      const [port] = useState(() => createPersistenceManagerPort(() => managerRef.current));
      const root = useWidgetDefinitionRegistryRoot();
      return { root, port, persistence };
    };

    it('still saves the update, through the same manager, when a widget registers 100 ms after it', async () => {
      const { result } = renderHook(useDashboardWithWidgetUpdates, {
        wrapper: BuiltInWidgetRegistryProvider,
      });
      const managerBefore = result.current.persistence;
      const { document } = createTestState({ widgets: [chartWidget] });

      void result.current.port.persist(
        {
          type: 'widget/viewState/merge',
          payload: {
            widgetId: chartWidget.id,
            update: { styleOptions: { navigator: { scrollerLocation: { min: 1, max: 5 } } } },
          },
        },
        document,
        document,
      );
      await act(() => vi.advanceTimersByTimeAsync(100));
      act(() =>
        result.current.root.register(
          toLegacyWidgetDefinition('late-widget', () => null),
          'legacy',
        ),
      );
      // Commit the deferred view update before the debounce ends, so the save runs after it.
      await act(async () => {});
      // The hook reads the stable registry root, so a registration keeps the manager.
      expect(result.current.persistence).toBe(managerBefore);
      await act(() => vi.advanceTimersByTimeAsync(400));

      expect(patchWidgetInDashboardMock).toHaveBeenCalledTimes(1);
      expect(patchWidgetInDashboardMock).toHaveBeenCalledWith(
        dashboardMock.oid,
        chartWidget.id,
        expect.any(Object),
        false,
      );
    });
  });

  // The persistence port lives in the dashboard runtime slot, which is re-created only
  // when the dashboard identity (`props.id`) changes, and it reads the persistence manager when it
  // flushes. The manager itself still follows `localDashboard` and the registry root, so it is
  // replaced by a model change or by a new `plugins` array — which is exactly what used to cancel a
  // pending widget save. These tests wire the real chain (`useDashboardPersistence` →
  // a manager memoised on `dispatchChanges` → `useDashboardRuntime`), as `DashboardById` does, with
  // a fake manager so each assertion can name the instance that received the write.
  describe('with a pending widget save while something else changes the dashboard', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    const WIDGET_A = 'w-indicator';
    const WIDGET_B = 'w-line';

    type Harness = {
      controller: DashboardController;
      manager: FakePersistenceManager;
      dispatchChanges: UseDashboardPersistenceResult['dispatchChanges'];
      dashboard: UseDashboardPersistenceResult['dashboard'];
    };

    /** The dashboard props of one dashboard id: two chart widgets, both with a navigator. */
    const propsOf = (dashboardId: string): DashboardProps => {
      const props = simpleDashboardProps();
      return {
        ...props,
        id: dashboardId,
        widgets: props.widgets.map((widget) =>
          widget.id === WIDGET_A || widget.id === WIDGET_B
            ? { ...widget, styleOptions: { navigator: { enabled: true } } }
            : widget,
        ) as DashboardProps['widgets'],
      };
    };

    /**
     * The dashboard model loaded for one dashboard id, as `useDashboardModel` returns it: the
     * widgets of its props, so an `UPDATE_WIDGET` dispatch lands on the widget it names.
     */
    const modelOf = (dashboardId: string): DashboardModel => ({
      ...dashboardMock,
      oid: dashboardId,
      widgets: propsOf(dashboardId).widgets.map((widget) =>
        widgetModelTranslator.fromWidgetProps(widget),
      ),
    });

    const DashboardHarness = ({
      dashboardId,
      savesChangeTheModel,
      onCommit,
    }: {
      dashboardId: string;
      savesChangeTheModel: boolean;
      onCommit: (harness: Harness) => void;
    }) => {
      const model = useMemo(() => modelOf(dashboardId), [dashboardId]);
      const { dispatchChanges, dashboard } = useDashboardPersistence({
        dashboard: model,
        persist: true,
      });
      // `DashboardById` memoises the manager on `dispatchChanges` and builds it from it, so a new
      // `dispatchChanges` yields a new manager. The fake carries it for the same reason.
      const manager = useMemo(() => {
        const fake = createFakePersistenceManager();
        if (!savesChangeTheModel) return Object.assign(fake, { dispatchChanges });
        const record = fake.updateWidget;
        // The real manager writes a widget update through the model dispatcher
        // (`createDashboardPersistenceManager`), which is what replaces the manager mid-window.
        return Object.assign(fake, {
          dispatchChanges,
          // Recorded only once the dispatch has settled, so a rejected save records nothing.
          updateWidget: async (widgetOid: string, update: WidgetPropsUpdate) => {
            await dispatchChanges({
              type: UseDashboardModelActionType.UPDATE_WIDGET,
              payload: { widgetOid, update },
            });
            await record(widgetOid, update);
          },
        });
      }, [dispatchChanges, savesChangeTheModel]);
      const props = useMemo(() => propsOf(dashboardId), [dashboardId]);
      const { controller } = useDashboardRuntime(props, { persistence: manager });
      // Published after commit, so the tests only ever observe a committed controller and manager.
      // Every state change below runs inside `act`, which flushes effects before it returns, so the
      // harness is current at each assertion.
      useEffect(() => {
        onCommit({ controller, manager, dispatchChanges, dashboard });
      }, [controller, manager, dispatchChanges, dashboard, onCommit]);
      return null;
    };

    /**
     * Renders the harness under a registry provider whose plugin definitions the test controls.
     *
     * @param definitions - The plugin definitions of the first render.
     * @returns The latest harness values and a rerender taking new definitions and a dashboard id.
     */
    const renderHarness = (
      definitions: readonly ErasedWidgetDefinition[] = [],
      { savesChangeTheModel = false }: { savesChangeTheModel?: boolean } = {},
    ) => {
      const latest = {} as Harness;
      const tree = (defs: readonly ErasedWidgetDefinition[], dashboardId: string) => (
        <WidgetDefinitionRegistryProvider
          internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}
          definitions={defs}
        >
          <DashboardHarness
            dashboardId={dashboardId}
            savesChangeTheModel={savesChangeTheModel}
            onCommit={(harness) => Object.assign(latest, harness)}
          />
        </WidgetDefinitionRegistryProvider>
      );
      const { rerender } = render(tree(definitions, 'd-1'));
      return {
        latest,
        rerender: (defs: readonly ErasedWidgetDefinition[], dashboardId = 'd-1') =>
          rerender(tree(defs, dashboardId)),
      };
    };

    /** Emits a scroller-location update for one widget: a debounced, persistable widget save. */
    const scroll = (controller: DashboardController, widgetId: string, min: number) =>
      getDashboardControllerInternals(controller).dispatch({
        type: 'widget/viewState/merge',
        payload: {
          widgetId,
          update: { styleOptions: { navigator: { scrollerLocation: { min, max: min + 10 } } } },
        },
      });

    /** The widget ids written through one manager, in order. */
    const savedWidgets = (manager: FakePersistenceManager) =>
      manager.calls.updateWidget.map(({ widgetOid }) => widgetOid);

    /** The update one `scroll(_, _, min)` call persists, as the chart strategy picks it. */
    const scrollUpdate = (min: number): WidgetPropsUpdate => ({
      styleOptions: { navigator: { scrollerLocation: { min, max: min + 10 } } },
    });

    it("saves widget B when widget A's save replaces the manager inside B's window", async () => {
      // This harness writes each save through the model dispatcher, as the real manager does, so
      // A's save takes the model-change route rather than only overlapping B's timer.
      const { latest } = renderHarness([], { savesChangeTheModel: true });

      await act(() => scroll(latest.controller, WIDGET_A, 1));
      await act(() => vi.advanceTimersByTimeAsync(400));
      await act(() => scroll(latest.controller, WIDGET_B, 2));
      const managerBefore = latest.manager;

      // A's save lands 100 ms into B's window and changes the model, which replaces the manager.
      await act(() => vi.advanceTimersByTimeAsync(100));
      expect(managerBefore.calls.updateWidget).toEqual([
        { widgetOid: WIDGET_A, update: scrollUpdate(1) },
      ]);
      // The dispatch really did reach widget A in the model, as the real manager's write does.
      expect(
        latest.dashboard?.widgets.find(({ oid }) => oid === WIDGET_A)?.styleOptions,
      ).toMatchObject({ navigator: { scrollerLocation: { min: 1, max: 11 } } });
      expect(latest.manager).not.toBe(managerBefore);
      const managerAfterA = latest.manager;

      await act(() => vi.advanceTimersByTimeAsync(400));
      // B is still pending across that replacement and flushes through the manager current then,
      // carrying its own scroller location.
      expect(managerAfterA.calls.updateWidget).toEqual([
        { widgetOid: WIDGET_B, update: scrollUpdate(2) },
      ]);
      expect(savedWidgets(managerBefore)).toEqual([WIDGET_A]);
    });

    it('saves widget B when a filter change replaces the manager inside its debounce window', async () => {
      const { latest } = renderHarness();
      await act(() => scroll(latest.controller, WIDGET_B, 2));
      const managerBefore = latest.manager;
      await act(() => vi.advanceTimersByTimeAsync(100));

      await act(async () => {
        await latest.dispatchChanges({
          type: UseDashboardModelActionType.FILTERS_UPDATE,
          payload: [filterFactory.members(DM.Commerce.Gender, ['Male'])],
        });
      });
      // The model change really does replace the manager; the port outlives it.
      expect(latest.manager).not.toBe(managerBefore);

      await act(() => vi.advanceTimersByTimeAsync(400));
      // Written through the manager current at flush time, not the one current when it was scheduled.
      expect(latest.manager.calls.updateWidget).toEqual([
        { widgetOid: WIDGET_B, update: scrollUpdate(2) },
      ]);
      expect(savedWidgets(managerBefore)).toEqual([]);
    });

    it('keeps the manager when a new plugins array with the same plugins arrives inside its window', async () => {
      const plugin = toWidgetDefinition(customWidgetOf('pending-save-plugin'), 'plugin-manifest');
      const { latest, rerender } = renderHarness([plugin]);
      await act(() => scroll(latest.controller, WIDGET_B, 2));
      const managerBefore = latest.manager;
      await act(() => vi.advanceTimersByTimeAsync(100));

      // A new array holding the same plugin: the provider keeps its one registry and reconciles the
      // plugin tier into it, so the root — and the manager keyed on it — survives the render.
      await act(async () => {
        rerender([plugin]);
        // The registry view update is deferred to a microtask; let it run inside `act`.
        await Promise.resolve();
      });
      expect(latest.manager).toBe(managerBefore);

      await act(() => vi.advanceTimersByTimeAsync(400));
      expect(latest.manager.calls.updateWidget).toEqual([
        { widgetOid: WIDGET_B, update: scrollUpdate(2) },
      ]);
    });

    it('flushes widget B through the old manager when the dashboard id switches inside its window', async () => {
      const { latest, rerender } = renderHarness();
      await act(() => scroll(latest.controller, WIDGET_B, 2));
      const managerBefore = latest.manager;
      await act(() => vi.advanceTimersByTimeAsync(100));

      await act(async () => {
        rerender([], 'd-2');
        // The registry view update is deferred to a microtask; let it run inside `act`.
        await Promise.resolve();
      });

      // The identity change re-creates the runtime slot, and disposing the old port flushes its
      // pending saves through the manager that slot holds — the old one.
      expect(managerBefore.calls.updateWidget).toEqual([
        { widgetOid: WIDGET_B, update: scrollUpdate(2) },
      ]);
      expect(latest.manager).not.toBe(managerBefore);

      await act(() => vi.advanceTimersByTimeAsync(400));
      expect(managerBefore.calls.updateWidget).toEqual([
        { widgetOid: WIDGET_B, update: scrollUpdate(2) },
      ]);
      expect(savedWidgets(latest.manager)).toEqual([]);
    });
  });
});
