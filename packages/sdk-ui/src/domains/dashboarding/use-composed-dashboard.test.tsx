import React, { act, useMemo } from 'react';

import type { Attribute, Filter, Measure } from '@sisense/sdk-data';
import { filterFactory, isIncludeAllMembersFilter, measureFactory } from '@sisense/sdk-data';
import { render, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { mockToken, mockUrl, server } from '@/__mocks__/msw';
import { chartMocksManager } from '@/__test-helpers__/mock-chart-component';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { FilterTile } from '@/domains/filters/index.js';
import { translateKpiChartDataOptions } from '@/domains/visualizations/components/chart/restructured-charts/kpi-chart/data-options/data-options.js';
import {
  toKpiDataPoint,
  toKpiSparklineDataPoint,
} from '@/domains/visualizations/components/chart/restructured-charts/kpi-chart/renderer/helpers.js';
import type { CustomWidgetChangeEvent } from '@/domains/widgets/change-events';
import type { ChartWidgetProps } from '@/domains/widgets/components/chart-widget/types';
import { getFilterWidgetDimensions } from '@/domains/widgets/components/filter-widget/filter-widget-dimensions.js';
import type { FilterWidgetProps } from '@/domains/widgets/components/filter-widget/types';
import { isTextWidgetProps } from '@/domains/widgets/components/text-widget/text-widget.js';
import {
  isCustomWidgetProps,
  isFilterWidgetProps,
  isNarrativeWidgetProps,
} from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { Widget } from '@/domains/widgets/components/widget/widget';
import { WidgetHeaderMenuTargets } from '@/domains/widgets/shared/widget-header/widget-header-menu-targets';
import type { ErasedWidgetDefinition } from '@/domains/widgets/widget-definitions/types';
import { SisenseContextProvider } from '@/infra/contexts/sisense-context/sisense-context-provider.js';
import { ThemeProvider } from '@/infra/contexts/theme-provider';
import { getDefaultThemeSettings } from '@/infra/contexts/theme-provider/default-theme-settings';
import { customWidgetOf } from '@/infra/plugins/__test-helpers__/widget-abilities-registry';
import { toWidgetDefinition } from '@/infra/plugins/widget-plugins/to-widget-definition';
import type { SisenseContextProviderProps } from '@/props';
import { getFiltersArray } from '@/shared/utils/filter-relations';
import type {
  CartesianChartDataOptions,
  DataPoint,
  KpiChartDataOptions,
  KpiDataPoint,
} from '@/types.js';

import { totalCostByAgeRangeJaqlResult } from './__mocks__/jaql-responce-mock.js';
import {
  createComposedDashboardWrapper,
  renderComposedDashboard,
  type RenderComposedDashboardOptions,
} from './__test-helpers__/render-composed-dashboard.js';
import type { WidgetsPanelLayout } from './dashboard-model';
import { SelectionAddsFilterWidgetsProvider } from './selection-adds-filter-widgets.js';
import type { DashboardProps } from './types.js';
import type {
  ComposableDashboardProps,
  ComposedDashboardResult,
} from './use-composed-dashboard.js';
import { useComposedDashboard, useComposedDashboardInternal } from './use-composed-dashboard.js';

/**
 * Helper function to get property from widget props
 */
const getProperty = (widget: WidgetProps, key: keyof WidgetProps | keyof ChartWidgetProps) => {
  return isTextWidgetProps(widget)
    ? key === 'dataOptions'
      ? {}
      : []
    : // Dynamic property access across a widget-props union in a test helper.
      (widget as unknown as Record<string, unknown>)[key];
};

/** The plugin definition of `my-plugin`, declaring no abilities (the plugin defaults). */
const MY_PLUGIN_DEFINITIONS: readonly ErasedWidgetDefinition[] = [
  toWidgetDefinition(customWidgetOf('my-plugin'), 'my-plugin-manifest'),
];

/**
 * Builds the test providers, registering the given plugin definitions.
 *
 * @param definitions - The plugin definitions to register.
 * @returns The wrapper component.
 */
const providersWith = (definitions?: readonly ErasedWidgetDefinition[]) =>
  createComposedDashboardWrapper([], definitions);

const CombinedProvider = providersWith(MY_PLUGIN_DEFINITIONS);

const contextProviderProps: SisenseContextProviderProps = {
  url: mockUrl,
  token: mockToken,
  defaultDataSource: DM.DataSource,
  appConfig: {
    queryCacheConfig: { enabled: false },
    trackingConfig: { enabled: false },
  },
};

const mockJaqlApi = () => {
  server.use(
    http.post('*/api/datasources/Sample%20ECommerce/jaql', () =>
      HttpResponse.json(totalCostByAgeRangeJaqlResult),
    ),
  );
};

const mockHierarchiesApi = () => {
  server.use(http.get('*/api/elasticubes/hierarchies', () => HttpResponse.json([])));
};

/** A single-column layout with one full-width row per widget id. */
const layoutWith = (widgetIds: string[]): WidgetsPanelLayout => ({
  columns: [
    {
      widthPercentage: 100,
      rows: widgetIds.map((widgetId) => ({ cells: [{ widthPercentage: 100, widgetId }] })),
    },
  ],
});

describe('useComposedDashboard', () => {
  let widgetPropsMock: WidgetProps;
  beforeAll(() => {
    chartMocksManager.mockChartComponent();
  });
  afterAll(() => {
    chartMocksManager.unmockChartComponent();
  });
  beforeEach(() => {
    widgetPropsMock = {
      id: 'widget-1',
      widgetType: 'chart',
      chartType: 'polar',
      dataOptions: {
        category: [DM.Commerce.AgeRange],
        value: [measureFactory.sum(DM.Commerce.Cost)],
        breakBy: [],
      },
      filters: [filterFactory.members(DM.Commerce.Gender, ['Female'])],
      highlights: [],
    };

    vi.clearAllMocks();
    mockJaqlApi();
    mockHierarchiesApi();
    chartMocksManager.clearMocks();
  });

  it('should initialize with widgets and filters', () => {
    const filters = [filterFactory.members(DM.Commerce.AgeRange, ['35-44', '45-54', '55-64'])];
    const { result } = renderComposedDashboard({ widgets: [widgetPropsMock], filters });

    expect(result.current.dashboard.filters).toEqual(filters);

    const connectedWidget = result.current.dashboard.widgets[0];

    expect(getProperty(connectedWidget, 'highlights')).toEqual(filters);
    expect(getProperty(connectedWidget, 'filters')).toEqual(
      getProperty(widgetPropsMock, 'filters'),
    );
  });

  it('leaves the tabber out of cross-filtering while its sibling chart is connected', () => {
    const tabber: WidgetProps = {
      id: 'tabber-1',
      widgetType: 'custom',
      customWidgetType: 'tabber-buttons',
      dataOptions: {},
      customOptions: { tabs: ['A', 'B'], activeTab: 0 },
    };
    const filters = [filterFactory.members(DM.Commerce.AgeRange, ['35-44'])];
    const { result } = renderHook(
      () => useComposedDashboard({ widgets: [tabber, widgetPropsMock], filters }),
      { wrapper: CombinedProvider },
    );

    const [connectedTabber, connectedChart] = result.current.dashboard.widgets;
    expect(getProperty(connectedTabber, 'filters')).toBeUndefined();
    expect(getProperty(connectedTabber, 'highlights')).toBeUndefined();
    expect(getProperty(connectedTabber, 'onDataPointsSelected')).toBeUndefined();
    expect(getProperty(connectedChart, 'highlights')).toEqual(filters);
  });

  it('hands a narrative widget the connected sibling widgets, in layout order', () => {
    const narrativeWidget: WidgetProps = { id: 'narrative-1', widgetType: 'narrative' };
    const filters = [filterFactory.members(DM.Commerce.AgeRange, ['35-44'])];
    const { result } = renderComposedDashboard({
      widgets: [narrativeWidget, widgetPropsMock],
      filters,
    });

    const connectedNarrative = result.current.dashboard.widgets[0];
    if (!isNarrativeWidgetProps(connectedNarrative)) throw new Error('expected a narrative widget');
    const siblings = connectedNarrative.widgets ?? [];
    expect(siblings.map((widget) => widget.id)).toEqual(['widget-1']);
    expect(getProperty(siblings[0], 'highlights')).toEqual(filters);
  });

  describe('returned dashboard config (tabbers wiring)', () => {
    it('omits `config` from the returned dashboard when none was provided', () => {
      const props: ComposableDashboardProps = { widgets: [widgetPropsMock] };
      const { result } = renderComposedDashboard(props);

      // A dashboard that never had a config must not materialize an empty one.
      expect(result.current.dashboard.config).toBeUndefined();
    });

    it('surfaces the config (with its tabbers slice) on the returned dashboard from state', () => {
      const tabbers = { 'some-tabber': { tabs: [{ displayWidgetIds: ['widget-1'] }] } };
      const props: ComposableDashboardProps = { widgets: [widgetPropsMock], config: { tabbers } };
      const { result } = renderComposedDashboard(props);

      // `config` comes from the internal (mutable-on-duplication) state, so a tabber's
      // show/hide mapping survives into the returned model.
      expect(result.current.dashboard.config?.tabbers).toEqual(tabbers);
    });
  });

  describe('pivot header filters and locked dashboard filters', () => {
    const lockedCondition = filterFactory.members(DM.Commerce.Condition, ['New'], {
      guid: 'locked-condition',
      locked: true,
    });
    const gender = filterFactory.members(DM.Commerce.Gender, ['Female'], { guid: 'gender' });
    const pivot: WidgetProps = {
      id: 'pivot-1',
      widgetType: 'pivot',
      dataOptions: {
        rows: [DM.Commerce.Condition],
        values: [measureFactory.sum(DM.Commerce.Revenue)],
      },
      allowHeaderFilters: true,
    };
    const composedPivot = (isEditing: boolean) =>
      renderComposedDashboard({
        widgets: [pivot],
        filters: [lockedCondition, gender],
        config: {
          widgetsPanel: {
            editMode: { enabled: true, applyChangesAsBatch: { enabled: false }, isEditing },
          },
        },
      }).result.current.dashboard.widgets[0];

    it('gives a pivot outside edit mode the locked dashboard filters as its locked filters', () => {
      expect(getProperty(composedPivot(false), 'lockedFilters' as keyof WidgetProps)).toEqual([
        lockedCondition,
      ]);
    });

    it('gives a pivot in edit mode no locked filters', () => {
      expect(
        getProperty(composedPivot(true), 'lockedFilters' as keyof WidgetProps),
      ).toBeUndefined();
    });
  });

  describe('edit-mode affordances require isEditing', () => {
    // `editMode.enabled` can now arrive as a permission-derived default, so it reaches consumers that
    // render widgets outside a `Dashboard` (e.g. `WidgetById`). Those consumers never set `isEditing`,
    // and this invariant is what keeps duplicate/rename from leaking into them.
    const editModeConfig = (isEditing?: boolean) => ({
      widgetsPanel: {
        editMode: {
          enabled: true,
          applyChangesAsBatch: { enabled: false },
          duplicateWidget: { enabled: true },
          renameWidget: { enabled: true },
          ...(isEditing === undefined ? {} : { isEditing }),
        },
      },
    });

    const composeWith = (config: ComposableDashboardProps['config']) =>
      renderComposedDashboard({ widgets: [widgetPropsMock], config }).result.current.dashboard
        .widgets[0];

    const menuItemIds = (widget: WidgetProps) =>
      (widget.config?.header?.menu?.items ?? []).map(({ id }) => id);

    const isTitleEditable = (widget: WidgetProps) => widget.config?.header?.title?.editing?.enabled;

    it('adds the duplicate and rename affordances while editing', () => {
      // Positive control: proves the assertions below observe the real affordances.
      const widget = composeWith(editModeConfig(true));

      expect(menuItemIds(widget)).toContain(WidgetHeaderMenuTargets.DuplicateWidget);
      expect(isTitleEditable(widget)).toBe(true);
    });

    it('adds neither affordance when isEditing is not set', () => {
      const widget = composeWith(editModeConfig());

      expect(menuItemIds(widget)).not.toContain(WidgetHeaderMenuTargets.DuplicateWidget);
      expect(isTitleEditable(widget)).toBeUndefined();
    });

    describe('an unregistered plugin', () => {
      const pluginWidget = {
        id: 'plugin-1',
        widgetType: 'custom',
        customWidgetType: 'my-plugin',
        dataOptions: {},
        title: 'Plugin',
      } as WidgetProps;

      const composePlugin = (definitions?: readonly ErasedWidgetDefinition[]) =>
        renderHook(
          () => useComposedDashboard({ widgets: [pluginWidget], config: editModeConfig(true) }),
          { wrapper: providersWith(definitions) },
        ).result.current.dashboard.widgets[0];

      it('gets no duplicate or rename affordance (cross-filtering: use-common-filters tests)', () => {
        const widget = composePlugin();

        expect(menuItemIds(widget)).not.toContain(WidgetHeaderMenuTargets.DuplicateWidget);
        expect(isTitleEditable(widget)).not.toBe(true);
      });

      it('gets them back once registered through the plugin definitions', () => {
        const widget = composePlugin(MY_PLUGIN_DEFINITIONS);

        expect(menuItemIds(widget)).toContain(WidgetHeaderMenuTargets.DuplicateWidget);
        expect(isTitleEditable(widget)).toBe(true);
      });
    });

    describe('custom widget onChange', () => {
      const renderCustomWidget = () => {
        const persistence = {
          addWidget: vi.fn(),
          updateWidget: vi.fn().mockResolvedValue(undefined),
        };
        const customWidget = {
          id: 'custom-1',
          widgetType: 'custom',
          customWidgetType: 'my-plugin',
          dataOptions: {},
          title: 'Old Title',
        } as WidgetProps;
        const { result } = renderComposedDashboard(
          { widgets: [customWidget], config: editModeConfig(true) },
          { persistence, definitions: MY_PLUGIN_DEFINITIONS },
        );
        /** Fires an event through the fully composed custom widget `onChange`. */
        const emit = (event: CustomWidgetChangeEvent) => {
          const composed = result.current.dashboard.widgets[0];
          if (!isCustomWidgetProps(composed)) throw new Error('Expected a custom widget');
          act(() => composed.onChange?.(event));
        };
        return { result, persistence, emit };
      };

      it('renames a custom widget: applies the title locally and persists it', () => {
        const { result, persistence, emit } = renderCustomWidget();
        expect(isTitleEditable(result.current.dashboard.widgets[0])).toBe(true);

        emit({ type: 'title/changed', payload: { title: 'New Title' } });

        expect(result.current.dashboard.widgets[0]).toMatchObject({ title: 'New Title' });
        expect(persistence.updateWidget).toHaveBeenCalledTimes(1);
        expect(persistence.updateWidget).toHaveBeenCalledWith('custom-1', { title: 'New Title' });
      });

      it('applies and persists a plugin state update without treating it as a rename', async () => {
        const { result, persistence, emit } = renderCustomWidget();

        emit({ type: 'visualizationState/changed', payload: { customOptions: { lastPage: 3 } } });

        expect(result.current.dashboard.widgets[0]).toMatchObject({
          title: 'Old Title',
          customOptions: { lastPage: 3 },
        });
        await waitFor(() =>
          expect(persistence.updateWidget).toHaveBeenCalledWith('custom-1', {
            customOptions: { lastPage: 3 },
          }),
        );
        expect(persistence.updateWidget).toHaveBeenCalledTimes(1);
      });
    });
  });

  it('should add menu options from common filters to drilldown menu', async () => {
    const PseudoDashboard = () => {
      const { dashboard } = useComposedDashboard({
        widgets: [
          { ...widgetPropsMock, drilldownOptions: { drilldownPaths: [DM.Commerce.Gender] } },
        ],
        filters: [filterFactory.members(DM.Commerce.AgeRange, ['35-44'])],
      });

      return (
        <div>
          {dashboard.widgets.map((widget) => (
            <Widget key={widget.id} {...widget} />
          ))}
        </div>
      );
    };

    const result = render(
      <SisenseContextProvider {...contextProviderProps}>
        <PseudoDashboard />
      </SisenseContextProvider>,
    );
    const chartMocks = await result.findAllByTestId('ChartMock');
    expect(chartMocksManager.renderedCharts).toHaveLength(1);
    expect(chartMocks).toHaveLength(1);

    // prepare data point mock
    const firstChartProps = chartMocksManager.renderedCharts[0].props;
    const firstChartDataOptions: CartesianChartDataOptions =
      firstChartProps.dataOptions as CartesianChartDataOptions;
    const dataPoint: DataPoint = {
      value: 4736826.749279762,
      categoryValue: '45-54',
      categoryDisplayValue: '45-54',
      entries: {
        category: [
          {
            dataOption: firstChartDataOptions.category[0],
            attribute: firstChartDataOptions.category[0] as Attribute,
            value: '45-54',
            displayValue: '45-54',
          },
        ],
        value: [
          {
            dataOption: firstChartDataOptions.value[0],
            measure: firstChartDataOptions.value[0] as Measure,
            value: 4736826.749279762,
            displayValue: '4.74M',
          },
        ],
        breakBy: [],
      },
    };

    // imitate opening context menu on some data point on the chart
    act(() => {
      chartMocksManager.renderedCharts[0].emitDataPointContextMenuOpen(
        dataPoint,
        new MouseEvent('contextmenu', { clientX: 927, clientY: 433 }),
      );
    });

    const menu = await result.findByRole('menu');
    expect(menu).toBeInTheDocument();
    // drilldown menu should have 2 items
    expect(result.queryAllByRole('menuitem')).toHaveLength(2);
  });

  describe('KPI with cross-filtering and right-click Jump to Dashboard', () => {
    const KpiDashboard = () => {
      const { dashboard } = useComposedDashboard({
        widgets: [
          {
            id: 'kpi-1',
            widgetType: 'chart',
            chartType: 'kpi',
            dataOptions: {
              value: measureFactory.sum(DM.Commerce.Revenue),
              category: DM.Commerce.Date.Years,
            },
          },
        ],
        widgetsOptions: {
          'kpi-1': {
            filtersOptions: { applyMode: 'highlight' },
            jtdConfig: {
              enabled: true,
              targets: [{ id: 'target-dashboard', caption: 'Target' }],
              interaction: { triggerMethod: 'rightclick', captionPrefix: 'Jump to' },
            },
          },
        },
      });

      return (
        <div>
          {dashboard.widgets.map((widget) => (
            <Widget key={widget.id} {...widget} />
          ))}
        </div>
      );
    };

    /** Renders the dashboard and right-clicks the KPI chart with the point the builder makes. */
    const rightClickKpi = async (
      buildPoint: (dataOptions: ReturnType<typeof translateKpiChartDataOptions>) => KpiDataPoint,
    ) => {
      const result = render(
        <SisenseContextProvider {...contextProviderProps}>
          <KpiDashboard />
        </SisenseContextProvider>,
      );
      await result.findAllByTestId('ChartMock');
      const renderedChart = chartMocksManager.renderedCharts[0];
      const dataOptions = translateKpiChartDataOptions(
        renderedChart.props.dataOptions as KpiChartDataOptions,
      );
      // The KPI chart hands its points to the handlers as a `DataPoint`, which `KpiDataPoint`
      // (single entries rather than lists) isn't typed as.
      const point = buildPoint(dataOptions) as unknown as DataPoint;

      act(() => {
        renderedChart.emitDataPointContextMenuOpen(
          point,
          new MouseEvent('contextmenu', { clientX: 10, clientY: 10 }),
        );
      });

      await result.findByRole('menu');
      expect(result.getAllByRole('menu')).toHaveLength(1);
      return result;
    };

    const menuItemTexts = (result: ReturnType<typeof render>) =>
      result.getAllByRole('menuitem').map((item) => item.textContent);

    it('merges Select and the jump into one menu for a sparkline point', async () => {
      const result = await rightClickKpi((dataOptions) =>
        toKpiSparklineDataPoint(
          { x: Date.UTC(2012, 0, 1), y: 120, categoryValue: '2012-01-01T00:00:00' },
          dataOptions,
        ),
      );

      expect(menuItemTexts(result)).toEqual(['Select', 'Jump to Target']);
      // The selection title section names the selected bucket above the Select item.
      expect(result.getByRole('menu').textContent).toBe('2012SelectJump to Target');
    });

    it('shows only the jump for a card point, with no Select item', async () => {
      const result = await rightClickKpi((dataOptions) =>
        toKpiDataPoint(
          { value: 90, valueTitle: 'Total Revenue' },
          dataOptions,
          '2013-01-01T00:00:00',
        ),
      );

      expect(menuItemTexts(result)).toEqual(['Jump to Target']);
    });
  });

  describe('drilldown and crossfiltering', () => {
    it('should keep existing drilldown selection if filter applied by clicking on the chart', async () => {
      const PseudoDashboard = () => {
        const widgetProps: WidgetProps = useMemo(
          () => ({
            id: 'widget-1',
            widgetType: 'chart',
            chartType: 'polar',
            dataOptions: {
              category: [DM.Category.Category],
              value: [measureFactory.sum(DM.Commerce.Cost)],
              breakBy: [],
            },
            filters: [],
            highlights: [],
            drilldownOptions: {
              drilldownPaths: [DM.Commerce.AgeRange, DM.Commerce.Gender, DM.Commerce.Condition],
              drilldownSelections: [
                {
                  points: [
                    {
                      categoryValue: 'Cell Phones',
                    },
                  ],
                  nextDimension: DM.Commerce.AgeRange,
                },
              ],
            },
          }),
          [],
        );

        const dashboardFilters = useMemo(
          () => [filterFactory.members(DM.Commerce.Gender, ['Male'])],
          [],
        );

        const { dashboard, setFilters } = useComposedDashboard({
          widgets: [widgetProps],
          filters: dashboardFilters,
        });

        return (
          <div>
            {dashboard.widgets.map((widget) => (
              <Widget key={widget.id} {...widget} />
            ))}

            {dashboard.filters.map((filter) => (
              <FilterTile
                key={filter.name}
                filter={filter}
                onChange={(newFilter) => {
                  if (!newFilter) return;
                  const newFilters = dashboard.filters
                    .filter((f) => f.config.guid !== newFilter.config.guid)
                    .concat(newFilter);
                  setFilters(newFilters);
                }}
              />
            ))}
          </div>
        );
      };

      const result = render(
        <SisenseContextProvider {...contextProviderProps}>
          <PseudoDashboard />
        </SisenseContextProvider>,
      );
      const chartMocks = await result.findAllByTestId('ChartMock');
      const filterTiles = await result.findAllByTestId('csdk-filter-tile-container');
      const drilldownBreadcrumbs = await result.findAllByTestId('drilldown-breadcrumbs');

      expect(filterTiles).toHaveLength(1);
      expect(drilldownBreadcrumbs).toHaveLength(1);
      expect(chartMocksManager.renderedCharts).toHaveLength(1);
      expect(chartMocks).toHaveLength(1);

      // prepare data point mock
      const firstChartProps = chartMocksManager.renderedCharts[0].props;
      const firstChartDataOptions: CartesianChartDataOptions =
        firstChartProps.dataOptions as CartesianChartDataOptions;
      const dataPoint: DataPoint = {
        value: 4736826.749279762,
        categoryValue: '45-54',
        categoryDisplayValue: '45-54',
        entries: {
          category: [
            {
              dataOption: firstChartDataOptions.category[0],
              attribute: firstChartDataOptions.category[0] as Attribute,
              value: '45-54',
              displayValue: '45-54',
            },
          ],
          value: [
            {
              dataOption: firstChartDataOptions.value[0],
              measure: firstChartDataOptions.value[0] as Measure,
              value: 4736826.749279762,
              displayValue: '4.74M',
            },
          ],
          breakBy: [],
        },
      };

      // imitate click on some data point on the chart
      act(() => {
        chartMocksManager.renderedCharts[0].emitDataPointClick(dataPoint);
      });

      // new filter tile should be added to the dashboard UI
      expect(await result.findAllByTestId('csdk-filter-tile-container')).toHaveLength(2);

      // drilldown breadcrumbs should be still visible
      expect(await result.findAllByTestId('drilldown-breadcrumbs')).toHaveLength(1);
    });
  });

  describe('filter reference stability', () => {
    it('should not recreate filters when JTD-related props change (themeSettings)', async () => {
      // Use stable references for all props to isolate the theme change
      const stableInitialFilters = [filterFactory.members(DM.Commerce.AgeRange, ['35-44'])];

      const stableWidgetWithJtd = {
        ...widgetPropsMock,
        filters: [filterFactory.members(DM.Commerce.Gender, ['Female'])],
      } as WidgetProps;

      const stableWidgets = [stableWidgetWithJtd];

      const stableWidgetsOptions = {
        'widget-1': {
          jtdConfig: {
            enabled: true,
            targets: [{ id: 'test-dashboard', caption: 'Test Dashboard' }],
            interaction: { triggerMethod: 'rightclick' as const },
          },
        },
      };

      // Track widget and filter references across renders
      let capturedRefs: {
        widgetFilters: Filter[];
        dashboardFilters: Filter[];
        widgetHighlights: Filter[];
      } | null = null;
      const readCapturedRefs = () => {
        if (!capturedRefs) throw new Error('TestComponent has not rendered');
        return capturedRefs;
      };

      const TestComponent = () => {
        const { dashboard } = useComposedDashboard({
          widgets: stableWidgets,
          filters: stableInitialFilters,
          widgetsOptions: stableWidgetsOptions,
        });

        // Capture filter references
        if (dashboard.widgets && dashboard.widgets.length > 0) {
          capturedRefs = {
            widgetFilters: getProperty(dashboard.widgets[0], 'filters') as Filter[],
            dashboardFilters: dashboard.filters,
            widgetHighlights: getProperty(dashboard.widgets[0], 'highlights') as Filter[],
          };
        }

        return <div data-testid="test-component">Test</div>;
      };

      // Use ThemeProvider to control themeSettings changes
      const initialTheme = getDefaultThemeSettings();
      let currentTheme = initialTheme;

      const ThemeWrapper = ({
        children,
        theme,
      }: {
        children: React.ReactNode;
        theme: typeof initialTheme;
      }) => (
        <ThemeProvider theme={theme} skipTracking>
          {children}
        </ThemeProvider>
      );

      const result = render(
        <SisenseContextProvider {...contextProviderProps}>
          <ThemeWrapper theme={currentTheme}>
            <CombinedProvider>
              <TestComponent />
            </CombinedProvider>
          </ThemeWrapper>
        </SisenseContextProvider>,
      );

      // Wait for initial render
      await waitFor(() => {
        expect(result.getByTestId('test-component')).toBeInTheDocument();
        expect(capturedRefs).not.toBeNull();
      });

      const initialRefs = readCapturedRefs();

      // Change themeSettings (this affects connectToWidgetPropsJtd but NOT connectToWidgetProps)
      // The fix separates filter calculation (widgetsWithCommonFilters) from JTD application (widgetsWithFilterAndJtd)
      // So changing theme should only affect JTD handlers/styling, not filters
      currentTheme = {
        ...initialTheme,
        typography: {
          ...initialTheme.typography,
          hyperlinkColor: '#ff0000', // Change hyperlink color
        },
      };

      result.rerender(
        <SisenseContextProvider {...contextProviderProps}>
          <ThemeWrapper theme={currentTheme}>
            <CombinedProvider>
              <TestComponent />
            </CombinedProvider>
          </ThemeWrapper>
        </SisenseContextProvider>,
      );

      // Wait for rerender
      await waitFor(() => {
        expect(capturedRefs).not.toBeNull();
      });

      const afterThemeChangeRefs = readCapturedRefs();

      // KEY ASSERTIONS:
      // Filters should maintain the SAME REFERENCE (not just equal content)
      // This proves that widgetsWithCommonFilters did not recalculate
      //
      // Note: If this test fails, it means something in the dependency chain is still changing.
      // The fix requires that widgetsOptions, widgets, and filters remain stable across renders.
      expect(afterThemeChangeRefs.widgetFilters).toBe(initialRefs.widgetFilters);
      expect(afterThemeChangeRefs.dashboardFilters).toBe(initialRefs.dashboardFilters);
      expect(afterThemeChangeRefs.widgetHighlights).toBe(initialRefs.widgetHighlights);
    });
  });

  describe('navigator scroll persistence integration', () => {
    const widgetWithNavigator: WidgetProps = {
      id: 'nav-widget',
      widgetType: 'chart',
      chartType: 'line',
      dataOptions: {
        category: [DM.Commerce.AgeRange],
        value: [measureFactory.sum(DM.Commerce.Cost)],
        breakBy: [],
      },
      filters: [],
      highlights: [],
      styleOptions: { navigator: { enabled: true } },
    };

    it('injects onScrollerChange into navigator when persistence is provided', () => {
      const persistence = {
        addWidget: vi.fn(),
        updateWidget: vi.fn().mockResolvedValue(undefined),
      };

      const { result } = renderComposedDashboard(
        { widgets: [widgetWithNavigator] },
        { persistence },
      );

      const widget = result.current.dashboard.widgets[0] as {
        styleOptions?: { navigator?: { onScrollerChange?: unknown } };
      };
      expect(widget.styleOptions?.navigator?.onScrollerChange).toBeTypeOf('function');
    });

    it('injects onScrollerChange even when persistence is not provided (optimistic apply only)', () => {
      const { result } = renderComposedDashboard({ widgets: [widgetWithNavigator] });

      const widget = result.current.dashboard.widgets[0] as {
        styleOptions?: { navigator?: { onScrollerChange?: unknown } };
      };
      expect(widget.styleOptions?.navigator?.onScrollerChange).toBeTypeOf('function');
    });

    it('gives each widget its own independent scroll handler', () => {
      const secondWidget: WidgetProps = {
        ...widgetWithNavigator,
        id: 'nav-widget-2',
      };
      const persistence = {
        addWidget: vi.fn(),
        updateWidget: vi.fn().mockResolvedValue(undefined),
      };

      const { result } = renderComposedDashboard(
        { widgets: [widgetWithNavigator, secondWidget] },
        { persistence },
      );

      const [w1, w2] = result.current.dashboard.widgets as Array<{
        styleOptions?: { navigator?: { onScrollerChange?: unknown } };
      }>;
      expect(w1.styleOptions?.navigator?.onScrollerChange).toBeTypeOf('function');
      expect(w2.styleOptions?.navigator?.onScrollerChange).toBeTypeOf('function');
      expect(w1.styleOptions?.navigator?.onScrollerChange).not.toBe(
        w2.styleOptions?.navigator?.onScrollerChange,
      );
    });
  });

  describe('consumer callbacks chained through widget updates persistence', () => {
    const makePersistence = () => ({
      addWidget: vi.fn(),
      updateWidget: vi.fn().mockResolvedValue(undefined),
    });

    it('calls a navigator onScrollerChange and persists the scroller location', async () => {
      const persistence = makePersistence();
      const onScrollerChange = vi.fn();
      const widget: WidgetProps = {
        id: 'nav-widget',
        widgetType: 'chart',
        chartType: 'line',
        dataOptions: { category: [DM.Commerce.AgeRange], value: [], breakBy: [] },
        styleOptions: { navigator: { enabled: true, onScrollerChange } },
      };

      const { result } = renderComposedDashboard({ widgets: [widget] }, { persistence });

      act(() => {
        (
          result.current.dashboard.widgets[0] as {
            styleOptions: { navigator: { onScrollerChange: (min: number, max: number) => void } };
          }
        ).styleOptions.navigator.onScrollerChange(10, 90);
      });

      expect(onScrollerChange).toHaveBeenCalledWith(10, 90);
      await waitFor(() =>
        expect(persistence.updateWidget).toHaveBeenCalledWith('nav-widget', {
          styleOptions: { navigator: { scrollerLocation: { min: 10, max: 90 } } },
        }),
      );
    });

    it('calls a table onColumnsResize and persists the column widths', async () => {
      const persistence = makePersistence();
      const onColumnsResize = vi.fn();
      const widget: WidgetProps = {
        id: 'table-widget',
        widgetType: 'chart',
        chartType: 'table',
        dataOptions: { columns: [DM.Commerce.AgeRange] },
        styleOptions: { columns: { onColumnsResize } },
      };

      const { result } = renderComposedDashboard({ widgets: [widget] }, { persistence });

      act(() => {
        (
          result.current.dashboard.widgets[0] as {
            styleOptions: { columns: { onColumnsResize: (widths: number[]) => void } };
          }
        ).styleOptions.columns.onColumnsResize([120, 200]);
      });

      expect(onColumnsResize).toHaveBeenCalledWith([120, 200]);
      await waitFor(() =>
        expect(persistence.updateWidget).toHaveBeenCalledWith('table-widget', {
          styleOptions: { columns: { widths: [120, 200] } },
        }),
      );
    });

    it('calls a custom widget onChange with a visualization state event and persists it', async () => {
      const persistence = makePersistence();
      const onChange = vi.fn();
      const onWidgetChangeEvent = vi.fn();
      const widget: WidgetProps = {
        id: 'custom-widget',
        widgetType: 'custom',
        customWidgetType: 'my-plugin',
        dataOptions: {},
        onChange,
      };
      const update = { customOptions: { lastPage: 3 } };
      const event: CustomWidgetChangeEvent = {
        type: 'visualizationState/changed',
        payload: update,
      };

      const { result } = renderComposedDashboard(
        { widgets: [widget] },
        { persistence, onWidgetChangeEvent, definitions: MY_PLUGIN_DEFINITIONS },
      );

      act(() => {
        const composed = result.current.dashboard.widgets[0];
        if (!isCustomWidgetProps(composed)) throw new Error('Expected a custom widget');
        composed.onChange?.(event);
      });

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(event);
      expect(onWidgetChangeEvent).toHaveBeenCalledWith('custom-widget', event);
      await waitFor(() =>
        expect(persistence.updateWidget).toHaveBeenCalledWith('custom-widget', update),
      );
      expect(persistence.updateWidget).toHaveBeenCalledTimes(1);
    });

    it('still routes chart widget change events through change detection', () => {
      const onChange = vi.fn();
      const onWidgetChangeEvent = vi.fn();
      const event = { type: 'title/changed', payload: { title: 'Renamed' } } as const;

      const { result } = renderComposedDashboard(
        { widgets: [{ ...widgetPropsMock, onChange }] },
        { onWidgetChangeEvent },
      );

      act(() => {
        (result.current.dashboard.widgets[0] as { onChange: (e: typeof event) => void }).onChange(
          event,
        );
      });

      expect(onChange).toHaveBeenCalledWith(event);
      expect(onWidgetChangeEvent).toHaveBeenCalledWith('widget-1', event);
      expect(getProperty(result.current.dashboard.widgets[0], 'title')).toBe('Renamed');
    });
  });

  describe('convert filter to widget (filter tile action)', () => {
    type EditMode = NonNullable<
      NonNullable<ComposableDashboardProps['config']>['widgetsPanel']
    >['editMode'];

    // The action also needs the dashboard to be edited right now, like duplicate and rename.
    const configWithAction = (
      enabled: boolean,
      editMode: EditMode = { enabled: true, isEditing: true },
    ): ComposableDashboardProps['config'] => ({
      filtersPanel: { actions: { convertToWidget: { enabled } } },
      widgetsPanel: { editMode },
    });

    // A custom filter, which a conversion has to confirm: it becomes include-all.
    const customFilter = () =>
      filterFactory.customFilter(
        DM.Commerce.Gender,
        { custom: true, isAdvanced: true, members: ['Female'] },
        { guid: 'gender' },
      );

    const render = (
      config: ComposableDashboardProps['config'],
      filters: Filter[] = [customFilter()],
    ) =>
      renderHook(
        () =>
          useComposedDashboard<DashboardProps>({
            widgets: [{ ...widgetPropsMock, id: 'chart-1' }],
            filters,
            config,
            // The filter names no data source of its own, so the dashboard's default is used.
            defaultDataSource: DM.DataSource,
          }),
        { wrapper: CombinedProvider },
      );

    const clickConvertToWidget = (result: ReturnType<typeof render>['result'], guid = 'gender') => {
      const item =
        result.current.convertFilterToWidget.filterTilePropsMap?.[guid]?.config?.header?.menu
          ?.items?.[0];
      if (!item || item.type !== 'action') throw new Error('The tile has no action');
      act(() => item.onClick?.());
    };

    it('offers the action on the filter tiles only while it is on', () => {
      expect(
        Object.keys(
          render(configWithAction(true)).result.current.convertFilterToWidget.filterTilePropsMap ??
            {},
        ),
      ).toEqual(['gender']);
      expect(
        render(configWithAction(false)).result.current.convertFilterToWidget.filterTilePropsMap,
      ).toBeUndefined();
      expect(
        render(undefined).result.current.convertFilterToWidget.filterTilePropsMap,
      ).toBeUndefined();
    });

    it.each([
      ['the dashboard is only being viewed', { enabled: true, isEditing: false }],
      ['edit mode is off', { enabled: false, isEditing: true }],
      [
        'changes are applied as a batch',
        { enabled: true, isEditing: true, applyChangesAsBatch: { enabled: true } },
      ],
    ] satisfies Array<[string, EditMode]>)(
      'is not offered although the host turned it on, when %s',
      (_case, editMode) => {
        const { result } = render(configWithAction(true, editMode));

        expect(result.current.convertFilterToWidget.filterTilePropsMap).toBeUndefined();
      },
    );

    it('is not offered without any edit mode settings, as for a dashboard that is only shown', () => {
      const { result } = render({
        filtersPanel: { actions: { convertToWidget: { enabled: true } } },
      });

      expect(result.current.convertFilterToWidget.filterTilePropsMap).toBeUndefined();
    });

    it('converts the filter in place into a filter widget at the top, once confirmed', async () => {
      const { result } = render(configWithAction(true));

      clickConvertToWidget(result);
      expect(result.current.convertFilterToWidget.dialogProps).toMatchObject({
        open: true,
        reasons: ['custom'],
      });
      // Nothing changes before the answer.
      expect(result.current.dashboard.widgets).toHaveLength(1);

      act(() => result.current.convertFilterToWidget.dialogProps.onConfirm());

      await waitFor(() => expect(result.current.dashboard.widgets).toHaveLength(2));
      const filters = getFiltersArray(result.current.dashboard.filters);
      expect(filters).toHaveLength(1);
      expect(filters[0].config).toMatchObject({ guid: 'gender' });
      expect(isIncludeAllMembersFilter(filters[0])).toBe(true);

      const layoutWidgetIds = (result.current.dashboard.layoutOptions?.widgetsPanel?.columns ?? [])
        .flatMap((column) => column.rows)
        .flatMap((row) => row.cells.map((cell) => cell.widgetId));
      const widget = result.current.dashboard.widgets.find(
        (candidate) => candidate.id !== 'chart-1',
      );
      expect(widget).toMatchObject({ widgetType: 'filter', filterType: 'members' });
      expect(layoutWidgetIds).toEqual([widget?.id, 'chart-1']);
      // The widget owns the filter now: its tile turns read-only and no second filter appears.
      expect(result.current.filterWidgetLinkedIds).toEqual(['gender']);
      expect(result.current.convertFilterToWidget.filterTilePropsMap).toEqual({});
    });

    it('changes nothing when the designer cancels', () => {
      const { result } = render(configWithAction(true));

      clickConvertToWidget(result);
      act(() => result.current.convertFilterToWidget.dialogProps.onCancel());

      expect(result.current.convertFilterToWidget.dialogProps.open).toBe(false);
      expect(result.current.dashboard.widgets).toHaveLength(1);
      expect(getFiltersArray(result.current.dashboard.filters)[0].jaql()).toEqual(
        customFilter().jaql(),
      );
    });

    it('converts a locked filter at once, with no dialog, and keeps it locked', async () => {
      const locked = filterFactory.members(DM.Commerce.Gender, ['Female'], {
        guid: 'gender',
        locked: true,
      });
      const { result } = render(configWithAction(true), [locked]);

      clickConvertToWidget(result);

      expect(result.current.convertFilterToWidget.dialogProps.open).toBe(false);
      await waitFor(() => expect(result.current.dashboard.widgets).toHaveLength(2));
      expect(getFiltersArray(result.current.dashboard.filters)[0].config).toMatchObject({
        guid: 'gender',
        locked: true,
      });
    });

    it('keeps a converted date filter at its own level, which stays available to the new widget', async () => {
      const dateFilter = filterFactory.members(DM.Commerce.Date.Years, ['2009-01-01T00:00:00'], {
        guid: 'date',
      });
      const { result } = render(configWithAction(true), [dateFilter]);

      clickConvertToWidget(result, 'date');

      await waitFor(() => expect(result.current.dashboard.widgets).toHaveLength(2));
      const widget = result.current.dashboard.widgets.find(
        (candidate) => candidate.id !== 'chart-1',
      );
      if (!widget || !isFilterWidgetProps(widget)) throw new Error('A filter widget was added');
      // The widget owns the filter, so the level the filter holds is not "taken by another".
      expect(result.current.filterWidgetLinkedIds).toEqual(['date']);
      expect(widget.excludedDateLevels ?? []).not.toContain('Years');
      expect(getFiltersArray(result.current.dashboard.filters)).toHaveLength(1);
    });
  });

  describe('FilterWidget deletion removes the linked filter', () => {
    const layoutWith = (widgetIds: string[]): WidgetsPanelLayout => ({
      columns: [
        {
          widthPercentage: 100,
          rows: widgetIds.map((widgetId) => ({
            cells: [{ widthPercentage: 100, widgetId }],
          })),
        },
      ],
    });

    const makeFilterWidget = (id: string): WidgetProps => ({
      id,
      widgetType: 'filter',
      attribute: DM.Commerce.Gender,
      filterType: 'members',
    });

    const getFilters = (r: { current: ComposedDashboardResult<ComposableDashboardProps> }) =>
      r.current.dashboard.filters as Filter[];

    it('drops the backing filter when the filter widget leaves the layout', async () => {
      const linkedFilter = filterFactory.members(DM.Commerce.Gender, ['Female']);
      const fw = makeFilterWidget('fw1');
      const chart = { ...widgetPropsMock, id: 'chart1' };

      const props = (layout: WidgetsPanelLayout): ComposableDashboardProps => ({
        widgets: [fw, chart],
        filters: [linkedFilter],
        widgetsOptions: { fw1: { filterWidgetOptions: { filterId: linkedFilter.config.guid } } },
        layoutOptions: { widgetsPanel: layout },
      });

      const { result, rerender } = renderComposedDashboard(props(layoutWith(['fw1', 'chart1'])));

      // On mount the filter is present (deletion effect must not fire on first render).
      expect(getFilters(result).some((f) => f.config.guid === linkedFilter.config.guid)).toBe(true);

      // Delete the filter widget: it leaves the layout but the widget object lingers
      // in the widgets array until the model syncs (mirrors the real delete path).
      rerender(props(layoutWith(['chart1'])));

      await waitFor(() => {
        expect(getFilters(result).some((f) => f.config.guid === linkedFilter.config.guid)).toBe(
          false,
        );
      });
      expect(result.current.filterWidgetLinkedIds).toEqual([]);
    });

    it('reports and drops the filter of every dimension of a FilterWidget with several', async () => {
      const genderFilter = filterFactory.members(DM.Commerce.Gender, ['Female']);
      const ageFilter = filterFactory.members(DM.Commerce.AgeRange, ['35-44']);
      const fw: WidgetProps = {
        id: 'fw2',
        widgetType: 'filter',
        attribute: DM.Commerce.Gender,
        dimensions: [{ attribute: DM.Commerce.Gender }, { attribute: DM.Commerce.AgeRange }],
      };
      const chart = { ...widgetPropsMock, id: 'chart1' };
      const props = (layout: WidgetsPanelLayout): ComposableDashboardProps => ({
        widgets: [fw, chart],
        filters: [genderFilter, ageFilter],
        widgetsOptions: {
          fw2: {
            filterWidgetOptions: {
              filterId: genderFilter.config.guid,
              filterIds: [genderFilter.config.guid, ageFilter.config.guid],
            },
          },
        },
        layoutOptions: { widgetsPanel: layout },
      });

      const { result, rerender } = renderComposedDashboard(props(layoutWith(['fw2', 'chart1'])));

      expect(result.current.filterWidgetLinkedIds).toEqual([
        genderFilter.config.guid,
        ageFilter.config.guid,
      ]);

      rerender(props(layoutWith(['chart1'])));

      await waitFor(() => {
        expect(getFilters(result)).toEqual([]);
      });
      expect(result.current.filterWidgetLinkedIds).toEqual([]);
    });

    /**
     * The Fusion "Compose SDK compatible" contract, which is narrower than it looks: the host
     * bridge forwards `filters/updated` but DROPS `widget/dateLevelChanged`, so a level change
     * never reaches the widget's stored metadata — the host keeps pushing the dashboard back with
     * the widget at the level it was saved at. The committed level therefore has to be read from
     * the filter, which the host does round-trip; taking it from the widget attribute reverted a
     * Years commit to Quarters and re-published the year's member as a quarter.
     */
    it('keeps a committed level when the host echoes the widget back at the old one', async () => {
      const quartersFilter = filterFactory.members(DM.Commerce.Date.Quarters, [
        '2013-10-01T00:00:00',
      ]);
      const dateWidget = (attribute: Attribute): WidgetProps => ({
        id: 'fw-date',
        widgetType: 'filter',
        attribute,
        filterType: 'members',
      });

      const props = (filters: Filter[]): ComposableDashboardProps => ({
        // The host's copy of the widget never leaves Quarters — its level event was dropped.
        widgets: [dateWidget(DM.Commerce.Date.Quarters)],
        filters,
        widgetsOptions: {
          'fw-date': { filterWidgetOptions: { filterId: quartersFilter.config.guid } },
        },
        layoutOptions: { widgetsPanel: layoutWith(['fw-date']) },
      });

      const { result, rerender } = renderComposedDashboard(props([quartersFilter]));

      const widgetOf = (r: typeof result) =>
        r.current.dashboard.widgets[0] as unknown as {
          attribute: Attribute;
          filter: Filter | null;
          onChange: (event: { type: string; payload: Record<string, unknown> }) => void;
        };

      // The widget commits Years + 2009, reporting the level first and the selection second.
      const yearsAttribute = DM.Commerce.Date.Years;
      const committed = filterFactory.members(yearsAttribute, ['2009-01-01T00:00:00']);
      act(() => {
        widgetOf(result).onChange({
          type: 'dateLevel/changed',
          payload: { attribute: yearsAttribute },
        });
      });
      act(() => {
        widgetOf(result).onChange({ type: 'filter/changed', payload: { filter: committed } });
      });

      await waitFor(() => {
        expect(getFilters(result)).toHaveLength(1);
      });
      expect(getFilters(result)[0].attribute).toEqual(yearsAttribute);

      // The host applies the filters and pushes its dashboard back — widget still at Quarters.
      rerender(props(getFilters(result)));

      await waitFor(() => {
        expect(getFilters(result)).toHaveLength(1);
      });
      expect(getFilters(result)[0].attribute).toEqual(yearsAttribute);
      // And the widget is still handed the filter it committed, not nothing.
      expect(widgetOf(result).filter?.attribute).toEqual(yearsAttribute);
    });

    it('keeps the filter when the widget stays in the layout (no false positive)', async () => {
      const linkedFilter = filterFactory.members(DM.Commerce.Gender, ['Female']);
      const fw = makeFilterWidget('fw1');

      const props = (layout: WidgetsPanelLayout): ComposableDashboardProps => ({
        widgets: [fw],
        filters: [linkedFilter],
        widgetsOptions: { fw1: { filterWidgetOptions: { filterId: linkedFilter.config.guid } } },
        layoutOptions: { widgetsPanel: layout },
      });

      const { result, rerender } = renderComposedDashboard(props(layoutWith(['fw1'])));

      // A layout re-emit that still contains the widget must not drop the filter.
      rerender(props(layoutWith(['fw1'])));

      await waitFor(() => {
        expect(result.current.dashboard.widgets.length).toBe(1);
      });
      expect(getFilters(result).some((f) => f.config.guid === linkedFilter.config.guid)).toBe(true);
    });
  });

  describe('a filter widget follows the filter something else changed', () => {
    const filterWidget = (
      id: string,
      filterType: 'members' | 'condition' | 'rank',
    ): WidgetProps => ({
      id,
      widgetType: 'filter',
      attribute: DM.Commerce.Gender,
      filterType,
    });
    const filterWidgetProps = (
      result: { current: ComposedDashboardResult<ComposableDashboardProps> },
      id: string,
    ) =>
      result.current.dashboard.widgets.find((widget) => widget.id === id) as unknown as {
        filterType?: string;
        filter: Filter | null;
        dimensions?: Array<{ filterType?: string; filter: Filter | null }>;
        onChange: (event: { type: string; payload: Record<string, unknown> }) => void;
      };
    const getFilters = (r: { current: ComposedDashboardResult<ComposableDashboardProps> }) =>
      getFiltersArray(r.current.dashboard.filters);

    it('shows a selection over a Condition widget as a List, with its tile linked', () => {
      const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);

      const { result } = renderComposedDashboard({
        widgets: [filterWidget('fw', 'condition')],
        filters: [selection],
        layoutOptions: { widgetsPanel: layoutWith(['fw']) },
      });

      expect(filterWidgetProps(result, 'fw')).toMatchObject({
        filter: selection,
        dimensions: [{ filterType: 'members', filter: selection }],
      });
      expect(result.current.filterWidgetLinkedIds).toEqual([selection.config.guid]);
    });

    it('leaves a filter another widget shows to that widget', () => {
      const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);

      const { result } = renderComposedDashboard({
        widgets: [filterWidget('list', 'members'), filterWidget('rank', 'rank')],
        filters: [selection],
        layoutOptions: { widgetsPanel: layoutWith(['list', 'rank']) },
      });

      expect(filterWidgetProps(result, 'list').filter).toBe(selection);
      expect(filterWidgetProps(result, 'rank')).toMatchObject({ filterType: 'rank', filter: null });
    });

    it('replaces the filter it follows on its next change, keeping one filter on the field', async () => {
      const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);
      const next = filterFactory.members(DM.Commerce.Gender, ['Male']);

      const { result } = renderComposedDashboard({
        widgets: [filterWidget('fw', 'condition')],
        filters: [selection],
        layoutOptions: { widgetsPanel: layoutWith(['fw']) },
      });

      act(() => {
        filterWidgetProps(result, 'fw').onChange({
          type: 'filter/changed',
          payload: { filter: next },
        });
      });

      await waitFor(() => {
        expect(getFilters(result)).toHaveLength(1);
        expect(getFilters(result)[0]).toMatchObject({
          members: ['Male'],
          config: { guid: selection.config.guid },
        });
      });
    });

    it('changes only the dimension whose filter changed', () => {
      const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);
      const ages = filterFactory.members(DM.Commerce.AgeRange, ['35-44']);
      const widget: WidgetProps = {
        id: 'fw',
        widgetType: 'filter',
        attribute: DM.Commerce.Gender,
        dimensions: [
          { attribute: DM.Commerce.Gender, filterType: 'condition' },
          { attribute: DM.Commerce.AgeRange, filterType: 'members' },
        ],
      };

      const { result } = renderComposedDashboard({
        widgets: [widget],
        filters: [selection, ages],
        layoutOptions: { widgetsPanel: layoutWith(['fw']) },
      });

      expect(filterWidgetProps(result, 'fw').dimensions).toMatchObject([
        { filterType: 'members', filter: selection },
        { filterType: 'members', filter: ages },
      ]);
    });

    it('makes a selection over a Condition widget a List for good, so un-selecting keeps the List', async () => {
      const condition = filterFactory.contains(DM.Commerce.Gender, 'ale');
      const chart: WidgetProps = {
        id: 'chart',
        widgetType: 'chart',
        chartType: 'column',
        dataOptions: {
          category: [DM.Commerce.Gender],
          value: [measureFactory.sum(DM.Commerce.Cost)],
          breakBy: [],
        },
      };
      const { result } = renderComposedDashboard({
        widgets: [filterWidget('fw', 'condition'), chart],
        filters: [condition],
        layoutOptions: { widgetsPanel: layoutWith(['fw', 'chart']) },
      });
      const clickFemale = () => {
        const chartProps = result.current.dashboard.widgets.find(
          (widget) => widget.id === 'chart',
        ) as ChartWidgetProps;
        const dataOptions = chartProps.dataOptions as CartesianChartDataOptions;
        const point: DataPoint = {
          value: 10,
          categoryValue: 'Female',
          categoryDisplayValue: 'Female',
          entries: {
            category: [
              {
                dataOption: dataOptions.category[0],
                attribute: dataOptions.category[0] as Attribute,
                value: 'Female',
                displayValue: 'Female',
              },
            ],
            value: [
              {
                dataOption: dataOptions.value[0],
                measure: dataOptions.value[0] as Measure,
                value: 10,
                displayValue: '10',
              },
            ],
            breakBy: [],
          },
        };
        // The handler takes every chart's point; a cartesian point is the one this chart emits.
        const onDataPointClick = chartProps.onDataPointClick as
          | ((dataPoint: DataPoint, nativeEvent: PointerEvent) => void)
          | undefined;
        // jsdom has no PointerEvent; the handler does not read the native event.
        act(() => onDataPointClick?.(point, new MouseEvent('click') as PointerEvent));
      };
      /* The type of the widget's one dimension, as the widget reads it: from the top-level props
         until the follow writes the widget's `dimensions`. */
      const storedFilterType = () =>
        getFilterWidgetDimensions(
          result.current.dashboard.widgets.find(
            (widget) => widget.id === 'fw',
          ) as unknown as FilterWidgetProps,
        )[0].filterType;

      expect(storedFilterType()).toBe('condition');

      clickFemale();
      await waitFor(() =>
        expect(getFilters(result)[0]).toMatchObject({
          members: ['Female'],
          config: { guid: condition.config.guid },
        }),
      );
      expect(storedFilterType()).toBe('members');

      // The same point again un-selects it: the filter is include-all, which carries no type.
      clickFemale();
      await waitFor(() => expect(getFilters(result)[0]).toMatchObject({ members: [] }));
      expect(storedFilterType()).toBe('members');
    });

    it('takes the filter it follows with it when the widget is deleted', async () => {
      const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);
      const chart = { ...widgetPropsMock, id: 'chart1' };
      const props = (layout: WidgetsPanelLayout): ComposableDashboardProps => ({
        widgets: [filterWidget('fw', 'condition'), chart],
        filters: [selection],
        layoutOptions: { widgetsPanel: layout },
      });

      const { result, rerender } = renderComposedDashboard(props(layoutWith(['fw', 'chart1'])));
      rerender(props(layoutWith(['chart1'])));

      await waitFor(() => expect(getFilters(result)).toEqual([]));
    });
  });

  describe('a selection adds filter widgets', () => {
    // The Sisense instance lets a selection add filter widgets.
    const renderWithCreation = <D extends ComposableDashboardProps | DashboardProps>(
      props: D,
      options: RenderComposedDashboardOptions = {},
    ) =>
      renderComposedDashboard(props, {
        ...options,
        appSettings: { filterWidgetCreateOnSelectionEnabled: true, ...options.appSettings },
      });
    const chartOn = (id: string, category: Attribute): WidgetProps => ({
      id,
      widgetType: 'chart',
      chartType: 'column',
      dataOptions: {
        category: [category],
        value: [measureFactory.sum(DM.Commerce.Cost)],
        breakBy: [],
      },
    });
    type Result = { current: ComposedDashboardResult<ComposableDashboardProps> };

    const clickPoint = (result: Result, chartId: string, value: string) => {
      const chartProps = result.current.dashboard.widgets.find(
        (widget) => widget.id === chartId,
      ) as ChartWidgetProps;
      const dataOptions = chartProps.dataOptions as CartesianChartDataOptions;
      const point: DataPoint = {
        value: 10,
        categoryValue: value,
        categoryDisplayValue: value,
        entries: {
          category: [
            {
              dataOption: dataOptions.category[0],
              attribute: dataOptions.category[0] as Attribute,
              value,
              displayValue: value,
            },
          ],
          value: [
            {
              dataOption: dataOptions.value[0],
              measure: dataOptions.value[0] as Measure,
              value: 10,
              displayValue: '10',
            },
          ],
          breakBy: [],
        },
      };
      const onDataPointClick = chartProps.onDataPointClick as
        | ((dataPoint: DataPoint, nativeEvent: PointerEvent) => void)
        | undefined;
      // jsdom has no PointerEvent; the handler does not read the native event.
      act(() => onDataPointClick?.(point, new MouseEvent('click') as PointerEvent));
    };
    const filterWidgetsOf = (result: Result) =>
      result.current.dashboard.widgets.filter(isFilterWidgetProps);
    const firstCellOf = (result: Result) =>
      result.current.dashboard.layoutOptions?.widgetsPanel?.columns[0]?.rows[0]?.cells[0]?.widgetId;
    const getFilters = (result: Result) => getFiltersArray(result.current.dashboard.filters);
    const widgetsOptionsOf = (result: Result) => result.current.dashboard.widgetsOptions;
    // Lets the queued work of a selection run.
    const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));

    it('adds a marked List filter widget at the top of the layout for a field no filter widget shows', async () => {
      const { result } = renderWithCreation({
        widgets: [chartOn('chart', DM.Commerce.Gender)],
        filters: [],
        layoutOptions: { widgetsPanel: layoutWith(['chart']) },
      });

      clickPoint(result, 'chart', 'Female');

      await waitFor(() => expect(filterWidgetsOf(result)).toHaveLength(1));
      const [added] = filterWidgetsOf(result);
      expect(added).toMatchObject({
        filterType: 'members',
        attribute: { expression: DM.Commerce.Gender.expression },
      });
      expect(firstCellOf(result)).toBe(added.id);
      expect(widgetsOptionsOf(result)?.[added.id]?.partialDtoOptions?.style).toMatchObject({
        createdByCrossFiltering: true,
      });
      expect(getFilters(result)).toEqual([expect.objectContaining({ members: ['Female'] })]);
      // The new widget shows the filter the selection wrote, so its tile is read-only.
      await waitFor(() =>
        expect(result.current.filterWidgetLinkedIds).toEqual([getFilters(result)[0].config.guid]),
      );
    });

    it('adds the filter widget when the host writes the selection back in its own form at once', async () => {
      const host: { setFilters?: (filters: Filter[]) => void } = {};
      let wroteBack = false;
      const { result } = renderWithCreation(
        {
          widgets: [chartOn('chart', DM.Commerce.Gender)],
          filters: [],
          layoutOptions: { widgetsPanel: layoutWith(['chart']) },
        },
        {
          // Inside the dispatch that applies the selection, the host stores the same filter in
          // another form: same guid, a different JAQL.
          onFiltersChange: (filters) => {
            if (wroteBack) return;
            wroteBack = true;
            const [written] = getFiltersArray(filters);
            host.setFilters?.([
              filterFactory.members(written.attribute, ['Female'], {
                guid: written.config.guid,
                excludeMembers: true,
              }),
            ]);
          },
        },
      );
      host.setFilters = result.current.setFilters;

      clickPoint(result, 'chart', 'Female');

      await waitFor(() => expect(filterWidgetsOf(result)).toHaveLength(1));
      expect(wroteBack).toBe(true);
      // The dashboard holds the host's form, not the one the selection wrote.
      expect(getFiltersArray(result.current.dashboard.filters)[0].jaql()).toMatchObject({
        jaql: { filter: { exclude: { members: ['Female'] } } },
      });
    });

    it('adds the field of a later selection to the filter widget it created', async () => {
      const { result } = renderWithCreation({
        widgets: [chartOn('gender', DM.Commerce.Gender), chartOn('ages', DM.Commerce.AgeRange)],
        filters: [],
        layoutOptions: { widgetsPanel: layoutWith(['gender', 'ages']) },
      });

      clickPoint(result, 'gender', 'Female');
      await waitFor(() => expect(filterWidgetsOf(result)).toHaveLength(1));
      clickPoint(result, 'ages', '35-44');

      await waitFor(() =>
        expect(
          filterWidgetsOf(result)[0].dimensions?.map(({ attribute }) => attribute.expression),
        ).toEqual([DM.Commerce.Gender.expression, DM.Commerce.AgeRange.expression]),
      );
      expect(filterWidgetsOf(result)).toHaveLength(1);
    });

    it('adds nothing for a field a filter widget already shows', async () => {
      const { result } = renderWithCreation({
        widgets: [
          {
            id: 'fw',
            widgetType: 'filter',
            attribute: DM.Commerce.Gender,
            filterType: 'members',
          },
          chartOn('chart', DM.Commerce.Gender),
        ],
        filters: [],
        layoutOptions: { widgetsPanel: layoutWith(['fw', 'chart']) },
      });

      clickPoint(result, 'chart', 'Female');
      await waitFor(() =>
        expect(getFilters(result)).toEqual([expect.objectContaining({ members: ['Female'] })]),
      );
      await settle();

      expect(filterWidgetsOf(result).map(({ id }) => id)).toEqual(['fw']);
    });

    it('counts only the filter widgets the shown layout holds, a draft that removed one included', async () => {
      const { result } = renderWithCreation(
        {
          widgets: [
            {
              id: 'fw',
              widgetType: 'filter',
              attribute: DM.Commerce.Gender,
              filterType: 'members',
            },
            chartOn('chart', DM.Commerce.Gender),
          ],
          filters: [],
          layoutOptions: { widgetsPanel: layoutWith(['fw', 'chart']) },
        },
        // A pending draft that removed the filter widget: the dashboard shows only the chart.
        { layoutOverride: layoutWith(['chart']) },
      );

      clickPoint(result, 'chart', 'Female');

      await waitFor(() => expect(filterWidgetsOf(result)).toHaveLength(2));
    });

    it('adds a filter widget by default, with no cross-filtering config', async () => {
      const { result } = renderWithCreation({
        widgets: [chartOn('chart', DM.Commerce.Gender)],
        filters: [],
        layoutOptions: { widgetsPanel: layoutWith(['chart']) },
      });

      clickPoint(result, 'chart', 'Female');

      await waitFor(() => expect(filterWidgetsOf(result)).toHaveLength(1));
      expect(firstCellOf(result)).toBe(filterWidgetsOf(result)[0].id);
    });

    it('adds nothing below a provider that turns adding off', async () => {
      const Providers = createComposedDashboardWrapper([], undefined, {
        filterWidgetCreateOnSelectionEnabled: true,
      });
      const { result } = renderHook(
        () =>
          useComposedDashboardInternal({
            widgets: [chartOn('chart', DM.Commerce.Gender)],
            filters: [],
            layoutOptions: { widgetsPanel: layoutWith(['chart']) },
          }),
        {
          wrapper: ({ children }) => (
            <Providers>
              <SelectionAddsFilterWidgetsProvider value={false}>
                {children}
              </SelectionAddsFilterWidgetsProvider>
            </Providers>
          ),
        },
      );

      clickPoint(result, 'chart', 'Female');
      await waitFor(() =>
        expect(getFilters(result)).toEqual([expect.objectContaining({ members: ['Female'] })]),
      );
      await settle();

      expect(filterWidgetsOf(result)).toEqual([]);
      expect(result.current.dashboard.widgets.map(({ id }) => id)).toEqual(['chart']);
    });

    it.each([
      ['the instance does not allow it', { filterWidgetCreateOnSelectionEnabled: false }],
      ['the hook runs without a Sisense application', undefined],
    ])('adds nothing when %s', async (_, appSettings) => {
      const { result } = renderComposedDashboard(
        {
          widgets: [chartOn('chart', DM.Commerce.Gender)],
          filters: [],
          layoutOptions: { widgetsPanel: layoutWith(['chart']) },
        },
        { appSettings },
      );

      clickPoint(result, 'chart', 'Female');
      await waitFor(() =>
        expect(getFilters(result)).toEqual([expect.objectContaining({ members: ['Female'] })]),
      );
      await settle();

      expect(filterWidgetsOf(result)).toEqual([]);
      expect(result.current.dashboard.widgets.map(({ id }) => id)).toEqual(['chart']);
    });

    it('adds nothing while the dashboard is edited with changes applied as a batch', async () => {
      const { result } = renderWithCreation({
        widgets: [chartOn('chart', DM.Commerce.Gender)],
        filters: [],
        layoutOptions: { widgetsPanel: layoutWith(['chart']) },
        config: {
          widgetsPanel: {
            editMode: { enabled: true, isEditing: true, applyChangesAsBatch: { enabled: true } },
          },
        },
      });

      clickPoint(result, 'chart', 'Female');
      await waitFor(() =>
        expect(getFilters(result)).toEqual([expect.objectContaining({ members: ['Female'] })]),
      );
      await settle();

      expect(filterWidgetsOf(result)).toEqual([]);
    });

    it('adds nothing for a queued selection once batch editing has started', async () => {
      const dashboard = (editMode?: object) => ({
        widgets: [chartOn('chart', DM.Commerce.Gender)],
        filters: [],
        layoutOptions: { widgetsPanel: layoutWith(['chart']) },
        config: { widgetsPanel: editMode ? { editMode } : {} },
      });
      const { result, rerender } = renderWithCreation(dashboard());

      clickPoint(result, 'chart', 'Female');
      // Batch editing starts before the queued selection gets its turn.
      rerender(
        dashboard({ enabled: true, isEditing: true, applyChangesAsBatch: { enabled: true } }),
      );
      await settle();

      expect(filterWidgetsOf(result)).toEqual([]);
    });

    it('adds nothing when a selection is cleared', async () => {
      const { result } = renderWithCreation({
        widgets: [chartOn('chart', DM.Commerce.Gender)],
        filters: [],
        layoutOptions: { widgetsPanel: layoutWith(['chart']) },
      });

      clickPoint(result, 'chart', 'Female');
      await waitFor(() => expect(filterWidgetsOf(result)).toHaveLength(1));
      const [added] = filterWidgetsOf(result);
      clickPoint(result, 'chart', 'Female');
      await waitFor(() => expect(getFilters(result)[0]).toMatchObject({ members: [] }));
      await settle();

      expect(filterWidgetsOf(result).map(({ id }) => id)).toEqual([added.id]);
    });
  });
});

