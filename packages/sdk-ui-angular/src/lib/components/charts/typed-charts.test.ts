/** @vitest-environment jsdom */
import '@angular/compiler';
import type { Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting,
} from '@angular/platform-browser-dynamic/testing';
import { AreamapChart, ScattermapChart } from '@sisense/sdk-ui-preact';
import type { AnyComponentFunction } from '@sisense/sdk-ui-preact/internal';
import { getDefaultThemeSettings } from '@sisense/sdk-ui-preact/internal';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { of } from 'rxjs';
import 'zone.js';

import { SisenseContextService } from '../../services/sisense-context.service';
import { ThemeService } from '../../services/theme.service';
import { AreaChartComponent } from './area-chart.component';
import { AreaRangeChartComponent } from './area-range-chart.component';
import { AreamapChartComponent } from './areamap-chart.component';
import { BarChartComponent } from './bar-chart.component';
import { BoxplotChartComponent } from './boxplot-chart.component';
import { CalendarHeatmapChartComponent } from './calendar-heatmap-chart.component';
import { ColumnChartComponent } from './column-chart.component';
import { FunnelChartComponent } from './funnel-chart.component';
import { IndicatorChartComponent } from './indicator-chart.component';
import { KpiChartComponent } from './kpi-chart.component';
import { LineChartComponent } from './line-chart.component';
import { PieChartComponent } from './pie-chart.component';
import { PolarChartComponent } from './polar-chart.component';
import { SankeyChartComponent } from './sankey-chart.component';
import { ScatterChartComponent } from './scatter-chart.component';
import { ScattermapChartComponent } from './scattermap-chart.component';
import { StreamgraphChartComponent } from './streamgraph-chart.component';
import { SunburstChartComponent } from './sunburst-chart.component';
import { TreemapChartComponent } from './treemap-chart.component';

/**
 * Each typed chart component mounts the chart body of one chart type, named in its own import.
 * Nothing in the type system ties a component to its body — the shared mount takes any component
 * function — so a body wired to another type's component compiles and passes every other test.
 * These tests render each component for real and read back the chart it drew, mirroring
 * `built-in-definitions.render.test.tsx` of `sdk-ui`, which pins the same risk for the React
 * charts. The chart a Highcharts-drawn type draws is read from the options its `beforeRender`
 * receives; the four types that do not draw through Highcharts are checked by their own rendered
 * marker below.
 *
 * The two Leaflet-drawn types are the exception: Leaflet never attaches its container under
 * jsdom here, so neither map can be read back from the DOM. They are checked by the identity of
 * the body their component mounts, which is the same wiring the rendered tests confirm for the
 * other seventeen.
 */

/** The chart body of every `ComponentAdapter` built in this file, oldest first. */
const mountedBodies: AnyComponentFunction[] = [];

/** Every `render` and `destroy` call on those adapters, oldest first. */
const adapterCalls: Array<'render' | 'destroy'> = [];

/** The props of every `render` call on those adapters, oldest first. */
const renderedProps: unknown[] = [];

// Records the body of each mounted adapter, and otherwise mounts it as the real one does, so the
// tests below still render for real.
vi.mock('@sisense/sdk-ui-preact/internal', async (importOriginal) => {
  const original = await importOriginal<typeof import('@sisense/sdk-ui-preact/internal')>();
  return {
    ...original,
    ComponentAdapter: class RecordingComponentAdapter extends original.ComponentAdapter<AnyComponentFunction> {
      constructor(
        ...args: ConstructorParameters<typeof original.ComponentAdapter<AnyComponentFunction>>
      ) {
        mountedBodies.push(args[0]);
        super(...args);
      }

      override render(
        ...args: Parameters<InstanceType<typeof original.ComponentAdapter>['render']>
      ) {
        adapterCalls.push('render');
        renderedProps.push(args[1]);
        super.render(...args);
      }

      override destroy() {
        adapterCalls.push('destroy');
        super.destroy();
      }
    },
  };
});

/** Highcharts measures its container; jsdom has no `ResizeObserver` to measure it with. */
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

/** The chart options a `beforeRender` callback receives, as far as these tests read them. */
interface RenderedChartOptions {
  chart?: { type?: string; polar?: boolean };
}

/** A polygon per country of the sample data, as the areamap loads its map from the server. */
const countriesGeoJson = {
  type: 'FeatureCollection',
  features: ['Canada', 'France'].map((name, index) => ({
    type: 'Feature',
    properties: { name, iso_a3: name.slice(0, 3).toUpperCase() },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [index, 0],
          [index + 1, 0],
          [index + 1, 1],
          [index, 1],
          [index, 0],
        ],
      ],
    },
  })),
};

