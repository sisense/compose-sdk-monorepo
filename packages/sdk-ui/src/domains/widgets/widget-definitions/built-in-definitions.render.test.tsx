/** @vitest-environment jsdom */
import { createElement, type FunctionComponent } from 'react';

import { render, waitFor } from '@testing-library/react';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import { AreaChart } from '@/domains/visualizations/components/area-chart';
import { AreaRangeChart } from '@/domains/visualizations/components/area-range-chart';
import { BarChart } from '@/domains/visualizations/components/bar-chart';
import { BoxplotChart } from '@/domains/visualizations/components/boxplot-chart/boxplot-chart';
import { CalendarHeatmapChart } from '@/domains/visualizations/components/calendar-heatmap-chart';
import { ColumnChart } from '@/domains/visualizations/components/column-chart';
import { FunnelChart } from '@/domains/visualizations/components/funnel-chart';
import { LineChart } from '@/domains/visualizations/components/line-chart';
import { PieChart } from '@/domains/visualizations/components/pie-chart/pie-chart';
import { PolarChart } from '@/domains/visualizations/components/polar-chart';
import { SankeyChart } from '@/domains/visualizations/components/sankey-chart';
import { ScatterChart } from '@/domains/visualizations/components/scatter-chart';
import { StreamgraphChart } from '@/domains/visualizations/components/streamgraph-chart';
import { SunburstChart } from '@/domains/visualizations/components/sunburst-chart/sunburst-chart';
import { TreemapChart } from '@/domains/visualizations/components/treemap-chart/treemap-chart';
import type { HighchartsOptions } from '@/domains/visualizations/core/chart-options-processor/chart-options-service';

import { BUILT_IN_WIDGETS } from '../built-in-widgets';
import type { BuiltInWidgetKey } from '../widget-identity/types';
import type { WidgetKey } from '../widget-identity/widget-key';
import type { BuiltInWidget } from '../widget-metadata/built-in-widget';
import { getDataOptionsMapping } from '../widget-metadata/data-options-mapping';
import { BUILT_IN_WIDGET_DEFINITIONS } from './built-in-definitions';
import type { ErasedVisualizationProps } from './types';

// Highcharts cannot lay out SVG in jsdom; the options it would draw are checked through
// `onBeforeRender` instead. The stand-in renders a fixed marker the tests look for.
vi.mock('highcharts-react-official', () => ({ default: () => <div>Highcharts</div> }));

// The areamap loads its GeoJSON over the network and draws it with Leaflet.
vi.mock(
  '@/domains/visualizations/components/chart/restructured-charts/areamap-chart/renderer/use-geo-json',
  async () => {
    const {
      countriesGeoJson,
    }: typeof import('@/domains/visualizations/components/chart/restructured-charts/areamap-chart/renderer/__mocks__/countries-geo-json') =
      await vi.importActual(
        '@/domains/visualizations/components/chart/restructured-charts/areamap-chart/renderer/__mocks__/countries-geo-json',
      );
    return { useGeoJson: () => ({ geoJson: countriesGeoJson }) };
  },
);
vi.mock(
  '@/domains/visualizations/components/chart/restructured-charts/areamap-chart/renderer/areamap-map',
  () => ({ AreamapMap: () => <div>Areamap body</div> }),
);

const years = { name: 'Years', type: 'date' };
const group = { name: 'Group', type: 'string' };
const country = { name: 'Country', type: 'string' };
const lat = { name: 'Lat', type: 'number' };
const lng = { name: 'Lng', type: 'number' };
const quantity = { column: { name: 'Quantity', aggregation: 'sum' } };
const units = { column: { name: 'Units', aggregation: 'sum' } };

const dataSet = {
  columns: [
    { name: 'Years', type: 'date' },
    { name: 'Group', type: 'string' },
    { name: 'Country', type: 'string' },
    { name: 'Lat', type: 'number' },
    { name: 'Lng', type: 'number' },
    { name: 'Quantity', type: 'number' },
    { name: 'Units', type: 'number' },
    { name: 'Upper', type: 'number' },
    { name: 'Lower', type: 'number' },
  ],
  rows: [
    ['2009-01-01T00:00:00', 'A', 'Canada', 55.58, -105.75, 6781, 10, 9000, 15],
    ['2010-01-01T00:00:00', 'A', 'France', 46.6, 2.45, 4471, 70, 8500, 65],
    ['2011-01-01T00:00:00', 'B', 'Canada', 55.58, -105.75, 1812, 50, 1500, 55],
    ['2012-01-01T00:00:00', 'B', 'France', 46.6, 2.45, 5001, 60, 5300, 70],
  ],
};

