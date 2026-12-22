import omit from 'lodash-es/omit';

import type { PivotTableProps } from '@/props';
import type { PivotTableWidgetStyleOptions } from '@/types';

import type { PivotTableWidgetProps } from './types';

/**
 * The widget props the pivot body reads. The cell formatters and scripts are display data, not
 * interaction, so they stay widget props; so do the cell events, which only report to the host app.
 */
export type PivotBodyWidgetProps = Pick<
  PivotTableWidgetProps,
  | 'dataOptions'
  | 'filters'
  | 'highlights'
  | 'onDataCellFormat'
  | 'onHeaderCellFormat'
  | 'htmlSanitizer'
  | 'widgetFilters'
  | 'allowHeaderFilters'
  | 'onFiltersChange'
  | 'lockedFilters'
  | 'pivotScripts'
  | 'onPivotCellClick'
  | 'onPivotCellEnter'
  | 'onPivotCellLeave'
>;

/**
 * What the pivot host resolves before it renders the body: the values that depend on the app,
 * host state or hooks rather than on the widget props alone, and every interaction handler the
 * body can call (with drilldown applied by the host).
 */
export interface PivotBodyHostState {
  /** The widget's data source, or the app's default when the widget sets none. */
  readonly dataSource: PivotTableWidgetProps['dataSource'];
  /** The widget's style options without `width` and `height`, which size the container. */
  readonly styleOptions: PivotTableProps['styleOptions'];
  /** Counter the info button's refresh increments. */
  readonly refreshCounter: number;
  /** Set only when auto height is on. */
  readonly onHeightChange: ((height: number) => void) | undefined;
  readonly onDataPointClick: PivotTableWidgetProps['onDataPointClick'];
  readonly onDataPointContextMenu: PivotTableWidgetProps['onDataPointContextMenu'];
  /** Called once the body shows the result of a query. */
  readonly onReady: PivotTableWidgetProps['onReady'];
}

/**
 * Removes the container sizing (`width`, `height`) from pivot widget style options.
 *
 * @param styleOptions - The widget's style options.
 * @returns The style options the pivot body gets.
 */
export const withoutPivotContainerSize = (
  styleOptions: PivotTableWidgetProps['styleOptions'],
): Omit<PivotTableWidgetStyleOptions, 'width' | 'height'> =>
  omit(styleOptions, ['width', 'height']);

/**
 * Maps pivot widget props and the host's resolved state to the props of the pivot body.
 *
 * @param widgetProps - The widget props, with drilldown applied by the host.
 * @param hostState - The host's resolved state.
 * @returns The props of the pivot body.
 */
export const toPivotBodyProps = (
  widgetProps: PivotBodyWidgetProps,
  hostState: PivotBodyHostState,
): PivotTableProps => ({
  dataSet: hostState.dataSource,
  dataOptions: widgetProps.dataOptions,
  styleOptions: hostState.styleOptions,
  filters: widgetProps.filters,
  highlights: widgetProps.highlights,
  refreshCounter: hostState.refreshCounter,
  onHeightChange: hostState.onHeightChange,
  onDataPointClick: hostState.onDataPointClick,
  onDataPointContextMenu: hostState.onDataPointContextMenu,
  onReady: hostState.onReady,
  onDataCellFormat: widgetProps.onDataCellFormat,
  onHeaderCellFormat: widgetProps.onHeaderCellFormat,
  htmlSanitizer: widgetProps.htmlSanitizer,
  widgetFilters: widgetProps.widgetFilters,
  allowHeaderFilters: widgetProps.allowHeaderFilters,
  onFiltersChange: widgetProps.onFiltersChange,
  lockedFilters: widgetProps.lockedFilters,
  pivotScripts: widgetProps.pivotScripts,
  onPivotCellClick: widgetProps.onPivotCellClick,
  onPivotCellEnter: widgetProps.onPivotCellEnter,
  onPivotCellLeave: widgetProps.onPivotCellLeave,
});

const noop = () => {};

/**
 * Host state for rendering a pivot body outside a host, for example in a preview: no drilldown,
 * no auto height, the first refresh, no readiness callback, and interaction handlers that do
 * nothing, so no handler of the widget props is called. The data source is the widget's own;
 * there is no app default to fall back to.
 *
 * @param widgetProps - The widget props the body is rendered for.
 * @returns The neutral host state for these props.
 */
export const neutralPivotBodyHostState = (
  widgetProps: Pick<PivotTableWidgetProps, 'dataSource' | 'styleOptions'>,
): PivotBodyHostState => ({
  dataSource: widgetProps.dataSource,
  styleOptions: withoutPivotContainerSize(widgetProps.styleOptions),
  refreshCounter: 0,
  onHeightChange: undefined,
  onDataPointClick: noop,
  onDataPointContextMenu: noop,
  onReady: undefined,
});
