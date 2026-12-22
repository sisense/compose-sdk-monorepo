import type { DataSource } from '@sisense/sdk-data';

import { isChipsControl } from '@/domains/widgets/components/filter-widget/chips-control';
import { getFilterWidgetDimensions } from '@/domains/widgets/components/filter-widget/filter-widget-dimensions.js';
import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { abilitiesOf, type WidgetMetadataLookup } from '@/domains/widgets/widget-identity';
import type { ContextfulTransformer } from '@/shared/utils/utility-types/transformer';

import type { DashboardConfig, WidgetsPanelCell, WidgetsPanelColumnLayout } from './types.js';

/**
 * Builds a CSS border value.
 *
 * @param color - The border color.
 * @param width - The border width in pixels.
 * @returns The CSS value, such as `1px solid #000`.
 */
export const getDividerStyle = (color: string, width: number) => `${width}px solid ${color}`;

// Emit the `toolbar.visible` deprecation notice at most once per session, so consumers get a
// migration signal without flooding the console on every render (see the deprecation policy in
// CONTRIBUTING.md).
let hasWarnedToolbarVisibleDeprecated = false;

const warnToolbarVisibleDeprecated = (): void => {
  if (hasWarnedToolbarVisibleDeprecated) {
    return;
  }
  hasWarnedToolbarVisibleDeprecated = true;
  console.warn(
    '`DashboardConfig.toolbar` is deprecated and will be removed in a future major version. ' +
      'Use `DashboardConfig.header.visible` instead.',
  );
};

/**
 * Resolves whether the dashboard header is visible from a dashboard config.
 *
 * The header is visible unless explicitly disabled. `header.visible` takes precedence; the
 * deprecated `toolbar.visible` is honored as a fallback for backward compatibility (and emits a
 * one-time deprecation warning when it is the value in effect).
 *
 * @param config - The dashboard config to resolve header visibility from.
 * @returns Whether the dashboard header should be rendered.
 */
export const isDashboardHeaderVisible = (config?: DashboardConfig): boolean => {
  const headerVisible = config?.header?.visible;
  if (headerVisible !== undefined) {
    return headerVisible !== false;
  }
  // `toolbar.visible` is deprecated in favor of `header.visible`; keep honoring it as a fallback
  // until it is removed.
  const toolbarVisible = config?.toolbar?.visible;
  if (toolbarVisible !== undefined) {
    warnToolbarVisibleDeprecated();
  }
  return toolbarVisible !== false;
};

/**
 * Gets the default layout for a set of widgets.
 *
 * Widgets are laid out in a single column vertically.
 *
 * @param widgets - The widgets to create a layout for.
 * @returns The default layout for the widgets.
 */
export const getDefaultWidgetsPanelLayout = (widgets: WidgetProps[]): WidgetsPanelColumnLayout => {
  return {
    columns: [
      {
        widthPercentage: 100,
        rows: widgets.map((widget) => ({
          cells: [{ widthPercentage: 100, widgetId: widget.id }],
        })),
      },
    ],
  };
};

/**
 * Contextful transformer that returns a copy of the layout with a new full-width row holding
 * `widgetId` appended to the end of the first column (a column is created if the layout has none).
 *
 * @param widgetId - The id of the widget to append.
 * @returns A transformer over a widgets-panel layout.
 */
export const withWidgetAppendedToPanelLayout: ContextfulTransformer<
  WidgetsPanelColumnLayout,
  string
> = (widgetId) => (layout) => {
  const newRow = {
    cells: [{ widthPercentage: 100, widgetId }],
  };
  if (layout.columns.length === 0) {
    return { columns: [{ widthPercentage: 100, rows: [newRow] }] };
  }
  return {
    ...layout,
    columns: layout.columns.map((column, index) =>
      index === 0 ? { ...column, rows: [...column.rows, newRow] } : column,
    ),
  };
};

/** Context of {@link withResolvedWidgetDataSource}. */
export type ResolvedWidgetDataSourceContext = {
  /** Ordered fallback data sources; the first defined one is used. */
  readonly fallbackDataSources: readonly (DataSource | undefined)[];
  /** Registry that resolves plugin abilities. */
  readonly registry: WidgetMetadataLookup;
};

/**
 * The size of a layout cell, as the layout stores it. A cell with none of these takes the
 * generic widget sizes when the layout is saved.
 */
export type WidgetsPanelCellSize = Partial<
  Pick<WidgetsPanelCell, 'height' | 'minHeight' | 'maxHeight' | 'minWidth' | 'maxWidth'>
>;

/**
 * Returns a transformer that gives a layout a new full-width row holding `widgetId` at the start
 * of its first column (a column is created if the layout has none).
 *
 * @param widgetId - The id of the widget to put first.
 * @param size - The size of the new cell; left out, the cell takes the generic widget sizes.
 * @returns A transformer over a widgets-panel layout.
 */