describe('useComposedDashboard — the filter widget lock item', () => {
  const LOCK_ITEM_ID = 'widget-header-menu-lock-filter-widget';
  const gender = filterFactory.members(DM.Commerce.Gender, ['Female'], { guid: 'f-gender' });
  const age = filterFactory.members(DM.Commerce.AgeRange, ['19-24'], {
    guid: 'f-age',
    disabled: true,
  });
  const filterWidget: WidgetProps = {
    id: 'fw',
    widgetType: 'filter',
    attribute: DM.Commerce.Gender,
    dimensions: [{ attribute: DM.Commerce.Gender }, { attribute: DM.Commerce.AgeRange }],
  };
  const editing = (
    overrides: {
      isEditing?: boolean;
      lockFilter?: boolean;
      lockFilterWidget?: boolean;
    } = {},
  ): ComposableDashboardProps['config'] => ({
    filtersPanel:
      overrides.lockFilter === undefined
        ? undefined
        : { actions: { lockFilter: { enabled: overrides.lockFilter } } },
    widgetsPanel: {
      editMode: {
        enabled: true,
        isEditing: overrides.isEditing ?? true,
        applyChangesAsBatch: { enabled: false },
        ...(overrides.lockFilterWidget === undefined
          ? {}
          : { lockFilterWidget: { enabled: overrides.lockFilterWidget } }),
      },
    },
  });
  const compose = (config: ComposableDashboardProps['config'], onFiltersChange = vi.fn()) =>
    renderComposedDashboard(
      {
        widgets: [filterWidget],
        filters: [gender, age],
        config,
        layoutOptions: { widgetsPanel: layoutWith(['fw']) },
      },
      { onFiltersChange },
    );
  const lockItemOf = (widget: WidgetProps) =>
    (widget.config?.header?.menu?.items ?? []).find(({ id }) => id === LOCK_ITEM_ID) as
      | { caption: string; onClick?: () => void }
      | undefined;

  it('offers Lock filter while editing, and locks every filter of the widget in one update', async () => {
    const onFiltersChange = vi.fn();
    const { result } = compose(editing(), onFiltersChange);
    const item = lockItemOf(result.current.dashboard.widgets[0]);

    expect(item?.caption).toMatch(/lock/i);
    act(() => item?.onClick?.());

    await waitFor(() => expect(onFiltersChange).toHaveBeenCalledOnce());
    const written = getFiltersArray(onFiltersChange.mock.calls[0][0]);
    expect(written.map((filter) => filter.config.locked)).toEqual([true, true]);
    // Clauses and on/off state stay.
    expect(written.map((filter) => filter.jaql())).toEqual([gender.jaql(), age.jaql()]);
    expect(written[1].config.disabled).toBe(true);
    // The widget now reads its filters locked, and the item turns into Unlock filter.
    await waitFor(() =>
      expect(lockItemOf(result.current.dashboard.widgets[0])?.caption).toMatch(/unlock/i),
    );
  });

  it.each([
    ['not being edited', editing({ isEditing: false })],
    ['the panel may not lock filters', editing({ lockFilter: false })],
    ['the host does not let filter widgets be locked', editing({ lockFilterWidget: false })],
    ['edit mode is off', undefined],
  ])('adds no item when %s', (_name, config) => {
    const { result } = compose(config);

    expect(lockItemOf(result.current.dashboard.widgets[0])).toBeUndefined();
  });
});