/** An HTTP client, as a mounted chart sends its tracking event and loads its map with one. */
const httpClientStub = () => ({
  post: vi.fn().mockResolvedValue(undefined),
  get: vi.fn().mockResolvedValue(countriesGeoJson),
});

/**
 * A Sisense context service holding a loaded app, as a wrapper gives one under a provider.
 *
 * @param httpClient - The client the app sends its tracking events with.
 * @returns The service, to provide in place of the real one.
 */
const sisenseContextServiceStub = (httpClient: object = httpClientStub()) => {
  const app = { httpClient, settings: { translationConfig: {}, serverVersion: '2025.1' } };
  return {
    getApp: () => Promise.resolve(app),
    getApp$: () => of({ app }),
    getConfig: () => ({ showRuntimeErrors: true, appConfig: {} }),
    isInitialized: true,
  };
};

/** A theme service with complete settings, as every chart body reads colors from them. */
const themeServiceStub = () => ({ themeSettings$: of(getDefaultThemeSettings()) });

/**
 * Renders a typed chart component with the given inputs.
 *
 * @param component - The typed chart component to render.
 * @param inputs - Its inputs, by input name.
 * @param context - The Sisense context service to provide, with a loaded app by default.
 * @returns The render result, whose `fixture` drives the Angular lifecycle.
 */
const renderChart = <T>(
  component: Type<T>,
  inputs: Readonly<Record<string, unknown>>,
  context: object = sisenseContextServiceStub(),
): ComponentFixture<T> => {
  TestBed.configureTestingModule({
    declarations: [component],
    providers: [
      { provide: SisenseContextService, useValue: context },
      { provide: ThemeService, useValue: themeServiceStub() },
    ],
  });
  const fixture = TestBed.createComponent(component);
  Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
  fixture.detectChanges();
  return fixture;
};

const years = { name: 'Years', type: 'date' };
const group = { name: 'Group', type: 'string' };
const country = { name: 'Country', type: 'string' };
const lat = { name: 'Lat', type: 'number' };
const lng = { name: 'Lng', type: 'number' };
const quantity = { column: { name: 'Quantity', aggregation: 'sum' } };
const units = { column: { name: 'Units', aggregation: 'sum' } };

/** The sample data every chart below renders, unless its entry names another set. */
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

/** A typed chart component that draws through Highcharts, with the chart type it must draw. */
interface HighchartsCase {
  readonly component: Type<unknown>;
  readonly dataSet?: object;
  readonly dataOptions: object;
  readonly chart: string;
  readonly polar?: boolean;
}

/** Every Highcharts-drawn typed chart component, by the source file that declares it. */
const HIGHCHARTS_CHARTS = {
  'line-chart': {
    component: LineChartComponent,
    dataOptions: { category: [years], value: [quantity], breakBy: [] },
    chart: 'line',
  },
  'area-chart': {
    component: AreaChartComponent,
    dataOptions: { category: [years], value: [quantity], breakBy: [] },
    chart: 'area',
  },
  'bar-chart': {
    component: BarChartComponent,
    dataOptions: { category: [years], value: [quantity], breakBy: [] },
    chart: 'bar',
  },
  'column-chart': {
    component: ColumnChartComponent,
    dataOptions: { category: [years], value: [quantity], breakBy: [] },
    chart: 'column',
  },
  'polar-chart': {
    component: PolarChartComponent,
    dataOptions: { category: [years], value: [quantity], breakBy: [] },
    chart: 'column',
    polar: true,
  },
  'streamgraph-chart': {
    component: StreamgraphChartComponent,
    dataOptions: { category: [years], value: [quantity], breakBy: [] },
    chart: 'streamgraph',
  },
  'pie-chart': {
    component: PieChartComponent,
    dataOptions: { category: [group], value: [quantity] },
    chart: 'pie',
  },
  'funnel-chart': {
    component: FunnelChartComponent,
    dataOptions: { category: [group], value: [quantity] },
    chart: 'funnel',
  },
  'treemap-chart': {
    component: TreemapChartComponent,
    dataOptions: { category: [group], value: [quantity] },
    chart: 'treemap',
  },
  'sunburst-chart': {
    component: SunburstChartComponent,
    dataOptions: { category: [group], value: [quantity] },
    chart: 'sunburst',
  },
  'sankey-chart': {
    component: SankeyChartComponent,
    dataOptions: { category: [group, country], value: quantity },
    chart: 'sankey',
  },
  // A scatter chart is drawn as a bubble chart.
  'scatter-chart': {
    component: ScatterChartComponent,
    dataOptions: { x: units, y: quantity },
    chart: 'bubble',
  },
  // One Highcharts chart per month, inside the calendar's own month navigation.
  'calendar-heatmap-chart': {
    component: CalendarHeatmapChartComponent,
    dataOptions: { date: years, value: quantity },
    chart: 'heatmap',
  },
  'area-range-chart': {
    component: AreaRangeChartComponent,
    dataOptions: {
      category: [years],
      value: [{ title: 'Range', upperBound: { name: 'Upper' }, lowerBound: { name: 'Lower' } }],
    },
    chart: 'arearange',
  },
  'boxplot-chart': {
    component: BoxplotChartComponent,
    dataSet: boxplotDataSet,
    dataOptions: {
      category: [{ name: 'Category', type: 'text' }],
      value: boxplotDataSet.columns.slice(1),
    },
    chart: 'boxplot',
  },
} satisfies Readonly<Record<string, HighchartsCase>>;

