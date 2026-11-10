import React, { act, useMemo } from 'react';

import type { Attribute, Filter, Measure } from '@sisense/sdk-data';
import { filterFactory, measureFactory } from '@sisense/sdk-data';
import { render, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { mockToken, mockUrl, server } from '@/__mocks__/msw';
import { chartMocksManager } from '@/__test-helpers__/mock-chart-component';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { DashboardModule } from '@/domains/dashboarding/dashboard-module';
import { FilterTile } from '@/domains/filters/index.js';
import type { CustomWidgetChangeEvent } from '@/domains/widgets/change-events';
import type { ChartWidgetProps } from '@/domains/widgets/components/chart-widget/types';
import { isTextWidgetProps } from '@/domains/widgets/components/text-widget/text-widget.js';
import {
  isCustomWidgetProps,
  isFilterWidgetProps,
  isNarrativeWidgetProps,
} from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { Widget } from '@/domains/widgets/components/widget/widget';
import { WidgetHeaderMenuTargets } from '@/domains/widgets/shared/widget-header/widget-header-menu-targets';
import { WidgetDefinitionRegistryProvider } from '@/domains/widgets/widget-definitions';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import type { ErasedWidgetDefinition } from '@/domains/widgets/widget-definitions/types';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider';
import { ModalProvider } from '@/infra/contexts/modal-provider/modal-provider.js';
import { SisenseContextProvider } from '@/infra/contexts/sisense-context/sisense-context-provider.js';
import { ThemeProvider } from '@/infra/contexts/theme-provider';
import { getDefaultThemeSettings } from '@/infra/contexts/theme-provider/default-theme-settings';
import { ModuleProvider } from '@/infra/modules';
import { customWidgetOf } from '@/infra/plugins/__test-helpers__/widget-abilities-registry';
import { toWidgetDefinition } from '@/infra/plugins/widget-plugins/to-widget-definition';
import type { SisenseContextProviderProps } from '@/props';
import { getFiltersArray } from '@/shared/utils/filter-relations';
import type { CartesianChartDataOptions, DataPoint } from '@/types.js';

import { totalCostByAgeRangeJaqlResult } from './__mocks__/jaql-responce-mock.js';
import type { WidgetsPanelLayout } from './dashboard-model';
import type { DashboardProps } from './types.js';
import type {
  ComposableDashboardProps,
  ComposedDashboardResult,
} from './use-composed-dashboard.js';
import { useComposedDashboard } from './use-composed-dashboard.js';

/**
 * Helper function to get property from widget props
 */
const getProperty = (widget: WidgetProps, key: keyof WidgetProps | keyof ChartWidgetProps) => {
  return isTextWidgetProps(widget)
    ? key === 'dataOptions'
      ? {}
      : []
    : // Dynamic property access across a widget-props union in a test helper; `any` mirrors the
      // previous (implicit-any) behavior so call sites can spread/index the result freely.
      (widget as any)[key];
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
  function Providers({ children }: { children: React.ReactNode }) {
    return (
      <ModuleProvider modules={[DashboardModule]}>
        <WidgetDefinitionRegistryProvider
          internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}
          definitions={definitions}
        >
          <MenuProvider>
            <ModalProvider>{children}</ModalProvider>
          </MenuProvider>
        </WidgetDefinitionRegistryProvider>
      </ModuleProvider>
    );
  };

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
    const { result } = renderHook(
      () => useComposedDashboard({ widgets: [widgetPropsMock], filters }),
      {
        wrapper: CombinedProvider,
      },
    );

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
    const { result } = renderHook(
      () => useComposedDashboard({ widgets: [narrativeWidget, widgetPropsMock], filters }),
      { wrapper: CombinedProvider },
    );

    const connectedNarrative = result.current.dashboard.widgets[0];
    if (!isNarrativeWidgetProps(connectedNarrative)) throw new Error('expected a narrative widget');
    const siblings = connectedNarrative.widgets ?? [];
    expect(siblings.map((widget) => widget.id)).toEqual(['widget-1']);
    expect(getProperty(siblings[0], 'highlights')).toEqual(filters);
  });

  describe('returned dashboard config (tabbers wiring)', () => {
    it('omits `config` from the returned dashboard when none was provided', () => {
      const props: ComposableDashboardProps = { widgets: [widgetPropsMock] };
      const { result } = renderHook(() => useComposedDashboard(props), {
        wrapper: CombinedProvider,
      });

      // A dashboard that never had a config must not materialize an empty one.
      expect(result.current.dashboard.config).toBeUndefined();
    });

    it('surfaces the config (with its tabbers slice) on the returned dashboard from state', () => {
      const tabbers = { 'some-tabber': { tabs: [{ displayWidgetIds: ['widget-1'] }] } };
      const props: ComposableDashboardProps = { widgets: [widgetPropsMock], config: { tabbers } };
      const { result } = renderHook(() => useComposedDashboard(props), {
        wrapper: CombinedProvider,
      });

      // `config` comes from the internal (mutable-on-duplication) state, so a tabber's
      // show/hide mapping survives into the returned model.
      expect(result.current.dashboard.config?.tabbers).toEqual(tabbers);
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
      renderHook(() => useComposedDashboard({ widgets: [widgetPropsMock], config }), {
        wrapper: CombinedProvider,
      }).result.current.dashboard.widgets[0];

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
        const { result } = renderHook(
          () =>
            useComposedDashboard(
              { widgets: [customWidget], config: editModeConfig(true) },
              { persistence },
            ),
          { wrapper: CombinedProvider },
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
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- tsc needs this cast; lint's type info disagrees
      chartMocksManager.renderedCharts[0].emitDataPointContextMenuOpen(dataPoint, {
        preventDefault: vi.fn(),
        stopPropagation: vi.fn(),
        clientX: 927,
        clientY: 433,
      } as unknown as PointerEvent);
    });

    const menu = await result.findByRole('menu');
    expect(menu).toBeInTheDocument();
    // drilldown menu should have 2 items
    expect(result.queryAllByRole('menuitem')).toHaveLength(2);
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
                onChange={(newFilter_) => {
                  const newFilter = newFilter_!;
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

      const initialRefs = capturedRefs!;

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

      const afterThemeChangeRefs = capturedRefs!;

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

      const { result } = renderHook(
        () => useComposedDashboard({ widgets: [widgetWithNavigator] }, { persistence }),
        { wrapper: CombinedProvider },
      );

      const widget = result.current.dashboard.widgets[0] as {
        styleOptions?: { navigator?: { onScrollerChange?: unknown } };
      };
      expect(widget.styleOptions?.navigator?.onScrollerChange).toBeTypeOf('function');
    });

    it('injects onScrollerChange even when persistence is not provided (optimistic apply only)', () => {
      const { result } = renderHook(
        () => useComposedDashboard({ widgets: [widgetWithNavigator] }),
        { wrapper: CombinedProvider },
      );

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

      const { result } = renderHook(
        () =>
          useComposedDashboard({ widgets: [widgetWithNavigator, secondWidget] }, { persistence }),
        { wrapper: CombinedProvider },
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

      const { result } = renderHook(
        () => useComposedDashboard({ widgets: [widget] }, { persistence }),
        { wrapper: CombinedProvider },
      );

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

      const { result } = renderHook(
        () => useComposedDashboard({ widgets: [widget] }, { persistence }),
        { wrapper: CombinedProvider },
      );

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

      const { result } = renderHook(
        () => useComposedDashboard({ widgets: [widget] }, { persistence, onWidgetChangeEvent }),
        { wrapper: CombinedProvider },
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

      const { result } = renderHook(
        () =>
          useComposedDashboard(
            { widgets: [{ ...widgetPropsMock, onChange }] },
            { onWidgetChangeEvent },
          ),
        { wrapper: CombinedProvider },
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

    const lockedFilter = () =>
      filterFactory.members(DM.Commerce.Gender, ['Female'], { guid: 'gender', locked: true });

    const render = (
      config: ComposableDashboardProps['config'],
      filters: Filter[] = [lockedFilter()],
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
        reasons: ['locked'],
      });
      // Nothing changes before the answer.
      expect(result.current.dashboard.widgets).toHaveLength(1);

      act(() => result.current.convertFilterToWidget.dialogProps.onConfirm());

      await waitFor(() => expect(result.current.dashboard.widgets).toHaveLength(2));
      const filters = getFiltersArray(result.current.dashboard.filters);
      expect(filters).toHaveLength(1);
      expect(filters[0].config).toMatchObject({ guid: 'gender', locked: false });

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
      expect(getFiltersArray(result.current.dashboard.filters)[0].config.locked).toBe(true);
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

      const { result, rerender } = renderHook(
        (p: ComposableDashboardProps) => useComposedDashboard(p),
        {
          wrapper: CombinedProvider,
          initialProps: props(layoutWith(['fw1', 'chart1'])),
        },
      );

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

      const { result, rerender } = renderHook(
        (p: ComposableDashboardProps) => useComposedDashboard(p),
        {
          wrapper: CombinedProvider,
          initialProps: props([quartersFilter]),
        },
      );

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

      const { result, rerender } = renderHook(
        (p: ComposableDashboardProps) => useComposedDashboard(p),
        {
          wrapper: CombinedProvider,
          initialProps: props(layoutWith(['fw1'])),
        },
      );

      // A layout re-emit that still contains the widget must not drop the filter.
      rerender(props(layoutWith(['fw1'])));

      await waitFor(() => {
        expect(result.current.dashboard.widgets.length).toBe(1);
      });
      expect(getFilters(result).some((f) => f.config.guid === linkedFilter.config.guid)).toBe(true);
    });
  });
});
