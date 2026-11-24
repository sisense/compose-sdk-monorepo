/**
 * Characterization suite for `DashboardById` (DashboardController Phase 0).
 *
 * Pins how `DashboardById` adapts the `DashboardModel` reducer to `Dashboard` today: which
 * `onChange` events become model actions, when a persistence manager is handed down and how its
 * identity follows `dispatchChanges`, the model → props echo, and `userAuth`. Tests
 * marked P-pin assert behaviour the design doc (`__dev-docs__/dashboard-controller-design.md`)
 * lists as a problem and name the phase that changes it.
 *
 * CH-B5 (permission-derived config) is pinned by the existing "dashboard edit mode permissions"
 * cases in `dashboard-by-id.test.tsx`.
 */
import { filterFactory } from '@sisense/sdk-data';
import { render } from '@testing-library/react';
import type { Mock } from 'vitest';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import {
  type DashboardModel,
  dashboardModelTranslator,
  UseDashboardModelActionType,
  useDashboardModelInternal,
  type WidgetsPanelLayout,
} from '@/domains/dashboarding/dashboard-model';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

import { DashboardById } from './dashboard-by-id.js';
import {
  createMinimalDashboardModel,
  createWidgetModel,
} from './dashboard-model/__test-helpers__/create-dashboard-model.js';
import { Dashboard } from './dashboard.js';
import type { DashboardByIdConfig, DashboardChangeEvent, DashboardProps } from './types.js';

vi.mock('./dashboard', () => ({
  Dashboard: vi.fn(() => <div data-testid="dashboard" />),
}));

vi.mock('@/domains/dashboarding/dashboard-model/use-dashboard-model/use-dashboard-model', () => ({
  useDashboardModelInternal: vi.fn(),
}));

vi.mock('@/infra/contexts/sisense-context/sisense-context', async (importOriginal) => {
  const actual = await importOriginal<
    typeof import('@/infra/contexts/sisense-context/sisense-context')
  >();
  return { ...actual, useSisenseContext: vi.fn() };
});

const useDashboardModelInternalMock = useDashboardModelInternal as Mock;
const DashboardMock = Dashboard as Mock;

const dashboardProps = (): DashboardProps => {
  const lastCall = DashboardMock.mock.calls.at(-1);
  if (!lastCall) throw new Error('Dashboard has not rendered');
  return lastCall[0];
};

const singleColumnLayout = (ids: readonly string[]): WidgetsPanelLayout => ({
  columns: [
    {
      widthPercentage: 100,
      rows: ids.map((widgetId) => ({ cells: [{ widthPercentage: 100, widgetId }] })),
    },
  ],
});

const dashboardModel = (overrides: Partial<DashboardModel> = {}): DashboardModel => ({
  ...createMinimalDashboardModel(),
  ...overrides,
});

const modelResult = (dashboard: DashboardModel, dispatchChanges: Mock = vi.fn()) => ({
  dashboard,
  isLoading: false,
  isError: false,
  error: undefined,
  dispatchChanges,
});

const renderDashboardById = (config?: DashboardByIdConfig) => {
  const element = () => (
    <MockedSisenseContextProvider>
      <DashboardById dashboardOid="dashboard-oid" config={config} />
    </MockedSisenseContextProvider>
  );
  const view = render(element());
  return { rerender: () => view.rerender(element()) };
};

