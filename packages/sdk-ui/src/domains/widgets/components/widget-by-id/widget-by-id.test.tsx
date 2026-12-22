import { filterFactory } from '@sisense/sdk-data';
import { render, screen, waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';

import * as dashboardJSON from '@/__mocks__/data/mock-dashboard.json';
import * as jaqlDrilldown from '@/__mocks__/data/mock-jaql-drilldown.json';
import { mockToken, mockUrl, server } from '@/__mocks__/msw.js';
import { defined } from '@/__test-helpers__/defined';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { DashboardDto } from '@/infra/api/types/dashboard-dto.js';
import { SisenseContextProvider } from '@/infra/contexts/sisense-context/sisense-context-provider.js';

import type { WidgetProps } from '../widget/types';
import { jaqlMock } from './__mocks__/jaql-mock.js';
import { WidgetById } from './widget-by-id.js';

const { useScrollerLocationSaveMock } = vi.hoisted(() => {
  const saveScrollerLocation = vi.fn();
  const useScrollerLocationSaveMock = vi.fn().mockReturnValue(saveScrollerLocation);
  return { useScrollerLocationSaveMock };
});

vi.mock('./use-scroller-location-save', () => ({
  useScrollerLocationSave: useScrollerLocationSaveMock,
}));

// Create a spy to capture Widget props
const widgetSpy = vi.fn();

// Mock the Widget component to spy on props while allowing actual rendering
vi.mock('@/domains/widgets/components/widget', async () => {
  const actual = await vi.importActual<typeof import('@/domains/widgets/components/widget')>(
    '@/domains/widgets/components/widget',
  );
  return {
    Widget: vi.fn((props: WidgetProps) => {
      widgetSpy(props);
      return actual.Widget(props);
    }),
  };
});

const dashboard = dashboardJSON as DashboardDto;
const dashboardId = dashboard.oid;
const firstWidget = defined(dashboard.widgets, 'dashboard widgets')[0];
const widgetId = firstWidget.oid;

// Helper function to normalize props for stable snapshots
const normalizePropsForSnapshot = (props: unknown) => {
  const normalized = JSON.parse(JSON.stringify(props));

  // Recursively replace all GUID values with stable placeholders
  const replaceGuids = (obj: unknown): unknown => {
    if (obj && typeof obj === 'object') {
      if (Array.isArray(obj)) {
        return obj.map(replaceGuids);
      }

      const result: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(obj)) {
        if (key === 'guid' && typeof value === 'string') {
          result[key] = 'STABLE-GUID-PLACEHOLDER';
        } else {
          result[key] = replaceGuids(value);
        }
      }
      return result;
    }
    return obj;
  };

  return replaceGuids(normalized);
};

/** Renders `WidgetById` with the skeleton as the reload loader. */
const renderWithRefreshSkeleton = (dashboardOid: string) => (
  <SisenseContextProvider
    url={mockUrl}
    token={mockToken}
    appConfig={{
      trackingConfig: { enabled: false },
      loadingIndicatorConfig: { refresh: { type: 'skeleton' } },
    }}
  >
    <WidgetById widgetOid={widgetId} dashboardOid={dashboardOid} />
  </SisenseContextProvider>
);

