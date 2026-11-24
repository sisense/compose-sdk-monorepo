import { type Filter, filterFactory } from '@sisense/sdk-data';
import { act, render, screen } from '@testing-library/react';
import type { Mock } from 'vitest';
import { beforeEach } from 'vitest';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import { DashboardContainer } from '@/domains/dashboarding/components/dashboard-container';
import { Dashboard } from '@/domains/dashboarding/dashboard';
import type { DashboardController } from '@/domains/dashboarding/state/controller';
import { useComposedDashboardInternal } from '@/domains/dashboarding/use-composed-dashboard';
import type { WidgetChangeEvent } from '@/domains/widgets/change-events';

import * as DM from '../../__test-helpers__/sample-ecommerce';

const convertFilterToWidgetOff = {
  filterTilePropsMap: undefined,
  dialogProps: { open: false, reasons: [], onConfirm: vi.fn(), onCancel: vi.fn() },
};

vi.mock('./use-composed-dashboard', () => ({
  useComposedDashboardInternal: vi.fn(() => ({
    dashboard: { filters: [], widgets: [] },
    convertFilterToWidget: {
      filterTilePropsMap: undefined,
      dialogProps: { open: false, reasons: [], onConfirm: vi.fn(), onCancel: vi.fn() },
    },
  })),
}));

vi.mock('@/domains/dashboarding/components/dashboard-container', () => ({
  DashboardContainer: vi.fn(),
}));

const useComposedDashboardInternalMock = useComposedDashboardInternal as Mock;
const DashboardContainerMock = DashboardContainer as Mock;

