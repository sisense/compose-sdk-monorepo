/* eslint-disable sonarjs/no-identical-functions */
import type {
  ChartWidgetProps as ChartWidgetPropsPreact,
  PivotTableWidgetProps as PivotTableWidgetPropsPreact,
  TextWidgetProps as TextWidgetPropsPreact,
  WidgetProps as WidgetPropsPreact,
} from '@sisense/sdk-ui-preact';
import type { SoftUnion } from '@sisense/sdk-ui-preact/internal';

import type {
  ChartWidgetProps,
  PivotTableWidgetProps,
  TextWidgetProps,
  WidgetProps,
} from '../components/widgets';
import type {
  Arguments,
  ChartDataPointClickEvent,
  ChartDataPointContextMenuEvent,
  ChartDataPointsEvent,
  WidgetDataPointClickEvent,
  WidgetDataPointClickEventHandler,
  WidgetDataPointContextMenuEvent,
} from '../types';

type SoftWidgetPropsPreact = SoftUnion<WidgetPropsPreact>;

/**
 * A preact data point handler that accepts the point and native event of any of the given Angular
 * events. The preact widget props type their handlers as a union of per-widget handlers, which
 * cannot be called directly with the point of an Angular event union.
 */
type PreactDataPointHandler<Event extends { point: unknown; nativeEvent: MouseEvent }> = (
  point: Event['point'],
  nativeEvent: Event['nativeEvent'],
) => void;

/**
 * A preact data points handler that accepts the points and native event of any of the given
 * Angular events. See {@link PreactDataPointHandler}.
 */
type PreactDataPointsHandler<Event extends { points: unknown; nativeEvent: MouseEvent }> = (
  points: Event['points'],
  nativeEvent: Event['nativeEvent'],
) => void;

/**
 * Converts Angular widget props into preact widget props.
 *
 * Renames the `beforeRender`, `dataReady` and `beforeMenuOpen` callbacks to their `on*`
 * counterparts, and adapts the data point handlers: the Angular handlers take a single event
 * object (`{ point, nativeEvent }` or `{ points, nativeEvent }`), the preact ones take the point(s)
 * and the native event as separate arguments.
 *
 * @param angularProps - The props of an Angular widget component.
 * @returns The equivalent preact widget props. A data point handler is `undefined` when the
 *   Angular props do not provide it.
 */
export function toPreactWidgetProps(angularProps: WidgetProps): WidgetPropsPreact {
  const {
    beforeRender,
    dataReady,
    beforeMenuOpen,
    dataPointClick,
    dataPointContextMenu,
    dataPointsSelect,
    ...commonWidgetProps
  } = angularProps;
  return {
    ...commonWidgetProps,
    onBeforeRender: beforeRender,
    onDataReady: dataReady,
    onBeforeMenuOpen: beforeMenuOpen,
    onDataPointClick: dataPointClick
      ? (...[point, nativeEvent]: Arguments<SoftWidgetPropsPreact['onDataPointClick']>) =>
          dataPointClick({
            point,
            nativeEvent,
          } as WidgetDataPointClickEvent)
      : undefined,
    onDataPointContextMenu: dataPointContextMenu
      ? (...[point, nativeEvent]: Arguments<SoftWidgetPropsPreact['onDataPointContextMenu']>) =>
          (dataPointContextMenu as WidgetDataPointClickEventHandler)({
            point,
            nativeEvent,
          } as WidgetDataPointContextMenuEvent)
      : undefined,
    onDataPointsSelected: dataPointsSelect
      ? (...[points, nativeEvent]: Arguments<SoftWidgetPropsPreact['onDataPointsSelected']>) =>
          dataPointsSelect({ points, nativeEvent } as ChartDataPointsEvent)
      : undefined,
  } as WidgetPropsPreact;
}

/**
 * Converts preact widget props into Angular widget props. The inverse of
 * {@link toPreactWidgetProps}: the `on*` callbacks are renamed back, and the data point handlers
 * are adapted to take a single event object.
 *
 * @param preactProps - The props of a preact widget component.
 * @returns The equivalent Angular widget props. A data point handler is `undefined` when the
 *   preact props do not provide it.
 */
export function toWidgetProps(preactProps: WidgetPropsPreact): WidgetProps {
  const {
    onBeforeRender,
    onDataReady,
    onBeforeMenuOpen,
    onDataPointClick,
    onDataPointContextMenu,
    onDataPointsSelected,
    ...commonWidgetProps
  } = preactProps as SoftWidgetPropsPreact;
  return {
    ...commonWidgetProps,
    beforeRender: onBeforeRender,
    dataReady: onDataReady,
    beforeMenuOpen: onBeforeMenuOpen,
    dataPointClick: onDataPointClick
      ? ({ point, nativeEvent }: ChartDataPointClickEvent) =>
          (onDataPointClick as PreactDataPointHandler<ChartDataPointClickEvent>)(point, nativeEvent)
      : undefined,
    dataPointContextMenu: onDataPointContextMenu
      ? ({ point, nativeEvent }: ChartDataPointContextMenuEvent) =>
          (onDataPointContextMenu as PreactDataPointHandler<ChartDataPointContextMenuEvent>)(
            point,
            nativeEvent,
          )
      : undefined,
    dataPointsSelect: onDataPointsSelected
      ? ({ points, nativeEvent }: ChartDataPointsEvent) =>
          (onDataPointsSelected as PreactDataPointsHandler<ChartDataPointsEvent>)(
            points,
            nativeEvent,
          )
      : undefined,
  } as WidgetProps;
}

/**
 * Converts preact `ChartWidget` props into the props of the Angular `ChartWidget` component,
 * renaming the `onBeforeRender` and `onDataReady` callbacks to `beforeRender` and `dataReady`.
 *
 * @param preactProps - The props of the preact `ChartWidget` component.
 * @returns The equivalent props for the Angular `ChartWidget` component.
 */
export function toChartWidgetProps(preactProps: ChartWidgetPropsPreact): ChartWidgetProps {
  const { onBeforeRender, onDataReady, ...rest } = preactProps;

  return {
    ...rest,
    beforeRender: onBeforeRender,
    dataReady: onDataReady,
  };
}

/**
 * Converts preact `PivotTableWidget` props into the props of the Angular `PivotTableWidget`
 * component. The two shapes are identical, so this returns a shallow copy.
 *
 * @param preactProps - The props of the preact `PivotTableWidget` component.
 * @returns A shallow copy of `preactProps`, typed as the Angular `PivotTableWidget` props.
 */
export function toPivotTableWidgetProps(
  preactProps: PivotTableWidgetPropsPreact,
): PivotTableWidgetProps {
  const { ...rest } = preactProps;

  return {
    ...rest,
  };
}

/**
 * Converts preact `TextWidget` props into the props of the Angular `TextWidget` component. The two
 * shapes are identical, so this returns a shallow copy.
 *
 * @param preactProps - The props of the preact `TextWidget` component.
 * @returns A shallow copy of `preactProps`, typed as the Angular `TextWidget` props.
 */
export function toTextWidgetProps(preactProps: TextWidgetPropsPreact): TextWidgetProps {
  const { ...rest } = preactProps;

  return {
    ...rest,
  };
}