describe('WidgetById', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    widgetSpy.mockClear();

    server.use(
      http.get('*/api/v1/dashboards/:dashboardId', ({ request }) => {
        const url = new URL(request.url);
        const hasFiltersParam = url.searchParams.get('fields')?.includes('filters');

        const dashboardResponse = hasFiltersParam
          ? dashboard
          : { ...dashboard, filters: undefined };

        return HttpResponse.json(dashboardResponse);
      }),
      http.get('*/api/v1/dashboards/:dashboardId/widgets', () =>
        HttpResponse.json(dashboard.widgets),
      ),
      http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlDrilldown)),
    );
  });

  it('should render widget by id', async () => {
    const { container } = render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <WidgetById widgetOid={widgetId} dashboardOid={dashboardId} />
      </SisenseContextProvider>,
    );

    await waitFor(() => {
      expect(widgetSpy).toHaveBeenCalled();
    });

    // Verify the widget was rendered
    expect(container.firstChild).toBeTruthy();

    // Capture and verify props snapshot
    const widgetProps = widgetSpy.mock.calls[0][0];
    expect(normalizePropsForSnapshot(widgetProps)).toMatchSnapshot('basic-widget-props');
  });

  it('should pass external filters to Widget component', async () => {
    const externalFilters = [
      filterFactory.members(DM.Commerce.AgeRange, ['18-24', '25-34']),
      filterFactory.greaterThan(DM.Commerce.Revenue, 1000),
    ];

    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <WidgetById widgetOid={widgetId} dashboardOid={dashboardId} filters={externalFilters} />
      </SisenseContextProvider>,
    );

    await waitFor(() => {
      expect(widgetSpy).toHaveBeenCalled();
    });

    const widgetProps = widgetSpy.mock.calls[0][0];
    expect(widgetProps.filters).toEqual(expect.arrayContaining(externalFilters));
    expect(normalizePropsForSnapshot(widgetProps)).toMatchSnapshot('widget-props-with-filters');
  });

  it('should pass external highlights to Widget component', async () => {
    const externalHighlights = [
      filterFactory.members(DM.Commerce.Gender, ['Male']),
      filterFactory.lessThan(DM.Commerce.Cost, 500),
    ];

    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <WidgetById
          widgetOid={widgetId}
          dashboardOid={dashboardId}
          highlights={externalHighlights}
        />
      </SisenseContextProvider>,
    );

    await waitFor(() => {
      expect(widgetSpy).toHaveBeenCalled();
    });

    const widgetProps = widgetSpy.mock.calls[0][0];
    expect(widgetProps.highlights).toEqual(expect.arrayContaining(externalHighlights));
    expect(normalizePropsForSnapshot(widgetProps)).toMatchSnapshot('widget-props-with-highlights');
  });

  it('should override widget title and description', async () => {
    const customTitle = 'Custom Widget Title';
    const customDescription = 'Custom widget description for testing';

    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <WidgetById
          widgetOid={widgetId}
          dashboardOid={dashboardId}
          title={customTitle}
          description={customDescription}
        />
      </SisenseContextProvider>,
    );

    await waitFor(() => {
      expect(widgetSpy).toHaveBeenCalled();
    });

    const widgetProps = widgetSpy.mock.calls[0][0];
    expect(widgetProps.title).toBe(customTitle);
    expect(widgetProps.description).toBe(customDescription);
    expect(normalizePropsForSnapshot(widgetProps)).toMatchSnapshot(
      'widget-props-with-title-description',
    );
  });

  it('should merge external style options with widget style options', async () => {
    const customStyleOptions = {
      width: 800,
      height: 600,
      header: {
        backgroundColor: '#f0f0f0',
        titleTextColor: '#333333',
      },
    };

    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <WidgetById
          widgetOid={widgetId}
          dashboardOid={dashboardId}
          styleOptions={customStyleOptions}
        />
      </SisenseContextProvider>,
    );

    await waitFor(() => {
      expect(widgetSpy).toHaveBeenCalled();
    });

    const widgetProps = widgetSpy.mock.calls[0][0];
    expect(widgetProps.styleOptions).toEqual(
      expect.objectContaining({
        width: 800,
        height: 600,
        header: expect.objectContaining({
          backgroundColor: '#f0f0f0',
          titleTextColor: '#333333',
        }),
      }),
    );
    expect(normalizePropsForSnapshot(widgetProps)).toMatchSnapshot(
      'widget-props-with-style-options',
    );
  });

  it('should pass drilldown options to Widget component', async () => {
    const drilldownOptions = {
      drilldownPaths: [DM.Commerce.AgeRange, DM.Commerce.Gender],
      drilldownSelections: [
        {
          nextDimension: DM.Commerce.Gender,
          points: [{ categoryValue: '18-24', categoryDisplayValue: '18-24' }],
        },
      ],
    };

    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <WidgetById
          widgetOid={widgetId}
          dashboardOid={dashboardId}
          drilldownOptions={drilldownOptions}
        />
      </SisenseContextProvider>,
    );

    await waitFor(() => {
      expect(widgetSpy).toHaveBeenCalled();
    });

    const widgetProps = widgetSpy.mock.calls[0][0];
    expect(widgetProps.drilldownOptions).toEqual(expect.objectContaining(drilldownOptions));
    expect(normalizePropsForSnapshot(widgetProps)).toMatchSnapshot(
      'widget-props-with-drilldown-options',
    );
  });

  it('should handle filters merge strategy correctly', async () => {
    const externalFilters = [filterFactory.members(DM.Commerce.AgeRange, ['18-24'])];

    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <WidgetById
          widgetOid={widgetId}
          dashboardOid={dashboardId}
          filters={externalFilters}
          filtersMergeStrategy="codeFirst"
        />
      </SisenseContextProvider>,
    );

    await waitFor(() => {
      expect(widgetSpy).toHaveBeenCalled();
    });

    const widgetProps = widgetSpy.mock.calls[0][0];
    // Verify that filters are present (exact merge logic depends on implementation)
    expect(widgetProps.filters).toBeDefined();
    expect(Array.isArray(widgetProps.filters)).toBe(true);
    expect(normalizePropsForSnapshot(widgetProps)).toMatchSnapshot(
      'widget-props-with-filters-merge-strategy',
    );
  });

  it('should include dashboard filters when includeDashboardFilters is true', async () => {
    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <WidgetById
          widgetOid={widgetId}
          dashboardOid={dashboardId}
          includeDashboardFilters={true}
        />
      </SisenseContextProvider>,
    );

    await waitFor(() => {
      expect(widgetSpy).toHaveBeenCalled();
    });

    const widgetProps = widgetSpy.mock.calls[0][0];
    expect(normalizePropsForSnapshot(widgetProps)).toMatchSnapshot(
      'widget-props-with-dashboard-filters-included',
    );
  });

  it('should exclude dashboard filters when includeDashboardFilters is false', async () => {
    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <WidgetById
          widgetOid={widgetId}
          dashboardOid={dashboardId}
          includeDashboardFilters={false}
        />
      </SisenseContextProvider>,
    );

    await waitFor(() => {
      expect(widgetSpy).toHaveBeenCalled();
    });

    const widgetProps = widgetSpy.mock.calls[0][0];
    expect(normalizePropsForSnapshot(widgetProps)).toMatchSnapshot(
      'widget-props-with-dashboard-filters-excluded',
    );
  });

  it('should pass through additional widget props', async () => {
    const onDataPointClick = vi.fn();
    const onBeforeRender = vi.fn((options) => options);

    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <WidgetById
          widgetOid={widgetId}
          dashboardOid={dashboardId}
          onDataPointClick={onDataPointClick}
          onBeforeRender={onBeforeRender}
        />
      </SisenseContextProvider>,
    );

    await waitFor(() => {
      expect(widgetSpy).toHaveBeenCalled();
    });

    const widgetProps = widgetSpy.mock.calls[0][0];
    expect(widgetProps.onDataPointClick).toBe(onDataPointClick);
    expect(widgetProps.onBeforeRender).toBe(onBeforeRender);
    expect(normalizePropsForSnapshot(widgetProps)).toMatchSnapshot(
      'widget-props-with-additional-props',
    );
  });

  it('should preserve widget id from dashboard configuration', async () => {
    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <WidgetById widgetOid={widgetId} dashboardOid={dashboardId} />
      </SisenseContextProvider>,
    );

    await waitFor(() => {
      expect(widgetSpy).toHaveBeenCalled();
    });

    const widgetProps = widgetSpy.mock.calls[0][0];
    expect(widgetProps.id).toBe(widgetId);
    expect(normalizePropsForSnapshot(widgetProps)).toMatchSnapshot(
      'widget-props-with-preserved-id',
    );
  });

  it('should handle complex prop combinations correctly', async () => {
    const externalFilters = [filterFactory.members(DM.Commerce.AgeRange, ['25-34'])];
    const externalHighlights = [filterFactory.members(DM.Commerce.Gender, ['Female'])];
    const customTitle = 'Complex Test Widget';
    const customStyleOptions = {
      width: 1000,
      header: { backgroundColor: '#e0e0e0' },
    };
    const drilldownOptions = {
      drilldownPaths: [DM.Commerce.Category],
    };

    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <WidgetById
          widgetOid={widgetId}
          dashboardOid={dashboardId}
          filters={externalFilters}
          highlights={externalHighlights}
          title={customTitle}
          styleOptions={customStyleOptions}
          drilldownOptions={drilldownOptions}
          filtersMergeStrategy="widgetFirst"
          includeDashboardFilters={true}
        />
      </SisenseContextProvider>,
    );

    await waitFor(() => {
      expect(widgetSpy).toHaveBeenCalled();
    });

    const widgetProps = widgetSpy.mock.calls[0][0];

    // Verify all props are correctly passed and merged
    expect(widgetProps.id).toBe(widgetId);
    expect(widgetProps.title).toBe(customTitle);
    expect(widgetProps.filters).toEqual(expect.arrayContaining(externalFilters));
    expect(widgetProps.highlights).toEqual(expect.arrayContaining(externalHighlights));
    expect(widgetProps.styleOptions).toEqual(expect.objectContaining(customStyleOptions));
    expect(widgetProps.drilldownOptions).toEqual(expect.objectContaining(drilldownOptions));
    expect(normalizePropsForSnapshot(widgetProps)).toMatchSnapshot(
      'widget-props-complex-combination',
    );
  });

  it('should throw error when widget with given OID is not found in dashboard', async () => {
    const nonExistentWidgetId = 'non-existent-widget-id';

    // Mock console.error to capture the error
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <WidgetById widgetOid={nonExistentWidgetId} dashboardOid={dashboardId} />
      </SisenseContextProvider>,
    );

    // Wait for the error to be thrown and caught by error boundary
    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalled();
    });

    consoleSpy.mockRestore();
  });

  it('should omit undefined values from external props', async () => {
    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <WidgetById
          widgetOid={widgetId}
          dashboardOid={dashboardId}
          title={undefined}
          description={undefined}
          filters={undefined}
          highlights={undefined}
        />
      </SisenseContextProvider>,
    );

    await waitFor(() => {
      expect(widgetSpy).toHaveBeenCalled();
    });

    const widgetProps = widgetSpy.mock.calls[0][0];

    // Verify that undefined values don't override existing widget properties
    expect(widgetProps.title).toBe(firstWidget.title); // Should use original title
    expect(widgetProps.id).toBe(widgetId);
    expect(normalizePropsForSnapshot(widgetProps)).toMatchSnapshot(
      'widget-props-with-undefined-values-omitted',
    );
  });

  describe('navigator scroll persistence wiring', () => {
    it('calls useScrollerLocationSave with the dashboard and widget OIDs', async () => {
      render(
        <SisenseContextProvider
          url={mockUrl}
          token={mockToken}
          appConfig={{ trackingConfig: { enabled: false } }}
        >
          <WidgetById widgetOid={widgetId} dashboardOid={dashboardId} />
        </SisenseContextProvider>,
      );

      await waitFor(() => {
        expect(widgetSpy).toHaveBeenCalled();
      });

      expect(useScrollerLocationSaveMock).toHaveBeenCalledWith(
        dashboardId,
        widgetId,
        expect.anything(),
      );
    });
  });

  it('shows the reload loader over the widget while another dashboard loads', async () => {
    const renderWidget = (dashboardOid: string) => (
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <WidgetById widgetOid={widgetId} dashboardOid={dashboardOid} />
      </SisenseContextProvider>
    );
    const { rerender } = render(renderWidget(dashboardId));
    await waitFor(() => expect(widgetSpy).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByTestId('csdk-loading-overlay')).toBeNull());
    const widgetTitle = screen.getByText(dashboard.widgets?.[0]?.title ?? '');

    // The next dashboard never arrives, so the widget stays reloading.
    server.use(http.get('*/api/v1/dashboards/:dashboardId', () => delay('infinite')));
    rerender(renderWidget('other-dashboard'));

    // The default reload loader is the dots, which carry no skeleton variant.
    expect(await screen.findByTestId('csdk-loading-overlay')).not.toHaveAttribute('data-variant');
    // The widget it already showed stays mounted under the loader.
    expect(widgetTitle).toBeInTheDocument();
  });

  it('shapes the reload skeleton after the loaded widget type', async () => {
    const { rerender } = render(renderWithRefreshSkeleton(dashboardId));
    await waitFor(() => expect(widgetSpy).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByTestId('csdk-loading-overlay')).toBeNull());

    server.use(http.get('*/api/v1/dashboards/:dashboardId', () => delay('infinite')));
    rerender(renderWithRefreshSkeleton('other-dashboard'));

    // The fixture's widget is an indicator, which sketches the KPI shape.
    expect(await screen.findByTestId('csdk-loading-overlay')).toHaveAttribute(
      'data-variant',
      'kpi',
    );
  });

  it('sketches the generic shape on a reload of a widget type without a definition', async () => {
    const pluginWidget = { ...dashboard.widgets?.[0], type: 'some-plugin-widget' };
    server.use(
      http.get(`*/api/v1/dashboards/${dashboardId}`, () =>
        HttpResponse.json({ ...dashboard, widgets: [pluginWidget] }),
      ),
      http.get(`*/api/v1/dashboards/${dashboardId}/widgets`, () =>
        HttpResponse.json([pluginWidget]),
      ),
    );
    const { rerender } = render(renderWithRefreshSkeleton(dashboardId));
    await waitFor(() => expect(widgetSpy).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByTestId('csdk-loading-overlay')).toBeNull());

    server.use(http.get('*/api/v1/dashboards/:dashboardId', () => delay('infinite')));
    rerender(renderWithRefreshSkeleton('other-dashboard'));

    expect(await screen.findByTestId('csdk-loading-overlay')).toHaveAttribute(
      'data-variant',
      'generic',
    );
    // A reload: the widget was rendered, with a key that has no definition.
    expect(widgetSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ customWidgetType: 'some-plugin-widget' }),
    );
  });

  it('reads a boxplot widget without a selected whisker as the IQR box type', async () => {
    const sourceWidget = dashboard.widgets?.[0];
    const boxplotWidget = {
      ...sourceWidget,
      type: 'chart/boxplot',
      subtype: 'boxplot/full',
      metadata: {
        ...sourceWidget?.metadata,
        panels: [
          { name: 'category', items: [{ jaql: jaqlMock.category }] },
          { name: 'value', items: [{ jaql: jaqlMock.cost }] },
        ],
      },
      // A boxplot style with no whisker option selected, as a saved widget may carry.
      style: { outliers: { enabled: false } },
    };
    server.use(
      http.get(`*/api/v1/dashboards/${dashboardId}`, () =>
        HttpResponse.json({ ...dashboard, widgets: [boxplotWidget] }),
      ),
      http.get(`*/api/v1/dashboards/${dashboardId}/widgets`, () =>
        HttpResponse.json([boxplotWidget]),
      ),
    );

    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <WidgetById widgetOid={widgetId} dashboardOid={dashboardId} />
      </SisenseContextProvider>,
    );

    await waitFor(() => expect(widgetSpy).toHaveBeenCalled());
    expect(widgetSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        dataOptions: expect.objectContaining({ boxType: 'iqr' }),
      }),
    );
    // No assertion on the rendered body here: this fixture's query response is not boxplot-shaped,
    // so the body never draws and an "it did not fail" check would pass whatever `boxType` says.
    // That the body reads the box type is covered by the definition render tests and by the
    // inspector's data options tests, which translate the boxplot's data options.
  });

  it('sketches its manifest shape on a reload of a built-in type without a definition', async () => {
    const narrativeWidget = { ...dashboard.widgets?.[0], type: 'dashboardnarrative' };
    server.use(
      http.get(`*/api/v1/dashboards/${dashboardId}`, () =>
        HttpResponse.json({ ...dashboard, widgets: [narrativeWidget] }),
      ),
      http.get(`*/api/v1/dashboards/${dashboardId}/widgets`, () =>
        HttpResponse.json([narrativeWidget]),
      ),
    );
    const { rerender } = render(renderWithRefreshSkeleton(dashboardId));
    await waitFor(() => expect(widgetSpy).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByTestId('csdk-loading-overlay')).toBeNull());

    server.use(http.get('*/api/v1/dashboards/:dashboardId', () => delay('infinite')));
    rerender(renderWithRefreshSkeleton('other-dashboard'));

    expect(await screen.findByTestId('csdk-loading-overlay')).toHaveAttribute(
      'data-variant',
      'narrative',
    );
    expect(widgetSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ widgetType: 'narrative' }),
    );
  });
});
