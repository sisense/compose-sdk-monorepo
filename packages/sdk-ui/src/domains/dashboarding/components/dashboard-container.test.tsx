import { filterFactory } from '@sisense/sdk-data';
import { fireEvent, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import { revealWidget } from '@/domains/dashboarding/reveal-widget/reveal-widget.js';
import type { DashboardHeaderProps } from '@/domains/dashboarding/types';
import type { FiltersPanelProps } from '@/domains/filters';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import * as DM from '../../../__test-helpers__/sample-ecommerce';
import { DashboardContainer } from './dashboard-container';

vi.mock('./dashboard-header/dashboard-header', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./dashboard-header/dashboard-header.js')>();
  return {
    ...actual,
    DashboardHeader: (props: DashboardHeaderProps) => (
      <div data-testid="dashboard-header">
        <div data-testid="dashboard-toolbar">
          {props.items?.map((item) => (
            <div key={item.id}>{item.component({ size: { width: 28, height: 28 } })}</div>
          ))}
        </div>
      </div>
    ),
  };
});

vi.mock('@/domains/filters', () => {
  return {
    FiltersPanel: (props: FiltersPanelProps) => (
      <div
        data-testid="filter-panel"
        data-tile-props-guids={Object.keys(props.filterTilePropsMap ?? {}).join(',')}
        data-update-on-every-change={String(props.updateOnEveryChange?.value)}
      >
        <button
          data-testid="filter-panel-button"
          onClick={() => props.onFiltersChange(props.filters)}
        ></button>
      </div>
    ),
  };
});

vi.mock('@/domains/dashboarding/reveal-widget/reveal-widget.js', () => ({ revealWidget: vi.fn() }));

/** A narrative stands in with what it would ask the dashboard about its linked figures. */
vi.mock('@/domains/widgets/components/widget', () => ({
  Widget: (props: WidgetProps) =>
    props.widgetType === 'narrative' ? (
      <div data-testid="narrative">
        {['c1', 'c2', 'n1', 'gone'].map((id) => (
          <span key={id} data-testid={`title-${id}`}>
            {String(props.widgetLinks?.getWidgetTitle(id))}
          </span>
        ))}
        <button data-testid="link-c1" onClick={() => props.widgetLinks?.onWidgetLinkClick('c1')} />
      </div>
    ) : (
      <div data-testid="widget" data-widget-type={props.widgetType}>
        {props.id}
      </div>
    ),
}));

const ToolbarFilterToggleButton = ({
  collapsed,
  onToggleClick,
}: {
  collapsed: boolean;
  onToggleClick: () => void;
}) => {
  return (
    <button
      aria-label="Toggle filters panel"
      aria-expanded={!collapsed}
      title={collapsed ? 'Show Filters' : 'Hide Filters'}
      onClick={onToggleClick}
    />
  );
};

