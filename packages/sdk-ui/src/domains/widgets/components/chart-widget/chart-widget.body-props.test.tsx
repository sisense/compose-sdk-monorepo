/** @vitest-environment jsdom */
// Characterization of the props `ChartWidget` passes to its body. Written against the host
// before the body-prop mapping was extracted, so it pins today's behaviour, and kept agnostic of
// where the host takes the body from: one spy stands in both for the shared chart body the chart
// types' definitions build and for the body the registry hands the host, so the same assertions
// hold before and after the host started rendering its definition's body.
import type { ReactElement, ReactNode } from 'react';

import { act, render } from '@testing-library/react';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { BUILT_IN_CHART_TYPES } from '@/domains/widgets/built-in-widgets/__test-helpers__/chart-types';
import {
  eraseWidgetDefinition,
  type InternalWidgetDefinitions,
  type VisualizationLikeProps,
  WidgetDefinitionRegistryProvider,
} from '@/domains/widgets/widget-definitions';
import { UNKNOWN_WIDGET_ABILITIES } from '@/domains/widgets/widget-identity';
import type { ClientApplication } from '@/infra/app/types';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider';
import { useSisenseContextMock } from '@/infra/contexts/sisense-context/__mocks__/sisense-context';
import type { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';
import type { HighchartsOptions } from '@/props';

import { ChartWidget } from './chart-widget';
import type { ChartWidgetProps } from './types';

const { chartMock } = vi.hoisted(() => ({
  chartMock: vi.fn((_props: VisualizationLikeProps & Record<string, unknown>) => null),
}));

vi.mock('@/infra/contexts/sisense-context/sisense-context');
vi.mock('@/domains/visualizations/components/chart/chart-body', () => ({
  asChartBody: () => chartMock,
}));
// The download hooks translate the data options eagerly, which throws when the chart type is
// missing; the hooks-order test needs the host to reach its own early return.
vi.mock('./use-chart-widget-csv-download.js', () => ({
  useChartWidgetCsvDownload: ({ baseHeaderConfig }: { baseHeaderConfig: unknown }) => ({
    headerConfig: baseHeaderConfig,
  }),
}));
vi.mock('./use-chart-widget-excel-download.js', () => ({
  useChartWidgetExcelDownload: ({ baseHeaderConfig }: { baseHeaderConfig: unknown }) => ({
    headerConfig: baseHeaderConfig,
  }),
}));

// One definition per chart type, each holding the same spy as its body.
const internalDefinitions: InternalWidgetDefinitions = new Map(
  BUILT_IN_CHART_TYPES.map((chartType) => [
    chartType,
    eraseWidgetDefinition({
      key: chartType,
      displayName: chartType,
      abilities: UNKNOWN_WIDGET_ABILITIES,
      visualization: { Component: chartMock },
    }),
  ]),
);

const Wrapper = ({ children }: { children: ReactNode }) => (
  <WidgetDefinitionRegistryProvider internalDefinitions={internalDefinitions}>
    <MenuProvider>{children}</MenuProvider>
  </WidgetDefinitionRegistryProvider>
);

type CapturedBodyProps = Record<string, unknown> & {
  onDataPointClick: (...args: unknown[]) => void;
  onDataPointsSelected: (...args: unknown[]) => void;
  onDataPointContextMenu: (...args: unknown[]) => void;
  onBeforeRender: (options: HighchartsOptions) => HighchartsOptions;
  onHeightChange?: (height: number) => void;
};

const lastBodyProps = (): CapturedBodyProps => {
  const calls = chartMock.mock.calls;
  return calls[calls.length - 1]?.[0] as unknown as CapturedBodyProps;
};

const contextMock = ({ accessibility }: { accessibility: boolean }): SisenseContextPayload => ({
  app: {
    defaultDataSource: DM.DataSource,
    settings: {
      trackingConfig: { enabled: false },
      accessibilityConfig: { enabled: accessibility },
    },
  } as unknown as ClientApplication,
  tracking: { packageName: 'test', enabled: false },
  isInitialized: true,
  errorBoundary: { showErrorBox: true },
});

const columnDataOptions = {
  category: [DM.Commerce.Gender],
  value: [DM.Commerce.Revenue],
  breakBy: [],
};

const highchartsOptions = (): HighchartsOptions => ({
  series: [{ type: 'column', data: [{ y: 1, custom: { xValue: ['Male'] } }] }],
  accessibility: { description: 'from chart' },
});

const renderWidget = (props: ChartWidgetProps) =>
  render(<ChartWidget {...props} />, { wrapper: Wrapper });

const rerenderWidget = (rerender: (ui: ReactElement) => void, props: ChartWidgetProps): void =>
  rerender(<ChartWidget {...props} />);

describe('ChartWidget body props (characterization)', () => {
  beforeEach(() => {
    chartMock.mockClear();
    useSisenseContextMock.mockReturnValue(contextMock({ accessibility: true }));
  });

  it('passes the widget props with the host state on top', () => {
    const widgetProps: ChartWidgetProps = {
      chartType: 'column',
      dataOptions: columnDataOptions,
      title: 'Revenue',
      description: 'Revenue by gender',
      id: 'widget-1',
      filters: [],
      styleOptions: {
        width: 400,
        height: 300,
        header: { hidden: false },
        legend: { enabled: true },
      },
    };

    renderWidget(widgetProps);
    const bodyProps = lastBodyProps();

    expect(Object.keys(bodyProps).sort()).toEqual(
      [
        ...Object.keys(widgetProps),
        'dataSet',
        'refreshCounter',
        'onHeightChange',
        'onDataPointClick',
        'onDataPointContextMenu',
        'onDataPointsSelected',
        'onBeforeRender',
      ].sort(),
    );
    expect(bodyProps).toMatchObject({
      chartType: 'column',
      dataOptions: columnDataOptions,
      title: 'Revenue',
      description: 'Revenue by gender',
      id: 'widget-1',
      filters: [],
      // The app's default data source, since the widget sets none.
      dataSet: DM.DataSource,
      // Width and height are the container's, not the body's.
      styleOptions: { header: { hidden: false }, legend: { enabled: true } },
      refreshCounter: 0,
      onHeightChange: undefined,
    });
    expect(bodyProps.styleOptions).not.toHaveProperty('width');
    expect(bodyProps.styleOptions).not.toHaveProperty('height');
    expect(bodyProps).not.toHaveProperty('dataSource');
  });

  it('passes the widget data source as the data set when the widget has one', () => {
    renderWidget({ chartType: 'column', dataOptions: columnDataOptions, dataSource: 'Other' });

    expect(lastBodyProps()).toMatchObject({ dataSource: 'Other', dataSet: 'Other' });
  });

  it('composes the caller handlers with the host handlers', () => {
    const onDataPointClick = vi.fn();
    const onDataPointsSelected = vi.fn();
    const onDataPointContextMenu = vi.fn();
    const onBeforeRender = vi.fn((options: HighchartsOptions) => ({
      ...options,
      title: { text: 'from caller' },
    }));

    renderWidget({
      chartType: 'column',
      dataOptions: columnDataOptions,
      description: 'Widget description',
      onDataPointClick,
      onDataPointsSelected,
      onDataPointContextMenu,
      onBeforeRender,
    });
    const bodyProps = lastBodyProps();

    // None of the caller's handlers reaches the body unwrapped.
    expect(bodyProps.onDataPointClick).not.toBe(onDataPointClick);
    expect(bodyProps.onDataPointsSelected).not.toBe(onDataPointsSelected);
    expect(bodyProps.onDataPointContextMenu).not.toBe(onDataPointContextMenu);
    expect(bodyProps.onBeforeRender).not.toBe(onBeforeRender);

    const point = { categoryValue: 'Male' };
    const event = { clientX: 1, clientY: 2 } as MouseEvent;
    act(() => bodyProps.onDataPointClick(point, event));
    expect(onDataPointClick).toHaveBeenCalledWith(point, event);

    act(() => lastBodyProps().onDataPointsSelected([point], event));
    expect(onDataPointsSelected).toHaveBeenCalledWith([point], event);

    act(() => lastBodyProps().onDataPointContextMenu(point, event));
    expect(onDataPointContextMenu).toHaveBeenCalledWith(point, event);

    // Chained: the accessibility description first, then highlight selection, then the caller.
    const result = lastBodyProps().onBeforeRender(highchartsOptions());
    expect(onBeforeRender).toHaveBeenCalledTimes(1);
    expect(onBeforeRender.mock.calls[0][0]).toMatchObject({
      accessibility: { description: 'Widget description' },
    });
    expect(result).toMatchObject({
      title: { text: 'from caller' },
      accessibility: { description: 'Widget description' },
    });
  });

  it('keeps the description out of the chart options when accessibility is off', () => {
    useSisenseContextMock.mockReturnValue(contextMock({ accessibility: false }));
    renderWidget({
      chartType: 'column',
      dataOptions: columnDataOptions,
      description: 'Widget description',
    });

    expect(lastBodyProps().onBeforeRender(highchartsOptions())).toMatchObject({
      accessibility: { description: 'from chart' },
    });
  });

  // The drilldown handlers are re-created on each render today, so only these are pinned.
  it('keeps the memoised host values across a re-render with the same props', () => {
    const widgetProps: ChartWidgetProps = {
      chartType: 'column',
      dataOptions: columnDataOptions,
      onDataPointClick: vi.fn(),
    };
    const { rerender } = renderWidget(widgetProps);
    const first = lastBodyProps();

    rerenderWidget(rerender, widgetProps);
    const second = lastBodyProps();

    expect(second).not.toBe(first);
    expect(second.onDataPointClick).toBe(first.onDataPointClick);
    expect(second.onBeforeRender).toBe(first.onBeforeRender);
    expect(second.styleOptions).toBe(first.styleOptions);
  });

  describe('highlight selection', () => {
    const selectedFlags = (options: HighchartsOptions) =>
      (options as unknown as { series: { data: { selected?: boolean }[] }[] }).series[0].data.map(
        (d) => d.selected,
      );

    it('marks the points outside a clicked point when no highlights are set', () => {
      renderWidget({ chartType: 'column', dataOptions: columnDataOptions });

      act(() => lastBodyProps().onDataPointClick({ categoryValue: 'Female' }, {}));

      expect(selectedFlags(lastBodyProps().onBeforeRender(highchartsOptions()))).toEqual([true]);
    });

    it('is off when the widget has highlights, and passes the highlights through', () => {
      const highlights = [
        // A highlight on the category turns highlight selection off.
        { attribute: DM.Commerce.Gender, members: ['Male'] },
      ] as unknown as ChartWidgetProps['highlights'];
      renderWidget({ chartType: 'column', dataOptions: columnDataOptions, highlights });

      expect(lastBodyProps().highlights).toBe(highlights);
      act(() => lastBodyProps().onDataPointClick({ categoryValue: 'Female' }, {}));

      expect(selectedFlags(lastBodyProps().onBeforeRender(highchartsOptions()))).toEqual([
        undefined,
      ]);
    });

    it('is off when highlightSelectionDisabled is set', () => {
      renderWidget({
        chartType: 'column',
        dataOptions: columnDataOptions,
        highlightSelectionDisabled: true,
      });

      expect(lastBodyProps().highlightSelectionDisabled).toBe(true);
      act(() => lastBodyProps().onDataPointClick({ categoryValue: 'Female' }, {}));

      expect(selectedFlags(lastBodyProps().onBeforeRender(highchartsOptions()))).toEqual([
        undefined,
      ]);
    });
  });

  it('passes the drilled-down data options and filters', () => {
    renderWidget({
      chartType: 'column',
      dataSource: DM.DataSource,
      dataOptions: columnDataOptions,
      drilldownOptions: {
        drilldownPaths: [],
        drilldownSelections: [
          { points: [{ categoryValue: 'Male' }], nextDimension: DM.Commerce.AgeRange },
        ],
      },
    });
    const bodyProps = lastBodyProps() as unknown as {
      dataOptions: { category: { name: string }[] };
      filters: { attribute: { name: string } }[];
    };

    expect(bodyProps.dataOptions.category.map(({ name }) => name)).toEqual(['Age Range']);
    expect(bodyProps.filters.map(({ attribute }) => attribute.name)).toEqual(['Gender']);
  });

  it('gives an auto-height table an onHeightChange handler', () => {
    renderWidget({
      chartType: 'table',
      dataOptions: { columns: [DM.Commerce.AgeRange] },
      styleOptions: { isAutoHeight: true },
    });

    expect(lastBodyProps().onHeightChange).toEqual(expect.any(Function));
  });

  it('gives no onHeightChange handler to a chart type without auto height', () => {
    renderWidget({
      chartType: 'column',
      dataOptions: columnDataOptions,
      styleOptions: { isAutoHeight: true },
    });

    expect(lastBodyProps().onHeightChange).toBeUndefined();
  });

  it('renders no body without data options', () => {
    renderWidget({ chartType: 'column' } as ChartWidgetProps);

    expect(chartMock).not.toHaveBeenCalled();
  });
});

describe('ChartWidget hooks order', () => {
  beforeEach(() => {
    chartMock.mockClear();
    useSisenseContextMock.mockReturnValue(contextMock({ accessibility: true }));
  });

  // The host returns null while `chartType` is missing, so its handler memos must run before that
  // return: otherwise the render that brings the chart type in calls more hooks than the previous
  // one and React throws. The download hooks are stubbed because they translate the data options
  // eagerly and throw on a missing chart type before the early return is ever reached
  // (`use-chart-widget-csv-download.ts:55-59`).
  it('renders the chart when the chart type arrives after the first render', () => {
    const emptyDataOptions = { category: [], value: [], breakBy: [] };
    // An untyped caller (JavaScript, Angular, Vue) can leave the chart type out.
    const withoutChartType: ChartWidgetProps = {
      chartType: undefined as unknown as ChartWidgetProps['chartType'],
      dataSource: DM.DataSource,
      dataOptions: emptyDataOptions,
    };
    const { rerender } = renderWidget(withoutChartType);
    expect(chartMock).not.toHaveBeenCalled();

    rerenderWidget(rerender, {
      chartType: 'column',
      dataSource: DM.DataSource,
      dataOptions: columnDataOptions,
    });

    expect(lastBodyProps()).toMatchObject({ chartType: 'column', dataOptions: columnDataOptions });
  });
});