describe('useComposedDashboard — host items hidden on a locked filter widget', () => {
  const HOST_EDIT = 'host-edit';
  const gender = filterFactory.members(DM.Commerce.Gender, ['Female'], { guid: 'f-gender' });
  const filterWidget: WidgetProps = {
    id: 'fw',
    widgetType: 'filter',
    attribute: DM.Commerce.Gender,
    dimensions: [{ attribute: DM.Commerce.Gender }],
    config: { header: { items: [{ id: HOST_EDIT, component: () => null }] } },
  };
  const hostItemIds = (widget: WidgetProps) =>
    (widget.config?.header?.items ?? []).map(({ id }) => id);
  const config = (updateOnEveryChange = true): ComposableDashboardProps['config'] => ({
    filtersPanel: { updateOnEveryChange },
    widgetsPanel: {
      editMode: {
        enabled: true,
        isEditing: true,
        applyChangesAsBatch: { enabled: false },
        lockFilterWidget: { hiddenHeaderItemIds: [HOST_EDIT] },
      },
    },
  });
  const compose = (filters: Filter[], updateOnEveryChange?: boolean) =>
    renderComposedDashboard(
      {
        widgets: [filterWidget],
        filters,
        config: config(updateOnEveryChange),
        layoutOptions: { widgetsPanel: layoutWith(['fw']) },
      },
      { deferFilterChanges: true },
    );
  const lockItemOf = (widget: WidgetProps) =>
    (widget.config?.header?.menu?.items ?? []).find(
      ({ id }) => id === 'widget-header-menu-lock-filter-widget',
    ) as { onClick?: () => void } | undefined;

  it('hides the named host item on a locked widget, and only there', () => {
    const locked = filterFactory.members(DM.Commerce.Gender, ['Female'], {
      guid: 'f-gender',
      locked: true,
    });

    expect(hostItemIds(compose([locked]).result.current.dashboard.widgets[0])).toEqual([]);
    expect(hostItemIds(compose([gender]).result.current.dashboard.widgets[0])).toEqual([HOST_EDIT]);
  });

  it('hides it as soon as the widget is drawn locked, while the lock still waits to be applied', async () => {
    const { result } = compose([gender], false);

    act(() => lockItemOf(result.current.dashboard.widgets[0])?.onClick?.());

    await waitFor(() => expect(result.current.deferredFilters.hasPendingChanges).toBe(true));
    expect(hostItemIds(result.current.dashboard.widgets[0])).toEqual([]);
  });

  it('reads the filter the widget shows at its new level, not the one its props were built at', () => {
    const lockedMonths = filterFactory.members(DM.Commerce.Date.Months, ['2012-01-01T00:00:00'], {
      guid: 'f-date',
      locked: true,
    });
    const { result } = renderComposedDashboard(
      {
        widgets: [
          {
            ...filterWidget,
            attribute: DM.Commerce.Date.Years,
            dimensions: [{ attribute: DM.Commerce.Date.Years }],
          },
        ],
        filters: [lockedMonths],
        widgetsOptions: { fw: { filterWidgetOptions: { filterId: 'f-date' } } },
        config: config(),
        layoutOptions: { widgetsPanel: layoutWith(['fw']) },
      },
      { deferFilterChanges: true },
    );

    expect(hostItemIds(result.current.dashboard.widgets[0])).toEqual([]);
  });
});