describe('DashboardContainer', () => {
  it('should render with header and filters panel', () => {
    const DASHBOARD_TITLE = 'Test Dashboard';
    const { getByText, getByTestId } = render(
      <MockedSisenseContextProvider>
        <DashboardContainer
          title={DASHBOARD_TITLE}
          editMode={false}
          layoutOptions={{}}
          config={{}}
          widgets={[]}
          filters={[]}
          onFiltersChange={vi.fn()}
          onLayoutChange={vi.fn()}
          filterPanelCollapsed={false}
          onFilterPanelCollapsedChange={vi.fn()}
        />
      </MockedSisenseContextProvider>,
    );

    expect(getByText(DASHBOARD_TITLE)).toBeInTheDocument();
    expect(getByTestId('dashboard-header')).toBeInTheDocument();
    expect(getByTestId('csdk-widgets-panel')).toBeInTheDocument();
    expect(getByTestId('filter-panel')).toBeInTheDocument();
  });

  it('should pass filterTilePropsMap to the filters panel', () => {
    const { getByTestId } = render(
      <MockedSisenseContextProvider>
        <DashboardContainer
          title="Test Dashboard"
          editMode={false}
          layoutOptions={{}}
          config={{}}
          widgets={[]}
          filters={[]}
          onFiltersChange={vi.fn()}
          onLayoutChange={vi.fn()}
          filterPanelCollapsed={false}
          onFilterPanelCollapsedChange={vi.fn()}
          filterTilePropsMap={{ 'filter-guid': { config: { header: { menu: { items: [] } } } } }}
        />
      </MockedSisenseContextProvider>,
    );

    expect(getByTestId('filter-panel')).toHaveAttribute('data-tile-props-guids', 'filter-guid');
  });

  describe('filter changes waiting to be applied', () => {
    const renderContainer = (
      props: Partial<React.ComponentProps<typeof DashboardContainer>> = {},
    ) =>
      render(
        <MockedSisenseContextProvider>
          <DashboardContainer
            title="Test Dashboard"
            editMode={false}
            layoutOptions={{}}
            config={{}}
            widgets={[]}
            filters={[]}
            onFiltersChange={vi.fn()}
            onLayoutChange={vi.fn()}
            filterPanelCollapsed={false}
            onFilterPanelCollapsedChange={vi.fn()}
            {...props}
          />
        </MockedSisenseContextProvider>,
      );

    const widgets = [
      { id: 'chart-1', widgetType: 'chart' },
      { id: 'filter-1', widgetType: 'filter' },
      { id: 'filter-2', widgetType: 'filter' },
      { id: 'text-1', widgetType: 'text' },
    ] as unknown as WidgetProps[];
    const coverOf = (container: HTMLElement, widgetId: string) =>
      container
        .querySelector(`[data-widget-id="${widgetId}"]`)
        ?.querySelector('[data-testid="widget-pending-changes-cover"]');

    it('shows neither the update ball nor a cover when nothing is pending', () => {
      const { queryByTestId } = renderContainer({ widgets });

      expect(queryByTestId('dashboard-update-ball')).not.toBeInTheDocument();
      expect(queryByTestId('widget-pending-changes-cover')).not.toBeInTheDocument();
    });

    it('offers the update ball while changes are pending', async () => {
      const user = userEvent.setup();
      const onApplyPendingFilters = vi.fn();
      const { getByTestId } = renderContainer({ widgets, onApplyPendingFilters });

      await user.click(getByTestId('dashboard-update-ball'));

      expect(onApplyPendingFilters).toHaveBeenCalledOnce();
    });

    it.each([
      ['view', false],
      ['edit', true],
    ])(
      'in %s mode covers each widget but the filter widgets while changes are pending',
      (_, editMode) => {
        const { container, queryAllByTestId } = renderContainer({
          widgets,
          editMode,
          onApplyPendingFilters: vi.fn(),
        });

        expect(coverOf(container, 'chart-1')).toBeInTheDocument();
        expect(coverOf(container, 'text-1')).toBeInTheDocument();
        expect(coverOf(container, 'filter-1')).not.toBeInTheDocument();
        expect(coverOf(container, 'filter-2')).not.toBeInTheDocument();
        expect(queryAllByTestId('widget-pending-changes-cover')).toHaveLength(2);
      },
    );

    it('hands the switch to the filters panel', () => {
      const { getByTestId } = renderContainer({
        updateOnEveryChange: { value: false, onChange: vi.fn() },
      });

      expect(getByTestId('filter-panel')).toHaveAttribute('data-update-on-every-change', 'false');
    });
  });

  it('should render without header and filters panel', () => {
    const DASHBOARD_TITLE = 'Test Dashboard';
    const { queryByTestId } = render(
      <MockedSisenseContextProvider>
        <DashboardContainer
          title={DASHBOARD_TITLE}
          editMode={false}
          layoutOptions={{}}
          config={{
            toolbar: {
              visible: false,
            },
            filtersPanel: {
              visible: false,
            },
          }}
          widgets={[]}
          filters={[]}
          onFiltersChange={vi.fn()}
          onLayoutChange={vi.fn()}
          filterPanelCollapsed={false}
          onFilterPanelCollapsedChange={vi.fn()}
        />
      </MockedSisenseContextProvider>,
    );

    expect(queryByTestId('dashboard-header')).toBeNull();
    expect(queryByTestId('filter-panel')).toBeNull();
  });

  it('should hide the header when `header.visible` is false', () => {
    const { queryByTestId } = render(
      <MockedSisenseContextProvider>
        <DashboardContainer
          title="Test Dashboard"
          editMode={false}
          layoutOptions={{}}
          config={{ header: { visible: false } }}
          widgets={[]}
          filters={[]}
          onFiltersChange={vi.fn()}
          onLayoutChange={vi.fn()}
          filterPanelCollapsed={false}
          onFilterPanelCollapsedChange={vi.fn()}
        />
      </MockedSisenseContextProvider>,
    );

    expect(queryByTestId('dashboard-header')).toBeNull();
  });

  it('should give `header.visible` precedence over the deprecated `toolbar.visible`', () => {
    const { queryByTestId } = render(
      <MockedSisenseContextProvider>
        <DashboardContainer
          title="Test Dashboard"
          editMode={false}
          layoutOptions={{}}
          config={{ header: { visible: false }, toolbar: { visible: true } }}
          widgets={[]}
          filters={[]}
          onFiltersChange={vi.fn()}
          onLayoutChange={vi.fn()}
          filterPanelCollapsed={false}
          onFilterPanelCollapsedChange={vi.fn()}
        />
      </MockedSisenseContextProvider>,
    );

    expect(queryByTestId('dashboard-header')).toBeNull();
  });

  it('should trigger onFiltersChange when filterPanel trigger filters update', () => {
    const onFiltersChangeMock = vi.fn();
    const filters = [filterFactory.members(DM.Commerce.Gender, ['male'])];
    const DASHBOARD_TITLE = 'Test Dashboard';
    const { getByTestId } = render(
      <MockedSisenseContextProvider>
        <DashboardContainer
          title={DASHBOARD_TITLE}
          editMode={false}
          layoutOptions={{}}
          config={{}}
          widgets={[]}
          filters={filters}
          onFiltersChange={onFiltersChangeMock}
          onLayoutChange={vi.fn()}
          filterPanelCollapsed={false}
          onFilterPanelCollapsedChange={vi.fn()}
        />
      </MockedSisenseContextProvider>,
    );

    fireEvent.click(getByTestId('filter-panel-button'));

    expect(onFiltersChangeMock).toHaveBeenCalledWith(filters);
  });

  it('should trigger onChange when filters panel collapse state changed', () => {
    const onFilterPanelCollapsedChangeMock = vi.fn();
    const DASHBOARD_TITLE = 'Test Dashboard';
    const { container } = render(
      <MockedSisenseContextProvider>
        <DashboardContainer
          title={DASHBOARD_TITLE}
          editMode={false}
          layoutOptions={{}}
          config={{}}
          widgets={[]}
          filters={[]}
          onFiltersChange={vi.fn()}
          onLayoutChange={vi.fn()}
          filterPanelCollapsed={false}
          onFilterPanelCollapsedChange={onFilterPanelCollapsedChangeMock}
        />
      </MockedSisenseContextProvider>,
    );

    fireEvent.click(container.querySelector('.arrow-wrapper') as Element);

    expect(onFilterPanelCollapsedChangeMock).toHaveBeenCalledWith(true);
  });

  it('should render filter toggle button in header when showFilterIconInToolbar is enabled', () => {
    const DASHBOARD_TITLE = 'Test Dashboard';
    const { container } = render(
      <MockedSisenseContextProvider>
        <DashboardContainer
          title={DASHBOARD_TITLE}
          editMode={false}
          layoutOptions={{}}
          config={{
            filtersPanel: {
              showFilterIconInToolbar: true,
            },
          }}
          headerItems={[
            {
              id: 'filter-toggle',
              component: () => (
                <ToolbarFilterToggleButton collapsed={false} onToggleClick={vi.fn()} />
              ),
            },
          ]}
          widgets={[]}
          filters={[]}
          onFiltersChange={vi.fn()}
          onLayoutChange={vi.fn()}
          filterPanelCollapsed={false}
          onFilterPanelCollapsedChange={vi.fn()}
        />
      </MockedSisenseContextProvider>,
    );

    // Check that filter toggle button exists in header
    const filterToggleButton = container.querySelector('[aria-label="Toggle filters panel"]');
    expect(filterToggleButton).toBeInTheDocument();
    expect(filterToggleButton).toHaveAttribute('title', 'Hide Filters');
  });

  it('should toggle filters panel when filter icon button is clicked', () => {
    const onFilterPanelCollapsedChangeMock = vi.fn();
    const DASHBOARD_TITLE = 'Test Dashboard';
    const { container } = render(
      <MockedSisenseContextProvider>
        <DashboardContainer
          title={DASHBOARD_TITLE}
          editMode={false}
          layoutOptions={{}}
          config={{
            filtersPanel: {
              showFilterIconInToolbar: true,
            },
          }}
          headerItems={[
            {
              id: 'filter-toggle',
              component: () => (
                <ToolbarFilterToggleButton
                  collapsed={false}
                  onToggleClick={() => onFilterPanelCollapsedChangeMock(true)}
                />
              ),
            },
          ]}
          widgets={[]}
          filters={[]}
          onFiltersChange={vi.fn()}
          onLayoutChange={vi.fn()}
          filterPanelCollapsed={false}
          onFilterPanelCollapsedChange={vi.fn()}
        />
      </MockedSisenseContextProvider>,
    );

    const filterToggleButton = container.querySelector('[aria-label="Toggle filters panel"]');
    expect(filterToggleButton).toBeInTheDocument();

    fireEvent.click(filterToggleButton as Element);

    expect(onFilterPanelCollapsedChangeMock).toHaveBeenCalledWith(true);
  });

  it('should hide collapse arrow when showFilterIconInToolbar is enabled', () => {
    const DASHBOARD_TITLE = 'Test Dashboard';
    const { container } = render(
      <MockedSisenseContextProvider>
        <DashboardContainer
          title={DASHBOARD_TITLE}
          editMode={false}
          layoutOptions={{}}
          config={{
            filtersPanel: {
              showFilterIconInToolbar: true,
            },
          }}
          widgets={[]}
          filters={[]}
          onFiltersChange={vi.fn()}
          onLayoutChange={vi.fn()}
          filterPanelCollapsed={false}
          onFilterPanelCollapsedChange={vi.fn()}
        />
      </MockedSisenseContextProvider>,
    );

    // Check that collapse arrow is not present when showFilterIconInToolbar is enabled
    const collapseArrow = container.querySelector('.arrow-wrapper');
    expect(collapseArrow).toBeNull();
  });

  it('should keep collapse arrow when toolbar is hidden even if showFilterIconInToolbar is true', () => {
    const { container } = render(
      <MockedSisenseContextProvider>
        <DashboardContainer
          title="Test Dashboard"
          editMode={false}
          layoutOptions={{}}
          config={{
            toolbar: { visible: false },
            filtersPanel: { showFilterIconInToolbar: true },
          }}
          widgets={[]}
          filters={[]}
          onFiltersChange={vi.fn()}
          onLayoutChange={vi.fn()}
          filterPanelCollapsed={false}
          onFilterPanelCollapsedChange={vi.fn()}
        />
      </MockedSisenseContextProvider>,
    );

    const collapseArrow = container.querySelector('.arrow-wrapper');
    expect(collapseArrow).not.toBeNull();
  });

  it('should update filter button title based on collapsed state', () => {
    const DASHBOARD_TITLE = 'Test Dashboard';

    // Test with collapsed initially set to false (expanded)
    const { container: expandedContainer } = render(
      <MockedSisenseContextProvider>
        <DashboardContainer
          title={DASHBOARD_TITLE}
          editMode={false}
          layoutOptions={{}}
          config={{
            filtersPanel: {
              showFilterIconInToolbar: true,
            },
          }}
          headerItems={[
            {
              id: 'filter-toggle',
              component: () => (
                <ToolbarFilterToggleButton collapsed={false} onToggleClick={vi.fn()} />
              ),
            },
          ]}
          widgets={[]}
          filters={[]}
          onFiltersChange={vi.fn()}
          onLayoutChange={vi.fn()}
          filterPanelCollapsed={false}
          onFilterPanelCollapsedChange={vi.fn()}
        />
      </MockedSisenseContextProvider>,
    );

    let filterToggleButton = expandedContainer.querySelector('[aria-label="Toggle filters panel"]');
    expect(filterToggleButton).toHaveAttribute('title', 'Hide Filters');
    expect(filterToggleButton).toHaveAttribute('aria-expanded', 'true');

    // Test with collapsed initially set to true (collapsed)
    const { container: collapsedContainer } = render(
      <MockedSisenseContextProvider>
        <DashboardContainer
          title={DASHBOARD_TITLE}
          editMode={false}
          layoutOptions={{}}
          config={{
            filtersPanel: {
              showFilterIconInToolbar: true,
            },
          }}
          headerItems={[
            {
              id: 'filter-toggle',
              component: () => (
                <ToolbarFilterToggleButton collapsed={true} onToggleClick={vi.fn()} />
              ),
            },
          ]}
          widgets={[]}
          filters={[]}
          onFiltersChange={vi.fn()}
          onLayoutChange={vi.fn()}
          filterPanelCollapsed={true}
          onFilterPanelCollapsedChange={vi.fn()}
        />
      </MockedSisenseContextProvider>,
    );

    filterToggleButton = collapsedContainer.querySelector('[aria-label="Toggle filters panel"]');
    expect(filterToggleButton).toHaveAttribute('title', 'Show Filters');
    expect(filterToggleButton).toHaveAttribute('aria-expanded', 'false');
  });

  describe('linked narrative figures', () => {
    const chart = (id: string, title: string): WidgetProps => ({
      widgetType: 'chart',
      id,
      title,
      chartType: 'line',
      dataOptions: { category: [], value: [] },
    });
    const widgets: WidgetProps[] = [
      { widgetType: 'narrative', id: 'n1' },
      chart('c1', 'Revenue'),
      chart('c2', 'Returns'),
    ];
    const layoutOptions = {
      widgetsPanel: {
        columns: [
          {
            widthPercentage: 100,
            rows: [
              {
                cells: [
                  { widgetId: 'n1', widthPercentage: 50, height: 200 },
                  { widgetId: 'c1', widthPercentage: 50, height: 200 },
                ],
              },
              { cells: [{ widgetId: 'c2', widthPercentage: 100, height: 200, hidden: true }] },
            ],
          },
        ],
      },
    };

    function renderDashboard() {
      return render(
        <MockedSisenseContextProvider>
          <DashboardContainer
            title="Test Dashboard"
            editMode={false}
            layoutOptions={layoutOptions}
            config={{}}
            widgets={widgets}
            filters={[]}
            onFiltersChange={vi.fn()}
            onLayoutChange={vi.fn()}
            filterPanelCollapsed={false}
            onFilterPanelCollapsedChange={vi.fn()}
          />
        </MockedSisenseContextProvider>,
      );
    }

    it('names a visible widget and treats hidden, narrative and missing widgets as not on the page', () => {
      const { getByTestId } = renderDashboard();

      expect(getByTestId('title-c1')).toHaveTextContent('Revenue');
      expect(getByTestId('title-c2')).toHaveTextContent('undefined');
      expect(getByTestId('title-n1')).toHaveTextContent('undefined');
      expect(getByTestId('title-gone')).toHaveTextContent('undefined');
    });

    it("reveals the clicked widget's cell in the brand colour", () => {
      const { getByTestId, container } = renderDashboard();

      fireEvent.click(getByTestId('link-c1'));

      const cell = container.querySelector('[data-widget-id="c1"]');
      expect(cell).not.toBeNull();
      expect(vi.mocked(revealWidget)).toHaveBeenCalledExactlyOnceWith(cell, {
        color: expect.stringMatching(/^#|^rgb/),
      });
    });
  });
});