/** Columns of a boxplot whose box and whisker values are precomputed. */
const boxplotDataSet = {
  columns: [
    { name: 'Category', type: 'text' },
    { name: 'Box Min', type: 'number' },
    { name: 'Box Median', type: 'number' },
    { name: 'Box Max', type: 'number' },
    { name: 'Whisker Min', type: 'number' },
    { name: 'Whisker Max', type: 'number' },
  ],
  rows: [
    ['Desktops', 168, 335, 577, -445, 1191],
    ['Laptops', 281, 420, 559, -455, 1167],
  ],
};

/** Sample props of a body that renders through Highcharts, and the chart type it draws. */
type HighchartsSample = {
  readonly dataSet?: object;
  readonly dataOptions: object;
  readonly chart: string;
  readonly polar?: boolean;
};

/** Built-in types whose body renders through Highcharts, with the chart type it draws. */
const HIGHCHARTS_SAMPLES = {
  line: { dataOptions: { category: [years], value: [quantity], breakBy: [] }, chart: 'line' },
  area: { dataOptions: { category: [years], value: [quantity], breakBy: [] }, chart: 'area' },
  bar: { dataOptions: { category: [years], value: [quantity], breakBy: [] }, chart: 'bar' },
  column: { dataOptions: { category: [years], value: [quantity], breakBy: [] }, chart: 'column' },
  polar: {
    dataOptions: { category: [years], value: [quantity], breakBy: [] },
    chart: 'column',
    polar: true,
  },
  streamgraph: {
    dataOptions: { category: [years], value: [quantity], breakBy: [] },
    chart: 'streamgraph',
  },
  pie: { dataOptions: { category: [group], value: [quantity] }, chart: 'pie' },
  funnel: { dataOptions: { category: [group], value: [quantity] }, chart: 'funnel' },
  treemap: { dataOptions: { category: [group], value: [quantity] }, chart: 'treemap' },
  sunburst: { dataOptions: { category: [group], value: [quantity] }, chart: 'sunburst' },
  sankey: { dataOptions: { category: [group, country], value: quantity }, chart: 'sankey' },
  // A scatter chart is drawn as a bubble chart.
  scatter: { dataOptions: { x: units, y: quantity }, chart: 'bubble' },
  // One Highcharts chart per month, inside the calendar's own month navigation.
  'calendar-heatmap': {
    dataOptions: { date: years, value: quantity },
    chart: 'heatmap',
  },
  arearange: {
    dataOptions: {
      category: [years],
      value: [{ title: 'Range', upperBound: { name: 'Upper' }, lowerBound: { name: 'Lower' } }],
    },
    chart: 'arearange',
  },
  boxplot: {
    dataSet: boxplotDataSet,
    dataOptions: {
      category: [{ name: 'Category', type: 'text' }],
      value: boxplotDataSet.columns.slice(1),
    },
    chart: 'boxplot',
  },
} satisfies { readonly [K in BuiltInWidgetKey]?: HighchartsSample };

type HighchartsKey = keyof typeof HIGHCHARTS_SAMPLES;

/**
 * The sample data options each test below renders, by key: the Highcharts samples plus the ones
 * the single-body tests use. The pivot renders in `built-in-definitions.pivot.render.test.tsx`.
 */
const SAMPLE_DATA_OPTIONS: Readonly<Record<string, object>> = {
  ...Object.fromEntries(
    Object.entries(HIGHCHARTS_SAMPLES).map(([key, sample]) => [key, sample.dataOptions]),
  ),
  indicator: { value: [quantity] },
  kpi: { value: quantity },
  table: { columns: [group, quantity] },
  areamap: { geo: [country], color: [quantity] },
  scattermap: { geo: [lat, lng], size: quantity },
};

/** The data set each sample renders against. */
const sampleDataSet = (key: string): object =>
  (HIGHCHARTS_SAMPLES[key as HighchartsKey] as HighchartsSample | undefined)?.dataSet ?? dataSet;

/** Renders the body of a built-in definition, as the widget editor's preview does. */
const renderBody = (key: WidgetKey, props: ErasedVisualizationProps) => {
  const definition = BUILT_IN_WIDGET_DEFINITIONS.get(key);
  if (!definition) {
    throw new Error(`No built-in definition for "${key}"`);
  }
  const Body = definition.visualization.Component;
  return render(<Body {...props} />);
};

/** Types rendered by the tests below and in `built-in-definitions.pivot.render.test.tsx`. */
const RENDERED_KEYS: readonly WidgetKey[] = [
  ...(Object.keys(HIGHCHARTS_SAMPLES) as HighchartsKey[]),
  'indicator',
  'kpi',
  'table',
  'areamap',
  'scattermap',
  'pivot',
  'custom:tabber-buttons',
];