/** The typed chart components that draw with something other than Highcharts. */
const OTHER_CHARTS = ['indicator-chart', 'kpi-chart', 'areamap-chart', 'scattermap-chart'] as const;

beforeAll(() => {
  Reflect.set(globalThis, 'ResizeObserver', ResizeObserverStub);
  TestBed.initTestEnvironment(BrowserDynamicTestingModule, platformBrowserDynamicTesting());
});

afterEach(() => {
  TestBed.resetTestingModule();
  mountedBodies.length = 0;
  adapterCalls.length = 0;
  renderedProps.length = 0;
});

describe('every typed chart component', () => {
  it('is covered by a rendering test', () => {
    const declared = readdirSync(resolve(__dirname))
      .filter((name) => name.endsWith('-chart.component.ts'))
      .map((name) => name.replace('.component.ts', ''));

    expect(declared.sort()).toEqual([...Object.keys(HIGHCHARTS_CHARTS), ...OTHER_CHARTS].sort());
  });

  it.each(Object.entries(HIGHCHARTS_CHARTS))(
    'renders %s with its own chart type',
    async (_name, chartCase: HighchartsCase) => {
      const beforeRender = vi.fn((options: RenderedChartOptions) => options);

      renderChart(chartCase.component, {
        dataSet: chartCase.dataSet ?? dataSet,
        dataOptions: chartCase.dataOptions,
        beforeRender,
      });

      await vi.waitFor(() => expect(beforeRender).toHaveBeenCalled());
      const options = beforeRender.mock.calls[0][0];
      expect(options.chart?.type).toBe(chartCase.chart);
      expect(Boolean(options.chart?.polar)).toBe(chartCase.polar ?? false);
    },
  );

  it('renders indicator-chart as the indicator it draws on a canvas', async () => {
    const { nativeElement } = renderChart(IndicatorChartComponent, {
      dataSet,
      dataOptions: { value: [quantity] },
    });

    await vi.waitFor(() => expect(nativeElement.querySelector('canvas')).not.toBeNull());
  });

  it('renders kpi-chart with its value', async () => {
    const { nativeElement } = renderChart(KpiChartComponent, {
      dataSet,
      dataOptions: { value: quantity },
    });

    // The label carries the sum of the four Quantity rows.
    await vi.waitFor(() =>
      expect(nativeElement.querySelector('[role="figure"]')?.getAttribute('aria-label')).toBe(
        'Quantity, 18.07K',
      ),
    );
  });

  it('mounts scattermap-chart on the scattermap body', () => {
    renderChart(ScattermapChartComponent, {
      dataSet,
      dataOptions: { geo: [lat, lng], size: quantity },
    });

    expect(mountedBodies).toEqual([ScattermapChart]);
  });

  it('mounts areamap-chart on the areamap body', () => {
    renderChart(AreamapChartComponent, {
      dataSet,
      dataOptions: { geo: [country], color: [quantity] },
    });

    expect(mountedBodies).toEqual([AreamapChart]);
  });
});

/**
 * The message of the error box a failed chart renders. The box shows its text on hover, so the
 * test hovers it first.
 *
 * @param element - The element the chart was rendered into.
 * @returns The text of the error box.
 */
const errorText = async (element: HTMLElement): Promise<string> => {
  const box = await vi.waitFor(() => {
    const found = element.querySelector('[aria-label="error-box"]');
    expect(found).not.toBeNull();
    return found as HTMLElement;
  });
  box.dispatchEvent(new MouseEvent('mouseenter'));
  return vi.waitFor(() => {
    expect(box.textContent).not.toBe('');
    return box.textContent ?? '';
  });
};

/** The data options of a line over the sample data, as the lifecycle tests below render it. */
const lineOverYears = { category: [years], value: [quantity], breakBy: [] };

