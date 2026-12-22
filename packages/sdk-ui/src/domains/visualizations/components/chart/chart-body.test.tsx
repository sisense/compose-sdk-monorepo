/** @vitest-environment jsdom */
// Pins what a host observes of a chart, which this MR must not change: the name a chart failure
// carries to `onError` and to error tracking, and the init tracking of each render path. A chart
// widget draws the body of its chart type's definition and the public `Chart` draws its own
// branch; both are named `Chart`, and the init event belongs to the outermost tracked component,
// which is the host for a widget-drawn chart and `Chart` itself for a public one.
import type { FunctionComponent, ReactElement } from 'react';

import type { Data } from '@sisense/sdk-data';
import { trackProductEvent } from '@sisense/sdk-tracking';
import { act, render } from '@testing-library/react';
import { expectTypeOf } from 'vitest';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import { pieChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/categoricals/pie-chart/pie-chart-builder';
import { sankeyChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/sankey-chart/sankey-chart-builder';
import { LineChart } from '@/domains/visualizations/components/line-chart';
import { pie } from '@/domains/widgets/built-in-widgets/pie/manifest';
import { sankey } from '@/domains/widgets/built-in-widgets/sankey/manifest';
import { scatter } from '@/domains/widgets/built-in-widgets/scatter/manifest';
import { ChartWidget } from '@/domains/widgets/components/chart-widget/chart-widget';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import { widgetBodyAs } from '@/domains/widgets/widget-definitions/erase-widget-definition';
import type {
  AreaChartProps,
  AreamapChartProps,
  AreaRangeChartProps,
  BarChartProps,
  BoxplotChartProps,
  CalendarHeatmapChartProps,
  ColumnChartProps,
  FunnelChartProps,
  IndicatorChartProps,
  KpiChartProps,
  LineChartProps,
  PieChartProps,
  PolarChartProps,
  SankeyChartProps,
  ScatterChartProps,
  ScattermapChartProps,
  StreamgraphChartProps,
  SunburstChartProps,
  TreemapChartProps,
} from '@/props';
import type { ChartType } from '@/types';

import { Chart } from './chart';
import {
  asChartBody,
  type ChartPropsByChartType,
  type ChartPropsOf,
  type SharedBodyChartType,
} from './chart-body';

const { regularChartMock, advancedChartMock } = vi.hoisted(() => ({
  regularChartMock: vi.fn((_props: { chartType?: string }) => null),
  advancedChartMock: vi.fn((_props: { chartType?: string }) => null),
}));

// The two renderers the body branches between. Mocked so a case can read which one drew the chart
// and with which props, make the chart fail without a query, and draw no real chart.
vi.mock('./components/regular-chart', () => ({
  RegularChart: (props: { chartType?: string }) => regularChartMock(props),
}));
vi.mock('./components/advanced-chart', () => ({
  AdvancedChart: (props: { chartType?: string }) => advancedChartMock(props),
}));
vi.mock('@sisense/sdk-tracking');
vi.stubGlobal('__PACKAGE_VERSION__', 'unit-test-version');

/** A complete data set, so no path waits for the Sisense context. */
const dataSet: Data = {
  columns: [
    { name: 'Years', type: 'date' },
    { name: 'Quantity', type: 'number' },
  ],
  rows: [],
};

const lineProps: LineChartProps = {
  dataSet,
  dataOptions: {
    category: [{ name: 'Years', type: 'date' }],
    value: [{ column: { name: 'Quantity', aggregation: 'sum' } }],
    breakBy: [],
  },
};

/** The body the chart host renders for a line widget: the body of the `line` definition. */
const lineDefinition = BUILT_IN_WIDGET_DEFINITIONS.get('line');
if (!lineDefinition) throw new Error('the line definition is missing from the built-in tier');
const LineChartBody = widgetBodyAs<LineChartProps>(lineDefinition.visualization.Component);

/** The component names an `sdkComponentInit` event was fired for. */
const initComponentNames = (): string[] =>
  vi
    .mocked(trackProductEvent)
    .mock.calls.filter((args) => args[0] === 'sdkComponentInit')
    .map((args) => (args[1] as { componentName: string }).componentName);

/** The component names an `sdkError` event was fired for. */
const errorComponentNames = (): string[] =>
  vi
    .mocked(trackProductEvent)
    .mock.calls.filter((args) => args[0] === 'sdkError')
    .map((args) => (args[1] as { component: string }).component);

/** Renders `ui` under a context whose `onError` records what it was handed. */
const renderWithErrorBoundary = (ui: ReactElement) => {
  const onError = vi.fn();
  const { rerender } = render(
    <MockedSisenseContextProvider errorBoundary={{ onError, showErrorBox: true }}>
      {ui}
    </MockedSisenseContextProvider>,
  );
  return { onError, rerender };
};

beforeEach(() => {
  vi.mocked(trackProductEvent).mockReset();
  vi.mocked(trackProductEvent).mockResolvedValue(undefined);
  regularChartMock.mockReset();
  regularChartMock.mockReturnValue(null);
  advancedChartMock.mockReset();
  advancedChartMock.mockReturnValue(null);
});

describe.each([
  ['the chart widget body', () => <LineChartBody {...lineProps} />],
  ['the public Chart', () => <Chart {...lineProps} chartType="line" />],
])('a failed chart drawn by %s', (_path, chart) => {
  /**
   * Fails the chart after it has mounted: the error tracker sends only once it holds the HTTP
   * client its own mount gives it, and a chart that throws on its first render never mounts it.
   */
  const failAfterMount = () => {
    const { onError, rerender } = renderWithErrorBoundary(chart());
    regularChartMock.mockImplementation(() => {
      throw new Error('chart failure');
    });
    act(() => {
      rerender(
        <MockedSisenseContextProvider errorBoundary={{ onError, showErrorBox: true }}>
          {chart()}
        </MockedSisenseContextProvider>,
      );
    });
    return onError;
  };

  it('reaches onError under the component name Chart', () => {
    const onError = failAfterMount();

    expect(onError).toHaveBeenCalled();
    expect(onError.mock.calls[0][1]).toMatchObject({ componentName: 'Chart' });
  });

  it('is tracked under the component name Chart', () => {
    failAfterMount();

    expect(errorComponentNames()).toContain('Chart');
  });
});

// The typed public chart renders the body of its own definition rather than `<Chart
// chartType="line">`. Both cases below also held before that change: they are regression pins for
// the names a host observes, not coverage of it.
describe('a failed chart drawn by the typed public chart LineChart', () => {
  it('reaches onError under the component name Chart, from the body boundary', () => {
    const { onError, rerender } = renderWithErrorBoundary(<LineChart {...lineProps} />);
    regularChartMock.mockImplementation(() => {
      throw new Error('chart failure');
    });
    act(() => {
      rerender(
        <MockedSisenseContextProvider errorBoundary={{ onError, showErrorBox: true }}>
          <LineChart {...lineProps} />
        </MockedSisenseContextProvider>,
      );
    });

    expect(onError).toHaveBeenCalled();
    expect(onError.mock.calls[0][1]).toMatchObject({ componentName: 'Chart' });
  });
});

describe('init tracking', () => {
  it('fires once, named LineChart, for a typed public chart whose body is nested and skipped', async () => {
    renderWithErrorBoundary(<LineChart {...lineProps} />);
    await new Promise(setImmediate);

    expect(initComponentNames()).toEqual(['LineChart']);
  });

  it('fires once, named Chart, for a public Chart', async () => {
    renderWithErrorBoundary(<Chart {...lineProps} chartType="line" />);
    // Flush promises so the tracking effects settle.
    await new Promise(setImmediate);

    expect(initComponentNames()).toEqual(['Chart']);
  });

  it('does not fire for a chart drawn by its widget host, which is the tracked component', async () => {
    renderWithErrorBoundary(<ChartWidget chartType="line" {...lineProps} />);
    await new Promise(setImmediate);

    expect(initComponentNames()).not.toContain('Chart');
    expect(initComponentNames()).toEqual(['ChartWidget']);
  });
});

/** The measure of `lineProps`, with an advanced function added to it. */
const valueWith = (advanced: Partial<LineChartProps['dataOptions']['value'][number]>) => [
  { ...lineProps.dataOptions.value[0], ...advanced },
];

/** `lineProps` with the measure replaced by one that carries an advanced function. */
const withAdvancedMeasure = (
  advanced: Partial<LineChartProps['dataOptions']['value'][number]>,
): LineChartProps => ({
  ...lineProps,
  dataOptions: { ...lineProps.dataOptions, value: valueWith(advanced) },
});

describe('the branch a chart body renders through', () => {
  it('draws a chart whose measures carry no advanced function with the regular renderer', () => {
    render(
      <MockedSisenseContextProvider>
        <LineChartBody {...lineProps} />
      </MockedSisenseContextProvider>,
    );

    expect(regularChartMock).toHaveBeenCalled();
    expect(advancedChartMock).not.toHaveBeenCalled();
  });

  it.each([
    ['forecast', { forecast: { forecastHorizon: 6 } }],
    ['trend', { trend: { modelType: 'advancedSmoothing' as const } }],
  ])('draws a chart whose measure carries a %s with the advanced renderer', (_name, advanced) => {
    render(
      <MockedSisenseContextProvider>
        <LineChartBody {...withAdvancedMeasure(advanced)} />
      </MockedSisenseContextProvider>,
    );

    expect(advancedChartMock).toHaveBeenCalled();
    expect(regularChartMock).not.toHaveBeenCalled();
  });
});

/**
 * Every chart type whose definition builds the shared chart body. Keyed by
 * {@link SharedBodyChartType}, so a new chart type has to be listed here as well.
 */
const SHARED_BODY_CHART_TYPES: { readonly [K in SharedBodyChartType]: true } = {
  line: true,
  area: true,
  bar: true,
  column: true,
  polar: true,
  streamgraph: true,
  pie: true,
  funnel: true,
  treemap: true,
  sunburst: true,
  sankey: true,
  scatter: true,
  indicator: true,
  kpi: true,
  boxplot: true,
  scattermap: true,
  areamap: true,
  'calendar-heatmap': true,
  arearange: true,
};

describe('the chart type a body renders', () => {
  it('is its own, overriding the one the caller passes', () => {
    const propsNamingAnotherChartType = { ...lineProps, chartType: 'column' } as LineChartProps;

    render(
      <MockedSisenseContextProvider>
        <LineChartBody {...propsNamingAnotherChartType} />
      </MockedSisenseContextProvider>,
    );

    expect(regularChartMock).toHaveBeenCalledWith(expect.objectContaining({ chartType: 'line' }));
  });

  // A body built from another chart type's manifest only fails to compile where the two chart
  // types declare different props, so `bar` and `column`, which declare the same props, are told
  // apart by nothing the compiler can see. What the body renders is the one thing that still
  // separates them: the chart type a definition is filed under must be the chart type its body
  // draws.
  it.each(Object.keys(SHARED_BODY_CHART_TYPES) as SharedBodyChartType[])(
    'is the one the %s definition is filed under',
    (chartType) => {
      const definition = BUILT_IN_WIDGET_DEFINITIONS.get(chartType);
      if (!definition) throw new Error(`the ${chartType} definition is missing`);
      const Body = widgetBodyAs<LineChartProps>(definition.visualization.Component);

      render(
        <MockedSisenseContextProvider>
          <Body {...lineProps} />
        </MockedSisenseContextProvider>,
      );

      expect(regularChartMock).toHaveBeenCalledWith(expect.objectContaining({ chartType }));
    },
  );
});

/**
 * Strict type equality: two interfaces that are assignable to each other in both directions, as
 * `toEqualTypeOf` compares them, are still different types, and a body wired to the wrong one of
 * such a pair must be caught.
 */
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
  ? true
  : false;

describe('the props of a body follow its manifest', () => {
  it('maps every chart type that has a shared body, and only those, to its props', () => {
    expectTypeOf<SharedBodyChartType>().toEqualTypeOf<Exclude<ChartType, 'table'>>();
    expectTypeOf<keyof ChartPropsByChartType>().toEqualTypeOf<SharedBodyChartType>();
    expectTypeOf(asChartBody(pie, pieChartBuilder)).toEqualTypeOf<
      FunctionComponent<PieChartProps>
    >();

    expectTypeOf<Equal<ChartPropsOf<'line'>, LineChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'area'>, AreaChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'bar'>, BarChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'column'>, ColumnChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'polar'>, PolarChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'streamgraph'>, StreamgraphChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'pie'>, PieChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'funnel'>, FunnelChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'treemap'>, TreemapChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'sunburst'>, SunburstChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'sankey'>, SankeyChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'scatter'>, ScatterChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'indicator'>, IndicatorChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'kpi'>, KpiChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'boxplot'>, BoxplotChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'scattermap'>, ScattermapChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'areamap'>, AreamapChartProps>>().toEqualTypeOf<true>();
    expectTypeOf<
      Equal<ChartPropsOf<'calendar-heatmap'>, CalendarHeatmapChartProps>
    >().toEqualTypeOf<true>();
    expectTypeOf<Equal<ChartPropsOf<'arearange'>, AreaRangeChartProps>>().toEqualTypeOf<true>();

    expect(asChartBody(pie, pieChartBuilder)).toBeTypeOf('function');
  });

  it('does not type a body built from another chart type manifest as this one', () => {
    // @ts-expect-error a body built from the sankey manifest is not the pie chart's body, so a
    // definition cannot build its body from another chart type's manifest.
    const wrongBody: FunctionComponent<PieChartProps> = asChartBody(sankey, sankeyChartBuilder);

    expect(wrongBody).toBeTypeOf('function');
  });

  it("does not take another chart type's builder, nor a builder for a chart type without one", () => {
    // @ts-expect-error the builder is keyed by the manifest's chart type, so the sankey builder is
    // not the pie chart's builder.
    const wrongBuilder = asChartBody(pie, sankeyChartBuilder);
    // @ts-expect-error a chart type the restructured architecture does not build takes no builder.
    const noBuilderWanted = asChartBody(scatter, pieChartBuilder);
    // @ts-expect-error a chart type that has a builder must be given it.
    const builderMissing = asChartBody(pie);

    expect([wrongBuilder, noBuilderWanted, builderMissing].every((body) => !!body)).toBe(true);
  });
});
