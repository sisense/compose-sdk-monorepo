import flow from 'lodash-es/flow';

import type {
  OnWidgetUpdate,
  WidgetPropsUpdate,
} from '@/domains/dashboarding/persistence/update-types';
import type { Navigator, TableStyleOptions } from '@/types';

import type { LooseWidgetDelta, WidgetPersistenceStrategy, WidgetPropsOfFamily } from './types';

type ChartWidgetProps = WidgetPropsOfFamily<'chart'>;

/** `styleOptions.columns` of a table chart, reused from {@link TableStyleOptions}. */
type TableColumns = NonNullable<TableStyleOptions['columns']>;

/**
 * Reads `styleOptions.navigator` of a chart widget. Only some chart style options declare it, so
 * it is read through an `in` check rather than a cast.
 *
 * @param widget - The chart widget props.
 * @returns The navigator options, or `undefined` when the widget has none.
 */
const navigatorOf = (widget: ChartWidgetProps): Navigator | undefined =>
  widget.styleOptions && 'navigator' in widget.styleOptions
    ? widget.styleOptions.navigator
    : undefined;

/**
 * Reads `styleOptions.columns` of a table chart widget eligible for column-width persistence:
 * `chartType` is `table`, `columns.resizable !== false` (defaults to `true`), and not
 * `columns.width: 'auto'`, where columns always take an even share of the table width and
 * resizing is disabled (Fusion parity).
 *
 * @param widget - The chart widget props.
 * @returns The column options (empty when not set), or `undefined` for any other chart widget.
 */
const resizableTableColumnsOf = (widget: ChartWidgetProps): TableColumns | undefined => {
  if (widget.chartType !== 'table' || !widget.styleOptions) return undefined;
  const columns: TableColumns =
    ('columns' in widget.styleOptions ? widget.styleOptions.columns : undefined) ?? {};
  return columns.resizable !== false && columns.width !== 'auto' ? columns : undefined;
};

/**
 * Sets the `navigator` or `columns` key of a chart widget's `styleOptions`, keeping the others.
 *
 * @param widget - The chart widget props.
 * @param option - The key to set, with its value.
 * @returns The widget with the key set.
 */
const withStyleOption = (
  widget: ChartWidgetProps,
  option: { readonly navigator: Navigator } | { readonly columns: TableColumns },
): ChartWidgetProps => {
  // Built as a separate value: the spread of the style-options union with a key that only some
  // members declare is not an excess-property error once it is not a fresh literal.
  const styleOptions = { ...widget.styleOptions, ...option };
  return { ...widget, styleOptions };
};

/**
 * Wires `styleOptions.navigator.onScrollerChange` to emit the scroller location.
 *
 * @param emit - Emits a persistable update.
 * @returns A transformer of chart widget props.
 */
const withNavigatorScrollerPersistence =
  (emit: OnWidgetUpdate) =>
  (widget: ChartWidgetProps): ChartWidgetProps => {
    const navigator = navigatorOf(widget);
    if (!navigator) return widget;
    const incomingOnScrollerChange = navigator.onScrollerChange;
    return withStyleOption(widget, {
      navigator: {
        ...navigator,
        onScrollerChange: (min: number, max: number) => {
          emit({ styleOptions: { navigator: { scrollerLocation: { min, max } } } });
          incomingOnScrollerChange?.(min, max);
        },
      },
    });
  };

/**
 * Wires `styleOptions.columns.onColumnsResize` of a resizable table to emit the column widths.
 *
 * @param emit - Emits a persistable update.
 * @returns A transformer of chart widget props.
 */
const withTableColumnWidthsPersistence =
  (emit: OnWidgetUpdate) =>
  (widget: ChartWidgetProps): ChartWidgetProps => {
    const columns = resizableTableColumnsOf(widget);
    if (!columns) return widget;
    const incomingOnColumnsResize = columns.onColumnsResize;
    return withStyleOption(widget, {
      columns: {
        ...columns,
        onColumnsResize: (widths: number[]) => {
          emit({ styleOptions: { columns: { widths } } });
          incomingOnColumnsResize?.(widths);
        },
      },
    });
  };

/**
 * Applies the navigator scroller location from `update` to a chart widget that has a navigator.
 *
 * @param update - The emitted update.
 * @returns A transformer of chart widget props.
 */
const withNavigatorScrollerLocation =
  (update: WidgetPropsUpdate) =>
  (widget: ChartWidgetProps): ChartWidgetProps => {
    const scrollerLocation = update.styleOptions?.navigator?.scrollerLocation;
    const navigator = navigatorOf(widget);
    if (!scrollerLocation || !navigator) return widget;
    return withStyleOption(widget, { navigator: { ...navigator, scrollerLocation } });
  };

/**
 * Applies the column widths from `update` to a resizable table chart widget.
 *
 * @param update - The emitted update.
 * @returns A transformer of chart widget props.
 */
const withTableColumnWidths =
  (update: WidgetPropsUpdate) =>
  (widget: ChartWidgetProps): ChartWidgetProps => {
    const widths = update.styleOptions?.columns?.widths;
    const columns = resizableTableColumnsOf(widget);
    if (!widths || !columns) return widget;
    return withStyleOption(widget, { columns: { ...columns, widths: [...widths] } });
  };

/**
 * Picks the fields of a widget delta that chart widgets persist: the navigator scroller location
 * and the table column widths. Everything else a chart delta carries (the rest of `styleOptions`,
 * data options, drilldown) is local state.
 *
 * @param delta - The widget delta.
 * @returns The persistable update, or `undefined` when the delta carries neither field.
 */
const persistableChartFields = (delta: LooseWidgetDelta): WidgetPropsUpdate | undefined => {
  const scrollerLocation = delta.styleOptions?.navigator?.scrollerLocation;
  const widths = delta.styleOptions?.columns?.widths;
  if (!scrollerLocation && !widths) return undefined;
  return {
    styleOptions: {
      ...(scrollerLocation && { navigator: { scrollerLocation } }),
      ...(widths && { columns: { widths } }),
    },
  };
};

/**
 * Persistence of chart widgets. Two independent parts, decided by props:
 *
 * - the navigator scroller location, when `styleOptions.navigator` exists;
 * - the column widths, when the chart type is `table` and its columns are resizable.
 *
 * A widget that meets both gets both handlers; each part chains to its own incoming callback, so
 * neither overwrites the other.
 */
export const chartPersistenceStrategy: WidgetPersistenceStrategy<ChartWidgetProps> = {
  wire: (widget, emit) =>
    flow(withNavigatorScrollerPersistence(emit), withTableColumnWidthsPersistence(emit))(widget),
  persistable: persistableChartFields,
  apply: (widget, update) =>
    flow(withNavigatorScrollerLocation(update), withTableColumnWidths(update))(widget),
};