// The typed public chart of a chart type renders that type's body, imported from its definition —
// the second public path to the same component. Rendering it for real is what catches a typed
// chart wired to another type's body, which the compiler cannot see between `bar` and `column`.
const TYPED_CHARTS = {
  line: LineChart,
  area: AreaChart,
  bar: BarChart,
  column: ColumnChart,
  polar: PolarChart,
  streamgraph: StreamgraphChart,
  pie: PieChart,
  funnel: FunnelChart,
  treemap: TreemapChart,
  sunburst: SunburstChart,
  sankey: SankeyChart,
  scatter: ScatterChart,
  arearange: AreaRangeChart,
  boxplot: BoxplotChart,
  'calendar-heatmap': CalendarHeatmapChart,
} satisfies { readonly [K in HighchartsKey]?: unknown };

describe('the typed public chart of each chart type', () => {
  it('covers every Highcharts-drawn chart type', () => {
    expect(Object.keys(TYPED_CHARTS).sort()).toEqual(Object.keys(HIGHCHARTS_SAMPLES).sort());
  });

  it.each(Object.keys(TYPED_CHARTS) as (keyof typeof TYPED_CHARTS)[])(
    'renders %s with its own chart type',
    async (key) => {
      const sample: HighchartsSample = HIGHCHARTS_SAMPLES[key];
      const onBeforeRender = vi.fn((options: HighchartsOptions) => options);
      // Each typed chart takes its own props type; the sample below is that type's own data
      // options, so the widening is safe and is what lets one case serve all of them.
      const TypedChart = TYPED_CHARTS[
        key
      ] as unknown as FunctionComponent<ErasedVisualizationProps>;

      const { findByText } = render(
        <MockedSisenseContextProvider>
          <TypedChart
            dataSet={sample.dataSet ?? dataSet}
            dataOptions={sample.dataOptions}
            onBeforeRender={onBeforeRender}
          />
        </MockedSisenseContextProvider>,
      );

      expect(await findByText('Highcharts')).toBeInTheDocument();
      await waitFor(() => expect(onBeforeRender).toHaveBeenCalled());
      const options = onBeforeRender.mock.calls[0][0];
      expect(options.chart?.type).toBe(sample.chart);
      expect(Boolean(options.chart?.polar)).toBe(sample.polar ?? false);
    },
  );
});

describe('built-in widget definition bodies', () => {
  it('cover every built-in definition', () => {
    expect([...RENDERED_KEYS].sort()).toEqual([...BUILT_IN_WIDGET_DEFINITIONS.keys()].sort());
  });

  it.each(Object.keys(HIGHCHARTS_SAMPLES) as HighchartsKey[])(
    'renders %s with its chart type',
    async (key) => {
      const sample: HighchartsSample = HIGHCHARTS_SAMPLES[key];
      const onBeforeRender = vi.fn((options: HighchartsOptions) => options);

      const { findByText } = renderBody(key, {
        dataSet: sample.dataSet ?? dataSet,
        dataOptions: sample.dataOptions,
        onBeforeRender,
      });

      // The (mocked) Highcharts component is mounted with the options checked below.
      expect(await findByText('Highcharts')).toBeInTheDocument();
      await waitFor(() => expect(onBeforeRender).toHaveBeenCalled());
      const options = onBeforeRender.mock.calls[0][0];
      expect(options.chart?.type).toBe(sample.chart);
      expect(Boolean(options.chart?.polar)).toBe(sample.polar ?? false);
    },
  );

  it('renders indicator', async () => {
    const { container } = renderBody('indicator', {
      dataSet,
      dataOptions: { value: [quantity] },
    });

    await waitFor(() => expect(container.querySelector('canvas')).not.toBeNull());
  });

  it('renders kpi with its value', async () => {
    const { findByRole } = renderBody('kpi', { dataSet, dataOptions: { value: quantity } });

    // The sum of the four Quantity rows.
    expect(await findByRole('figure', { name: 'Quantity, 18.07K' })).toBeInTheDocument();
  });

  it('renders table with its columns and rows', async () => {
    const { findByRole, findByText } = renderBody('table', {
      dataSet,
      dataOptions: { columns: [group, quantity] },
    });

    expect(await findByText('Group')).toBeInTheDocument();
    // The header plus one row per group (A, B).
    expect(await findByRole('grid')).toHaveAttribute('aria-rowcount', '3');
  });

  it('renders areamap', async () => {
    const { findByText } = renderBody('areamap', {
      dataSet,
      dataOptions: { geo: [country], color: [quantity] },
    });

    expect(await findByText('Areamap body')).toBeInTheDocument();
  });

  it('renders scattermap with a marker per location', async () => {
    const { container } = renderBody('scattermap', {
      dataSet,
      dataOptions: { geo: [lat, lng], size: quantity },
    });

    await waitFor(() => {
      expect(container.querySelector('.csdk-map-container')).not.toBeNull();
      expect(container.querySelectorAll('.leaflet-interactive').length).toBeGreaterThan(0);
    });
  });

  it('renders the tabber with its tabs', async () => {
    const definition = BUILT_IN_WIDGET_DEFINITIONS.get('custom:tabber-buttons');
    if (!definition) {
      throw new Error('No tabber definition');
    }
    // Unlike the chart bodies, the tabber waits for an initialized Sisense context.
    const { findByText } = render(
      <MockedSisenseContextProvider tracking={{ enabled: false }}>
        {createElement(definition.visualization.Component, {
          id: 'tabber',
          widgetType: 'custom',
          customWidgetType: 'tabber-buttons',
          dataOptions: {},
          customOptions: { tabNames: ['Overview', 'Details'], activeTab: 0 },
        })}
      </MockedSisenseContextProvider>,
    );

    expect(await findByText('Overview')).toBeInTheDocument();
    expect(await findByText('Details')).toBeInTheDocument();
  });
});

