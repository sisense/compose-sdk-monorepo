import omit from 'lodash-es/omit';

import type { ChartProps, HighchartsOptions, TableProps } from '@/props';
import type { DistributiveOmit } from '@/shared/utils/utility-types/distributive-omit';
import type { ChartWidgetStyleOptions } from '@/types';

import type { ChartWidgetProps } from './types';

/**
 * What the chart host resolves before it renders the body: the values that depend on the app,
 * host state or hooks rather than on the widget props alone.
 *
 * It carries every interaction handler the body can call. They are the host's final handlers,
 * already combined with the caller's (highlight selection, accessibility description,
 * drilldown), so the host keeps memoising them.
 */
export interface ChartBodyHostState {
  /** The widget's data source, or the app's default when the widget sets none. */
  readonly dataSource: ChartWidgetProps['dataSource'];
  /** The widget's style options without `width` and `height`, which size the container. */
  readonly styleOptions: ChartWidgetStyleOptions;
  /** Counter the info button's refresh increments. */
  readonly refreshCounter: number;
  /** Set only for chart types with auto height when it is on. */
  readonly onHeightChange: ((height: number) => void) | undefined;
  readonly onDataPointClick: ChartWidgetProps['onDataPointClick'];
  readonly onDataPointContextMenu: ChartWidgetProps['onDataPointContextMenu'];
  readonly onDataPointsSelected: ChartWidgetProps['onDataPointsSelected'];
  readonly onBeforeRender: ChartWidgetProps['onBeforeRender'];
}

/**
 * Removes the container sizing (`width`, `height`) from chart widget style options.
 *
 * @param styleOptions - The widget's style options.
 * @returns The style options the chart body gets.
 */
export const withoutChartContainerSize = (
  styleOptions: ChartWidgetProps['styleOptions'],
): DistributiveOmit<ChartWidgetStyleOptions, 'width' | 'height'> =>
  omit(styleOptions, ['width', 'height']);

/**
 * Props of the chart body: the `Chart` contract plus `onHeightChange`. The `onHeightChange` prop
 * is read only by the table body.
 */
export type ChartBodyProps = ChartProps & Pick<TableProps, 'onHeightChange'>;

/**
 * Maps chart widget props and the host's resolved state to the props of the chart body.
 *
 * Today it passes every widget prop through, as the host always did; narrowing them is a
 * separate change.
 *
 * @param widgetProps - The widget props, with drilldown applied by the host.
 * @param hostState - The host's resolved state.
 * @returns The props of the chart body.
 */
export const toChartBodyProps = (
  widgetProps: ChartWidgetProps,
  hostState: ChartBodyHostState,
): ChartBodyProps => ({
  ...widgetProps,
  dataSet: hostState.dataSource,
  styleOptions: hostState.styleOptions,
  refreshCounter: hostState.refreshCounter,
  onHeightChange: hostState.onHeightChange,
  onDataPointClick: hostState.onDataPointClick,
  onDataPointContextMenu: hostState.onDataPointContextMenu,
  onDataPointsSelected: hostState.onDataPointsSelected,
  onBeforeRender: hostState.onBeforeRender,
});

const noop = () => {};
const passOptions = (options: HighchartsOptions) => options;

/**
 * Host state for rendering a chart body outside a host, for example in a preview: no drilldown,
 * no highlight selection, no accessibility description, no auto height, the first refresh, and
 * interaction handlers that do nothing, so no handler of the widget props is called.
 * `onDataReady` is a data transform, not an interaction, and stays a widget prop. The data source
 * is the widget's own; there is no app default to fall back to.
 *
 * @param widgetProps - The widget props the body is rendered for.
 * @returns The neutral host state for these props.
 */
export const neutralChartBodyHostState = (widgetProps: ChartWidgetProps): ChartBodyHostState => ({
  dataSource: widgetProps.dataSource,
  styleOptions: withoutChartContainerSize(widgetProps.styleOptions),
  refreshCounter: 0,
  onHeightChange: undefined,
  onDataPointClick: noop,
  onDataPointContextMenu: noop,
  onDataPointsSelected: noop,
  onBeforeRender: passOptions,
});
