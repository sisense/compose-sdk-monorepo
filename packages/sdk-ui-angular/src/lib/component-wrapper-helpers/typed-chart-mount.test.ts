/** @vitest-environment jsdom */
import type { Data } from '@sisense/sdk-data';
import { of } from 'rxjs';
import type { Mocked } from 'vitest';

import type { SisenseContextService } from '../services/sisense-context.service';
import type { ThemeService } from '../services/theme.service';
import {
  createTypedChartMount,
  type TypedChartBodyProps,
  type TypedChartHost,
  typedChartProps,
} from './typed-chart-mount';

/** The props each render of {@link ChartBodyProbe} was given, oldest first. */
let rendered: TypedChartBodyProps[] = [];

/** Stands in for a chart body of `@sisense/sdk-ui-preact`: records its props and renders a mark. */
const ChartBodyProbe = (props: TypedChartBodyProps) => {
  rendered.push(props);
  return 'chart body' as never;
};

/** A Sisense context service, as a wrapper gives one before the Sisense app has loaded. */
const sisenseContextServiceStub = () =>
  ({
    getApp$: () => of({}),
    getConfig: () => ({ showRuntimeErrors: false, appConfig: {} }),
    isInitialized: true,
  } as unknown as Mocked<SisenseContextService>);

/** A theme service with settings, as a mounted chart needs one. */
const themeServiceStub = () => ({ themeSettings$: of({}) } as unknown as Mocked<ThemeService>);

/** A typed chart component, as the shared mount reads it: its view element and its inputs. */
const hostWithView = (host: Omit<TypedChartHost, 'preactRef'>): TypedChartHost => ({
  ...host,
  preactRef: { nativeElement: document.createElement('div') },
});

const mountOf = (host: TypedChartHost) =>
  createTypedChartMount(host, ChartBodyProbe, sisenseContextServiceStub(), themeServiceStub());

beforeEach(() => {
  rendered = [];
});

describe('typedChartProps', () => {
  it('gives the chart body the inputs of its component under the prop names of the body', () => {
    const dataReady = (data: Data) => data;
    const beforeRender = (options: never) => options;
    const host = {
      dataSet: 'Sample ECommerce',
      dataOptions: { category: [], value: [] },
      filters: [],
      highlights: [],
      styleOptions: { legend: { enabled: false } },
      beforeRender,
      dataReady,
    };

    const props = typedChartProps(host);

    expect(props.dataSet).toBe('Sample ECommerce');
    expect(props.dataOptions).toBe(host.dataOptions);
    expect(props.filters).toBe(host.filters);
    expect(props.highlights).toBe(host.highlights);
    expect(props.styleOptions).toBe(host.styleOptions);
    expect(typeof props.onBeforeRender).toBe('function');
    expect(typeof props.onDataReady).toBe('function');
  });

  it('emits the output of the component for each data point event of its chart body', () => {
    const emitted: Record<string, unknown>[] = [];
    const point = { value: 1 };
    const nativeEvent = new MouseEvent('click');
    const props = typedChartProps({
      dataOptions: {},
      dataPointClick: { emit: (event) => emitted.push({ click: event }) },
      dataPointContextMenu: { emit: (event) => emitted.push({ contextMenu: event }) },
      dataPointsSelect: { emit: (event) => emitted.push({ select: event }) },
    });

    props.onDataPointClick?.(point, nativeEvent);
    props.onDataPointContextMenu?.(point, nativeEvent);
    props.onDataPointsSelected?.([point], nativeEvent);

    expect(emitted).toEqual([
      { click: { point, nativeEvent } },
      { contextMenu: { point, nativeEvent } },
      { select: { points: [point], nativeEvent } },
    ]);
  });

  it('leaves out the prop of an event its component does not declare', () => {
    // The chart types differ: the indicator chart emits no data point event, the areamap and
    // scattermap charts only a click, and the KPI chart selects no data points.
    const props = typedChartProps({
      dataOptions: {},
      dataPointClick: { emit: () => undefined },
    });

    expect('onDataPointClick' in props).toBe(true);
    expect('onDataPointContextMenu' in props).toBe(false);
    expect('onDataPointsSelected' in props).toBe(false);
  });
});

describe('createTypedChartMount', () => {
  it('renders nothing before the view of its component exists', async () => {
    const mount = mountOf({ dataOptions: {} });

    mount.render();

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(rendered).toEqual([]);
  });

  it('renders the chart body of its component into the view element', async () => {
    const host = hostWithView({ dataOptions: { category: [] } });

    mountOf(host).render();

    await vi.waitFor(() => expect(host.preactRef?.nativeElement.textContent).toBe('chart body'));
    expect(rendered).toHaveLength(1);
    expect(rendered[0].dataOptions).toBe(host.dataOptions);
  });

  it('renders the chart body again with the inputs the component holds now', async () => {
    const host = hostWithView({ dataOptions: { category: [] } });
    const mount = mountOf(host);

    mount.render();
    await vi.waitFor(() => expect(rendered).toHaveLength(1));
    host.dataSet = 'Sample ECommerce';
    mount.render();

    await vi.waitFor(() => expect(rendered).toHaveLength(2));
    expect(rendered[0].dataSet).toBeUndefined();
    expect(rendered[1].dataSet).toBe('Sample ECommerce');
  });

  it('unmounts the chart body on destroy', async () => {
    const host = hostWithView({ dataOptions: {} });
    const mount = mountOf(host);

    mount.render();
    await vi.waitFor(() => expect(host.preactRef?.nativeElement.textContent).toBe('chart body'));
    mount.destroy();

    expect(host.preactRef?.nativeElement.textContent).toBe('');
  });
});