/**
 * What each body draws once it has rendered its cleared data options. A Highcharts body mounts the
 * stand-in above; the others draw their own marker. The indicator keeps a value: a cross-slot
 * rule names its slots, so clearing them all would leave it nothing to plot.
 */
const CLEARED_BODY_MARKER: Readonly<
  Record<string, (screen: ReturnType<typeof render>) => Promise<unknown>>
> = {
  ...Object.fromEntries(
    Object.keys(HIGHCHARTS_SAMPLES).map((key) => [
      key,
      ({ findByText }: ReturnType<typeof render>) => findByText('Highcharts'),
    ]),
  ),
  indicator: ({ container }) =>
    waitFor(() => expect(container.querySelector('canvas')).not.toBeNull()),
  kpi: ({ findByRole }) => findByRole('figure'),
  table: ({ findByRole }) => findByRole('grid'),
  areamap: ({ findByText }) => findByText('Areamap body'),
  scattermap: ({ container }) =>
    waitFor(() => expect(container.querySelector('.csdk-map-container')).not.toBeNull()),
};

describe('built-in widget definition bodies with every optional slot cleared', () => {
  /**
   * A slot stays filled when it must hold an item (`minItems >= 1`) or when a cross-slot
   * constraint names it; every other slot is cleared. The data options are then built through the
   * type's own mapping, as the editor builds them, never assembled by hand.
   */
  const clearedDataOptions = (key: BuiltInWidgetKey): object => {
    const manifest: BuiltInWidget = BUILT_IN_WIDGETS[key];
    const config = manifest.dataPanel?.config;
    const constrained = new Set((config?.constraints ?? []).flatMap(({ anyOf }) => anyOf));
    const mapping = getDataOptionsMapping(manifest);
    const { slots, settings } = mapping.fromDataOptions(SAMPLE_DATA_OPTIONS[key]);
    const cleared = Object.fromEntries(
      (config?.inputs ?? []).map((input) => [
        input.name,
        (input.minItems ?? 0) >= 1 || constrained.has(input.name) ? slots[input.name] ?? [] : [],
      ]),
    );
    return mapping.toDataOptions({ slots: cleared, settings });
  };

  // The pivot renders in `built-in-definitions.pivot.render.test.tsx`, which covers it there.
  it('covers every built-in type with slots, except the pivot', () => {
    const slotCount = (key: BuiltInWidgetKey) => {
      const manifest: BuiltInWidget = BUILT_IN_WIDGETS[key];
      return (manifest.dataPanel?.config?.inputs ?? []).length;
    };
    const withSlots = (Object.keys(BUILT_IN_WIDGETS) as BuiltInWidgetKey[]).filter(
      (key) => slotCount(key) > 0,
    );
    expect(Object.keys(SAMPLE_DATA_OPTIONS).sort()).toEqual(
      withSlots.filter((key) => key !== 'pivot').sort(),
    );
  });

  it.each(Object.keys(SAMPLE_DATA_OPTIONS))('renders %s', async (key) => {
    const screen = renderBody(key as BuiltInWidgetKey, {
      dataSet: sampleDataSet(key),
      dataOptions: clearedDataOptions(key as BuiltInWidgetKey),
    });

    // Wait for the body itself, not for any first child: a loading overlay would pass that and
    // let the error assertion below run before an asynchronous error could appear.
    await CLEARED_BODY_MARKER[key](screen);
    // A body that rejects its data options renders the error box instead of drawing.
    expect(screen.queryByLabelText('error-box')).toBeNull();
  });
});