describe('DashboardById characterization', () => {
  beforeEach(() => {
    useDashboardModelInternalMock.mockReset();
    DashboardMock.mockClear();
    (useSisenseContext as Mock).mockReturnValue({
      isInitialized: true,
      app: { settings: { user: { permissions: { dashboards: {} } } } },
      errorBoundary: { showErrorBox: true },
      tracking: { enabled: false, packageName: 'sdk-ui' },
    });
  });

  it('CH-B1 converts only filters and layout updates into model actions', () => {
    const dispatchChanges = vi.fn();
    useDashboardModelInternalMock.mockReturnValue(modelResult(dashboardModel(), dispatchChanges));
    renderDashboardById();
    const filters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];
    const layout = singleColumnLayout(['w-1']);
    const emit = (event: DashboardChangeEvent) => dashboardProps().onChange?.(event);

    emit({ type: 'filters/updated', payload: filters });
    emit({ type: 'widgetsPanel/layout/updated', payload: layout });
    // P9-pin: a deletion reaches the model only through the layout diff, never on its own.
    // Phase 2 changes this (one outbound path).
    emit({ type: 'widgets/deleted', payload: ['w-1'] });
    emit({ type: 'filtersPanel/collapse/changed', payload: true });

    expect(dispatchChanges.mock.calls).toEqual([
      [{ type: UseDashboardModelActionType.FILTERS_UPDATE, payload: filters }],
      [{ type: UseDashboardModelActionType.WIDGETS_PANEL_LAYOUT_UPDATE, payload: layout }],
    ]);
  });

  describe('CH-B2 persistence prop', () => {
    it('is handed to Dashboard only when config.persist is true', () => {
      // `persist` defaults to `false` (DEFAULT_DASHBOARD_BY_ID_CONFIG), so omitting it means none.
      useDashboardModelInternalMock.mockReturnValue(modelResult(dashboardModel()));

      renderDashboardById();
      expect(dashboardProps().persistence).toBeUndefined();

      renderDashboardById({ persist: false });
      expect(dashboardProps().persistence).toBeUndefined();

      renderDashboardById({ persist: true });
      expect(dashboardProps().persistence).toEqual({
        addWidget: expect.any(Function),
        updateWidget: expect.any(Function),
      });
    });

    it('changes identity whenever dispatchChanges does', () => {
      // P13-pin: the persistence manager churns with `dispatchChanges`. Phase 2 changes this.
      const model = dashboardModel();
      const firstDispatch = vi.fn();
      useDashboardModelInternalMock.mockReturnValue(modelResult(model, firstDispatch));
      const { rerender } = renderDashboardById({ persist: true });
      const initial = dashboardProps().persistence;

      rerender();
      expect(dashboardProps().persistence).toBe(initial);

      useDashboardModelInternalMock.mockReturnValue(modelResult(model, vi.fn()));
      rerender();
      expect(dashboardProps().persistence).not.toBe(initial);
    });
  });

  it('CH-B3 a model change is echoed into new Dashboard props', () => {
    // P11-pin: every model update re-translates the whole dashboard into props. Phase 2 changes
    // this (DashboardById seeds the store once).
    const initialFilters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];
    useDashboardModelInternalMock.mockReturnValue(
      modelResult(dashboardModel({ filters: initialFilters })),
    );
    const { rerender } = renderDashboardById();
    expect(dashboardProps().widgets).toEqual([]);
    expect(dashboardProps().filters).toEqual(initialFilters);

    const nextLayout = singleColumnLayout(['widget-1']);
    const nextFilters = [filterFactory.members(DM.Commerce.Gender, ['Female'])];
    const nextModel = dashboardModel({
      widgets: [createWidgetModel('widget-1')],
      layoutOptions: { widgetsPanel: nextLayout },
      filters: nextFilters,
    });
    useDashboardModelInternalMock.mockReturnValue(modelResult(nextModel));
    rerender();

    expect(dashboardProps().widgets.map(({ id }) => id)).toEqual(['widget-1']);
    expect(dashboardProps().widgets).toEqual(
      dashboardModelTranslator.toDashboardProps(nextModel).widgets,
    );
    expect(dashboardProps().layoutOptions).toEqual({ widgetsPanel: nextLayout });
    expect(dashboardProps().filters).toEqual(nextFilters);
  });

  it('CH-B4 userAuth is handed to Dashboard', () => {
    // Changed on purpose in Phase 1 (P12 fixed): `toDashboardProps` derives config from `userAuth`
    // and drops it; DashboardById now passes it explicitly so the controller state carries it.
    const userAuth = { dashboards: { toggle_edit_mode: true } } as DashboardModel['userAuth'];
    useDashboardModelInternalMock.mockReturnValue(modelResult(dashboardModel({ userAuth })));
    renderDashboardById();

    expect(dashboardProps().userAuth).toBe(userAuth);
    // The derived config is still there.
    expect(dashboardProps().config?.widgetsPanel?.editMode?.enabled).toBe(true);
  });
});
