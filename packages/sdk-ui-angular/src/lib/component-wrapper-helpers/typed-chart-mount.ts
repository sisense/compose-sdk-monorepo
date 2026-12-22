import type { ElementRef } from '@angular/core';
import { inject } from '@angular/core';
import type { Data } from '@sisense/sdk-data';
import type { ChartProps as ChartPropsPreact } from '@sisense/sdk-ui-preact';
import { type AnyComponentFunction, ComponentAdapter } from '@sisense/sdk-ui-preact/internal';

import { SisenseContextService } from '../services/sisense-context.service';
import { ThemeService } from '../services/theme.service';
import {
  createPluginContextConnector,
  createSisenseContextConnector,
  createThemeContextConnector,
} from './context-connectors';

/**
 * The part of an Angular `EventEmitter` a mount uses. Named structurally rather than as
 * `EventEmitter<T>`, so a component emitting its own data point type satisfies it.
 */
interface Emitter<T> {
  emit(value?: T): void;
}

/** A single-data-point event, as the typed chart components emit it. */
interface PointEvent {
  point: unknown;
  nativeEvent: unknown;
}

/** A multiple-data-point event, as the typed chart components emit it. */
interface PointsEvent {
  points: unknown;
  nativeEvent: unknown;
}

/**
 * The inputs and outputs a typed chart component declares, as the shared mount reads them.
 *
 * Everything but `dataOptions` is optional, because the chart types do not share one set: the
 * areamap and scattermap charts have no `beforeRender` input, the indicator chart emits no data
 * point event, and the KPI chart selects no data points. A member a component does not declare is
 * left out of the props, so its chart body sees the prop as absent, exactly as in the other
 * framework wrappers of the same chart type.
 */
export interface TypedChartHost {
  /** The element the chart body is rendered into, once the component's view exists. */
  preactRef?: ElementRef<HTMLDivElement>;
  dataSet?: ChartPropsPreact['dataSet'];
  dataOptions: unknown;
  filters?: ChartPropsPreact['filters'];
  highlights?: ChartPropsPreact['highlights'];
  styleOptions?: unknown;
  beforeRender?: (...args: never[]) => unknown;
  dataReady?: (data: Data) => Data;
  dataPointClick?: Emitter<PointEvent>;
  dataPointContextMenu?: Emitter<PointEvent>;
  dataPointsSelect?: Emitter<PointsEvent>;
}

/**
 * The props the shared mount gives a chart body: the inputs of its Angular component under the
 * prop names of the body, and one handler per event output the component declares.
 */
export interface TypedChartBodyProps {
  dataSet?: ChartPropsPreact['dataSet'];
  dataOptions: unknown;
  filters?: ChartPropsPreact['filters'];
  highlights?: ChartPropsPreact['highlights'];
  styleOptions?: unknown;
  onBeforeRender?: (...args: never[]) => unknown;
  onDataReady?: (data: Data) => Data;
  onDataPointClick?: (point: unknown, nativeEvent: unknown) => void;
  onDataPointContextMenu?: (point: unknown, nativeEvent: unknown) => void;
  onDataPointsSelected?: (points: unknown, nativeEvent: unknown) => void;
}

/** The chart body a typed chart component renders, and its lifetime. */
export interface TypedChartMount {
  /** Renders the chart body with the host's current inputs; a no-op before the view exists. */
  render(): void;
  /** Unmounts the chart body and releases the context subscriptions of its adapter. */
  destroy(): void;
}

/**
 * The props of a chart body, built from the inputs and outputs of its Angular component.
 *
 * Each event output becomes the `on*` prop of the chart body, and is left out when the component
 * declares no such output: an absent output means its chart type raises no such event.
 *
 * @param host - The typed chart component whose inputs and outputs are read.
 * @returns The props to render the chart body with.
 */
export const typedChartProps = (host: TypedChartHost): TypedChartBodyProps => ({
  dataSet: host.dataSet,
  dataOptions: host.dataOptions,
  filters: host.filters,
  highlights: host.highlights,
  styleOptions: host.styleOptions,
  onBeforeRender: host.beforeRender?.bind(host),
  onDataReady: host.dataReady?.bind(host),
  ...(host.dataPointClick && {
    onDataPointClick: (point: unknown, nativeEvent: unknown) =>
      host.dataPointClick?.emit({ point, nativeEvent }),
  }),
  ...(host.dataPointContextMenu && {
    onDataPointContextMenu: (point: unknown, nativeEvent: unknown) =>
      host.dataPointContextMenu?.emit({ point, nativeEvent }),
  }),
  ...(host.dataPointsSelect && {
    onDataPointsSelected: (points: unknown, nativeEvent: unknown) =>
      host.dataPointsSelect?.emit({ points, nativeEvent }),
  }),
});

/**
 * The shared mount of the typed chart components: it renders the chart body of one chart type,
 * the same component the other framework wrappers of that chart type render.
 *
 * A typed chart component is bound to its chart type at build time, so it renders its own body
 * instead of going through the generic `Chart`, which looks its chart type up in the widget
 * definition registry at run time.
 *
 * @param host - The typed chart component whose inputs, outputs and view element are read.
 * @param body - The chart body to render, a chart component of `@sisense/sdk-ui-preact`.
 * @param sisenseContextService - Sisense context service of the component.
 * @param themeService - Theme service of the component.
 * @returns The mount the component renders and destroys with its lifecycle hooks.
 */
export const createTypedChartMount = (
  host: TypedChartHost,
  body: AnyComponentFunction,
  sisenseContextService: SisenseContextService,
  themeService: ThemeService,
): TypedChartMount => {
  const adapter = new ComponentAdapter(body, [
    createPluginContextConnector(sisenseContextService),
    createSisenseContextConnector(sisenseContextService),
    createThemeContextConnector(themeService),
  ]);

  return {
    render: () => {
      const element = host.preactRef?.nativeElement;
      if (element) {
        adapter.render(element, typedChartProps(host));
      }
    },
    destroy: () => adapter.destroy(),
  };
};

/**
 * {@link createTypedChartMount} with the services taken from the injector, for a typed chart
 * component to build its mount in a field initializer and keep its constructor empty.
 *
 * @param host - The typed chart component whose inputs, outputs and view element are read.
 * @param body - The chart body to render, a chart component of `@sisense/sdk-ui-preact`.
 * @returns The mount the component renders and destroys with its lifecycle hooks.
 */
export const injectTypedChartMount = (
  host: TypedChartHost,
  body: AnyComponentFunction,
): TypedChartMount =>
  createTypedChartMount(host, body, inject(SisenseContextService), inject(ThemeService));