export const withWidgetPrependedToPanelLayout =
  (widgetId: string, size: WidgetsPanelCellSize = {}) =>
  (layout: WidgetsPanelColumnLayout): WidgetsPanelColumnLayout => {
    const newRow = {
      cells: [{ widthPercentage: 100, widgetId, ...size }],
    };
    if (layout.columns.length === 0) {
      return { columns: [{ widthPercentage: 100, rows: [newRow] }] };
    }
    return {
      ...layout,
      columns: layout.columns.map((column, index) =>
        index === 0 ? { ...column, rows: [newRow, ...column.rows] } : column,
      ),
    };
  };

/**
 * Contextful transformer that resolves the data source for a widget being added to a dashboard.
 *
 * Keeps the widget's own `dataSource` when present; otherwise fills it from the first defined
 * fallback (for example the dashboard default, then the app default). Widgets whose abilities declare
 * `data: 'none'` (text, narrative, the tabber, static plugins) carry no data source and are
 * returned unchanged.
 *
 * @param context - The fallback data sources and the registry that resolves plugin abilities.
 * @returns A transformer over a widget that resolves its `dataSource`.
 */
export const withResolvedWidgetDataSource: ContextfulTransformer<
  WidgetProps,
  ResolvedWidgetDataSourceContext
> = (context) => (widget) => {
  const { fallbackDataSources, registry } = context;
  if (abilitiesOf(widget, registry).data === 'none') {
    return widget;
  }
  // Every widget type with data has a `dataSource` field; the union does not express it.
  if ('dataSource' in widget && widget.dataSource) {
    return widget;
  }
  const fallbackDataSource = fallbackDataSources.find(Boolean);
  return fallbackDataSource ? { ...widget, dataSource: fallbackDataSource } : widget;
};

/**
 * Reads the user's auto-height switch (`styleOptions.isAutoHeight`) from a widget.
 *
 * @param widgetProps - The widget props to read.
 * @returns True when the widget's style options switch auto height on.
 */
const isAutoHeightSwitchedOn = (widgetProps: WidgetProps): boolean => {
  const styleOptions: unknown = widgetProps.styleOptions;
  return (
    typeof styleOptions === 'object' &&
    styleOptions !== null &&
    'isAutoHeight' in styleOptions &&
    !!styleOptions.isAutoHeight
  );
};

/**
 * Checks whether a widget has auto height: its abilities offer it (`layout.autoHeight`) and the
 * user switched it on (`styleOptions.isAutoHeight`). For a filter widget the control must also be
 * drawn as chips — Time Frame chips or value chips — the controls that size themselves.
 *
 * @param widgetProps - The widget props to read.
 * @param registry - Registry that resolves plugin abilities.
 * @returns True when the widget supports auto height and has it enabled.
 */
const isAutoHeightEnabled = (widgetProps: WidgetProps, registry: WidgetMetadataLookup): boolean =>
  abilitiesOf(widgetProps, registry).layout.autoHeight &&
  isAutoHeightSwitchedOn(widgetProps) &&
  // A dashboard sizes a filter widget only for chips — its first dimension's control, as the
  // widget's top-level props mirror it. `FilterWidget` follows whatever flag it is given, so the
  // rule lives here: a stray flag on any other filter widget is ignored.
  (!isFilterWidgetProps(widgetProps) || isChipsControl(getFilterWidgetDimensions(widgetProps)[0]));

/**
 * With optionally disabled auto height.
 *
 * @param widgetProps - The widget props to disable the auto height for.
 * @param shouldDisable - Whether to disable the auto height.
 * @param registry - Registry that resolves plugin abilities.
 * @returns The widget props with the auto height disabled if applicable.
 */
export const withOptionallyDisabledAutoHeight = (
  widgetProps: WidgetProps,
  shouldDisable: boolean,
  registry: WidgetMetadataLookup,
): WidgetProps => {
  /* Every widget that has the flag on loses it, whether or not this dashboard sizes it: a filter
     widget sizes itself from the flag alone, so leaving it on in a fixed-height row lets the
     widget take a height its row does not give it. */
  if (
    shouldDisable &&
    abilitiesOf(widgetProps, registry).layout.autoHeight &&
    isAutoHeightSwitchedOn(widgetProps)
  ) {
    // `WidgetProps` is a union whose `styleOptions` differ per member: the spread is structurally
    // valid for every widget that offers auto height, but the union cannot express that.
    return {
      ...widgetProps,
      styleOptions: { ...widgetProps.styleOptions, isAutoHeight: false },
    } as WidgetProps;
  }
  return widgetProps;
};

/**
 * Checks if all widgets have auto height and supports dynamic height.
 *
 * @param widgetProps - The widget props to check for auto height.
 * @param registry - Registry that resolves plugin abilities.
 * @returns True if all widgets have auto height, false otherwise.
 */
export const checkForAutoHeight = (
  widgetProps: WidgetProps[],
  registry: WidgetMetadataLookup,
): boolean => {
  return widgetProps.every((widget) => isAutoHeightEnabled(widget, registry));
};