describe('Dashboard', () => {
  beforeEach(() => {
    useComposedDashboardInternalMock.mockClear();
    DashboardContainerMock.mockClear();
  });

  it('should render DashboardContainer', () => {
    DashboardContainerMock.mockReturnValue(<div data-testid="dashboard-container" />);

    const { getByTestId } = render(
      <MockedSisenseContextProvider>
        <Dashboard widgets={[]} />
      </MockedSisenseContextProvider>,
    );

    expect(getByTestId('dashboard-container')).toBeInTheDocument();
  });

  it.each([false, true])(
    'should render when localStorage is blocked (persistCollapsedStateToLocalStorage: %s)',
    (persistCollapsedStateToLocalStorage) => {
      // Mirrors an iframe sandboxed without `allow-same-origin`: any access to `window.localStorage` throws.
      const localStorageGetter = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
        throw new DOMException('The document is sandboxed', 'SecurityError');
      });
      DashboardContainerMock.mockReturnValue(<div data-testid="dashboard-container" />);

      try {
        const { getByTestId } = render(
          <MockedSisenseContextProvider>
            <Dashboard
              widgets={[]}
              config={{ filtersPanel: { persistCollapsedStateToLocalStorage } }}
            />
          </MockedSisenseContextProvider>,
        );

        expect(getByTestId('dashboard-container')).toBeInTheDocument();
      } finally {
        localStorageGetter.mockRestore();
      }
    },
  );

  it('should trigger onChange callback when filters updated', () => {
    const filters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];
    DashboardContainerMock.mockImplementation(({ onFiltersChange }) => (
      <div>{onFiltersChange(filters)}</div>
    ));
    // The filters reach `onChange` through the store `Dashboard` owns and hands to the hook.
    useComposedDashboardInternalMock.mockImplementation(
      (_, { controller }: { controller: DashboardController }) => ({
        dashboard: { filters: [], widgets: [] },
        setFilters: (next: Filter[]) => void controller.setFilters(next),
        convertFilterToWidget: convertFilterToWidgetOff,
      }),
    );

    const onChangeMock = vi.fn();
    render(
      <MockedSisenseContextProvider>
        <Dashboard widgets={[]} onChange={onChangeMock} />
      </MockedSisenseContextProvider>,
    );

    expect(onChangeMock).toHaveBeenCalledWith({
      type: 'filters/updated',
      payload: filters,
    });
  });

  describe('convert filter to widget', () => {
    const composed = (convertFilterToWidget: unknown) => ({
      dashboard: { filters: [], widgets: [] },
      convertFilterToWidget,
    });

    it('hands the tile entries of the action to the container', () => {
      const filterTilePropsMap = {
        'filter-1': { config: { header: { menu: { items: [] } } } },
      };
      useComposedDashboardInternalMock.mockReturnValue(
        composed({ ...convertFilterToWidgetOff, filterTilePropsMap }),
      );
      DashboardContainerMock.mockReturnValue(<div />);

      render(
        <MockedSisenseContextProvider>
          <Dashboard widgets={[]} />
        </MockedSisenseContextProvider>,
      );

      expect(DashboardContainerMock.mock.calls[0][0].filterTilePropsMap).toBe(filterTilePropsMap);
    });

    it('shows the confirmation dialog while a conversion waits for an answer', () => {
      useComposedDashboardInternalMock.mockReturnValue(
        composed({
          ...convertFilterToWidgetOff,
          dialogProps: { ...convertFilterToWidgetOff.dialogProps, open: true, reasons: ['locked'] },
        }),
      );
      DashboardContainerMock.mockReturnValue(<div />);

      render(
        <MockedSisenseContextProvider>
          <Dashboard widgets={[]} />
        </MockedSisenseContextProvider>,
      );

      expect(screen.getByTestId('convert-to-widget-dialog')).toBeInTheDocument();
    });

    it('shows no dialog otherwise', () => {
      useComposedDashboardInternalMock.mockReturnValue(composed(convertFilterToWidgetOff));
      DashboardContainerMock.mockReturnValue(<div />);

      render(
        <MockedSisenseContextProvider>
          <Dashboard widgets={[]} />
        </MockedSisenseContextProvider>,
      );

      expect(screen.queryByTestId('convert-to-widget-dialog')).not.toBeInTheDocument();
    });
  });
  describe('a FilterWidget date level change', () => {
    /** Renders the dashboard and returns the widget change handler it gave the hook. */
    const renderWithWidgetEvents = () => {
      useComposedDashboardInternalMock.mockImplementation(() => ({
        dashboard: { filters: [], widgets: [] },
        convertFilterToWidget: convertFilterToWidgetOff,
      }));
      DashboardContainerMock.mockReturnValue(<div />);
      const onChange = vi.fn();
      render(
        <MockedSisenseContextProvider>
          <Dashboard widgets={[]} onChange={onChange} />
        </MockedSisenseContextProvider>,
      );
      const { calls } = useComposedDashboardInternalMock.mock;
      const { onWidgetChangeEvent } = calls[calls.length - 1][1] as {
        onWidgetChangeEvent: (widgetId: string, event: WidgetChangeEvent) => void;
      };
      return { onChange, onWidgetChangeEvent };
    };

    it('tells the host which dimension of a multi-dimension widget moved', () => {
      const { onChange, onWidgetChangeEvent } = renderWithWidgetEvents();

      act(() => {
        onWidgetChangeEvent('fw-1', {
          type: 'dateLevel/changed',
          payload: { attribute: DM.Commerce.Date.Months, index: 1 },
        });
      });

      expect(onChange).toHaveBeenCalledWith({
        type: 'widget/dateLevelChanged',
        payload: {
          widgetId: 'fw-1',
          levelJaql: DM.Commerce.Date.Months.jaql(true),
          index: 1,
        },
      });
    });

    it('sends no index for a widget with one dimension', () => {
      const { onChange, onWidgetChangeEvent } = renderWithWidgetEvents();

      act(() => {
        onWidgetChangeEvent('fw-1', {
          type: 'dateLevel/changed',
          payload: { attribute: DM.Commerce.Date.Months },
        });
      });

      expect(onChange).toHaveBeenCalledWith({
        type: 'widget/dateLevelChanged',
        payload: { widgetId: 'fw-1', levelJaql: DM.Commerce.Date.Months.jaql(true) },
      });
    });
  });
});