/** Every typed chart component, with inputs it renders, for the lifecycle tests below. */
const LIFECYCLE_CASES: ReadonlyArray<[string, Type<unknown>, Readonly<Record<string, unknown>>]> = [
  ...Object.entries(HIGHCHARTS_CHARTS).map(
    ([name, chartCase]: [string, HighchartsCase]): [
      string,
      Type<unknown>,
      Record<string, unknown>,
    ] => [
      name,
      chartCase.component,
      { dataSet: chartCase.dataSet ?? dataSet, dataOptions: chartCase.dataOptions },
    ],
  ),
  ['indicator-chart', IndicatorChartComponent, { dataSet, dataOptions: { value: [quantity] } }],
  ['kpi-chart', KpiChartComponent, { dataSet, dataOptions: { value: quantity } }],
  [
    'scattermap-chart',
    ScattermapChartComponent,
    { dataSet, dataOptions: { geo: [lat, lng], size: quantity } },
  ],
  [
    'areamap-chart',
    AreamapChartComponent,
    { dataSet, dataOptions: { geo: [country], color: [quantity] } },
  ],
];

describe('the lifecycle hooks of a typed chart component', () => {
  it('are tested for every typed chart component', () => {
    expect(LIFECYCLE_CASES.map(([name]) => name).sort()).toEqual(
      [...Object.keys(HIGHCHARTS_CHARTS), ...OTHER_CHARTS].sort(),
    );
  });

  // Each component declares its own hooks, so each one is checked, not only the line chart.
  it.each(LIFECYCLE_CASES)(
    'render %s again on an input change and destroy its mount with the component',
    (_name, component, inputs) => {
      const filters: never[] = [];
      const fixture = renderChart(component, inputs);
      const rendersBefore = renderedProps.length;
      expect(rendersBefore).toBeGreaterThan(0);

      fixture.componentRef.setInput('filters', filters);
      fixture.detectChanges();
      // A render after the change, with the new input rather than the props it first rendered.
      expect(renderedProps.length).toBeGreaterThan(rendersBefore);
      expect((renderedProps.at(-1) as { filters?: unknown }).filters).toBe(filters);

      fixture.destroy();
      expect(adapterCalls.at(-1)).toBe('destroy');
    },
  );

  it('renders the chart again when an input changes', async () => {
    const fixture = renderChart(LineChartComponent, { dataSet, dataOptions: lineOverYears });
    await vi.waitFor(() => expect(fixture.nativeElement.textContent).toContain('2009'));

    // `setInput` is the real Angular input change, so the component's `ngOnChanges` runs.
    fixture.componentRef.setInput('dataOptions', {
      category: [country],
      value: [quantity],
      breakBy: [],
    });
    fixture.detectChanges();

    await vi.waitFor(() => expect(fixture.nativeElement.textContent).toContain('Canada'));
  });

  it('unmounts the chart body when the component is destroyed', async () => {
    const fixture = renderChart(LineChartComponent, { dataSet, dataOptions: lineOverYears });
    const mountPoint: HTMLElement = fixture.componentInstance.preactRef.nativeElement;
    await vi.waitFor(() => expect(mountPoint.childElementCount).toBeGreaterThan(0));

    // Destroying the fixture runs the component's `ngOnDestroy`, as Angular does for a chart
    // that leaves the page; without it the preact tree and its context subscriptions stay.
    fixture.destroy();

    expect(mountPoint.childElementCount).toBe(0);
  });
});

/**
 * The two differences from the former `csdk-chart` path, both deliberate and both matching the
 * React and Vue wrappers of the same chart type. They hold for every typed chart component: each
 * reports the name its own React chart is declared with, and none of them carries the custom
 * context error message of `Chart`.
 */
describe('a typed chart component, unlike the generic chart it replaced', () => {
  it('reports the component name of its own chart type to tracking', async () => {
    const httpClient = httpClientStub();

    renderChart(
      LineChartComponent,
      { dataSet, dataOptions: lineOverYears },
      sisenseContextServiceStub(httpClient),
    );

    await vi.waitFor(() => expect(httpClient.post).toHaveBeenCalled());
    const [path, events] = httpClient.post.mock.calls[0] as [string, Record<string, unknown>[]];
    expect(path).toBe('api/activities/');
    // The former path reported `Chart`, the name of the generic component it went through.
    expect(events[0]).toMatchObject({
      action: 'sdkComponentInit',
      componentName: 'LineChart',
      packageName: 'sdk-ui-angular',
    });
  });

  it('reports the plain "no Sisense context" error outside a Sisense context', async () => {
    const withoutContext = {
      getApp: () => Promise.resolve(undefined),
      getApp$: () => of({}),
      getConfig: () => ({ showRuntimeErrors: true, appConfig: {} }),
      isInitialized: false,
    };

    const fixture = renderChart(
      LineChartComponent,
      { dataSet: 'Sample ECommerce', dataOptions: lineOverYears },
      withoutContext,
    );

    const message = await errorText(fixture.nativeElement);
    expect(message).toContain('Sisense context is not initialized');
    // `Chart` asked for a longer message naming itself; the typed charts ask for none.
    expect(message).not.toContain('Sisense context for Chart not found');
  });
});
