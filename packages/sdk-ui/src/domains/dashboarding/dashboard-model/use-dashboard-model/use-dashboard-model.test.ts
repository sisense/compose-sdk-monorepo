import { filterFactory } from '@sisense/sdk-data';
import type { Authenticator, HttpClient } from '@sisense/sdk-rest-client';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { Mock } from 'vitest';

import { defined } from '@/__test-helpers__/defined';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { WidgetsPanelColumnLayout } from '@/domains/dashboarding/dashboard-model';
import {
  dashboardModelTranslator,
  useDashboardModel,
  UseDashboardModelActionType,
} from '@/domains/dashboarding/dashboard-model';
import { widgetModelTranslator } from '@/domains/widgets/widget-model';
import type { ClientApplication } from '@/infra/app/types';
import type { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { BuiltInWidgetRegistryProvider } from '@/infra/plugins/__test-helpers__/widget-abilities-registry';

import { sampleEcommerceDashboard } from '../__mocks__/sample-ecommerce-dashboard';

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

const patchDashboardMock = vi.fn().mockImplementation(() => Promise.resolve());
const NEW_WIDGET_OID = 'widget-123';
const addWidgetToDashboardMock = vi.fn().mockImplementation(() =>
  Promise.resolve({
    ...defined(sampleEcommerceDashboard.widgets, 'sample ecommerce widgets')[0],
    oid: NEW_WIDGET_OID,
  }),
);
vi.mock('@/infra/api/rest-api', () => {
  return {
    useRestApi: () => ({
      isReady: true,
      restApi: {
        patchDashboard: patchDashboardMock,
        addWidgetToDashboard: addWidgetToDashboardMock,
      },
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

vi.mock('../use-get-dashboard-model', () => ({
  useGetDashboardModelInternal: () => {
    return {
      isLoading: false,
      isError: false,
      isSuccess: true,
      dashboard: dashboardMock,
      status: 'success',
    };
  },
}));

const useSisenseContextMock = useSisenseContext as Mock<typeof useSisenseContext>;

describe('useGetDashboardModel', () => {
  beforeEach(() => {
    patchDashboardMock.mockClear();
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

  it('should load and return dashboard model', () => {
    const { result } = renderHook(
      () =>
        useDashboardModel({
          dashboardOid: dashboardMock.oid,
          includeWidgets: true,
          includeFilters: true,
          persist: true,
        }),
      { wrapper: BuiltInWidgetRegistryProvider },
    );

    expect(result.current.dashboard).toEqual(dashboardMock);
  });

  it('should update and persist dashboard filters', async () => {
    const newFilters = [filterFactory.members(DM.Commerce.Date, ['02/01/2021'])];
    const { result } = renderHook(
      () =>
        useDashboardModel({
          dashboardOid: dashboardMock.oid,
          includeWidgets: true,
          includeFilters: true,
          persist: true,
        }),
      { wrapper: BuiltInWidgetRegistryProvider },
    );
    await waitFor(() => {
      expect(result.current.dashboard).toBeTruthy();
    });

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
    const newWidget = widgetModelTranslator.fromWidgetDto(
      defined(sampleEcommerceDashboard.widgets, 'sample ecommerce widgets')[0],
    );
    const { result } = renderHook(
      () =>
        useDashboardModel({
          dashboardOid: dashboardMock.oid,
          includeWidgets: true,
          persist: true,
        }),
      { wrapper: BuiltInWidgetRegistryProvider },
    );
    await waitFor(() => {
      expect(result.current.dashboard).toBeTruthy();
    });

    const { dispatchChanges } = result.current;
    act(() => {
      dispatchChanges({
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: newWidget,
      });
    });

    await waitFor(() => {
      // id is assigned by the server
      expect(result.current.dashboard?.widgets[0].dataOptions).toStrictEqual(
        expect.objectContaining(newWidget.dataOptions),
      );
      expect(result.current.dashboard?.widgets[0].oid).toBe(NEW_WIDGET_OID);
    });
    await waitFor(() => {
      expect(addWidgetToDashboardMock).toHaveBeenCalledTimes(1);
    });
  });

  it('should update and not persist dashboard filters in case of WAT auth', async () => {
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
        useDashboardModel({
          dashboardOid: dashboardMock.oid,
          includeWidgets: true,
          includeFilters: true,
          persist: true,
        }),
      { wrapper: BuiltInWidgetRegistryProvider },
    );
    await waitFor(() => {
      expect(result.current.dashboard).toBeTruthy();
    });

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

  it('should update dashboard filters without persist', () => {
    const newFilters = [filterFactory.members(DM.Commerce.Date, ['03/01/2021'])];
    const { result } = renderHook(
      () =>
        useDashboardModel({
          dashboardOid: dashboardMock.oid,
          includeWidgets: true,
          includeFilters: true,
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

  it('should update and persist dashboard layout', async () => {
    const newLayout: WidgetsPanelColumnLayout = {
      columns: [
        {
          widthPercentage: 100,
          rows: [
            {
              cells: [
                {
                  widthPercentage: 100,
                  widgetId: 'widget-1',
                },
              ],
            },
          ],
        },
      ],
    };

    const { result } = renderHook(
      () =>
        useDashboardModel({
          dashboardOid: dashboardMock.oid,
          includeWidgets: true,
          persist: true,
        }),
      { wrapper: BuiltInWidgetRegistryProvider },
    );

    await waitFor(() => {
      expect(result.current.dashboard).toBeTruthy();
    });

    const { dispatchChanges } = result.current;
    act(() => {
      dispatchChanges({
        type: UseDashboardModelActionType.WIDGETS_PANEL_LAYOUT_UPDATE,
        payload: newLayout,
      });
    });

    await waitFor(() => {
      expect(result.current.dashboard).toEqual({
        ...dashboardMock,
        layoutOptions: { widgetsPanel: newLayout },
      });
    });
    expect(patchDashboardMock).toHaveBeenCalledTimes(1);
  });
});
