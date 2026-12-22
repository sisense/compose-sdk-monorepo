import type { DataSource, Filter } from '@sisense/sdk-data';
import {
  convertJaqlDataSource,
  getDataSourceName,
  isIncludeAllMembersFilter,
} from '@sisense/sdk-data';

import { planFilterConversion } from '@/domains/dashboarding/convert-filter-to-widget/plan-filter-conversion.js';
import { plannedWidgetToProps } from '@/domains/dashboarding/convert-filter-to-widget/planned-widget-to-props.js';
import { toRawDashboardFilter } from '@/domains/dashboarding/convert-filter-to-widget/to-raw-dashboard-filter.js';
import type {
  SpecificWidgetOptions,
  WidgetsOptions,
  WidgetsPanelLayout,
} from '@/domains/dashboarding/dashboard-model/types.js';
import { getFilterWidgetDimensions } from '@/domains/widgets/components/filter-widget/filter-widget-dimensions.js';
import type {
  FilterWidgetDimension,
  FilterWidgetProps,
} from '@/domains/widgets/components/filter-widget/types';
import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import {
  claimFilterWidgetFilters,
  isClaimedElsewhereBy,
  resolveFilterWidgetDimensionFilters,
} from './filter-widget-connector.js';

/** The style key that marks a filter widget a selection created. */
export const CREATED_BY_CROSS_FILTERING_STYLE_KEY = 'createdByCrossFiltering';

/** A filter widget a selection adds, with the options it is saved with. */
export type SelectionFilterWidgetCreate = {
  kind: 'create';
  widget: WidgetProps;
  widgetOptions: SpecificWidgetOptions;
};

/** Dimensions a selection adds to the filter widget it created before. */
export type SelectionFilterWidgetUpdate = {
  kind: 'update';
  widgetId: string;
  delta: Partial<FilterWidgetProps>;
};

/** What a selection does to the dashboard's filter widgets. */
export type SelectionFilterWidgetChange = SelectionFilterWidgetCreate | SelectionFilterWidgetUpdate;

type FilterWidget = Extract<WidgetProps, { widgetType: 'filter' }>;

type NewDimension = {
  dimension: FilterWidgetDimension;
  dimensionFilters: Filter[];
  dataSource: DataSource | undefined;
  /** The new widget's own setting, as *Add to dashboard* makes it: no title bar in view mode. */
  showTitleInViewMode: boolean | undefined;
};

/**
 * The ids of the widgets in a layout, in reading order: column by column, row by row.
 *
 * @param layout - The layout.
 * @returns The widget ids.
 */
const widgetIdsOf = (layout: WidgetsPanelLayout): string[] =>
  (layout.columns ?? []).flatMap((column) =>
    (column.rows ?? []).flatMap((row) => (row.cells ?? []).map((cell) => cell.widgetId)),
  );

const dataSourceKey = (dataSource: DataSource | undefined): string =>
  dataSource ? getDataSourceName(dataSource) : '';

/**
 * Whether a filter widget is the one a selection created, read from the style its saved form keeps.
 *
 * @param widgetsOptions - The dashboard's widget options.
 * @param widgetId - The filter widget.
 * @returns Whether it carries the mark.
 */
export const isCreatedByCrossFiltering = (
  widgetsOptions: WidgetsOptions,
  widgetId: string,
): boolean =>
  widgetsOptions[widgetId]?.partialDtoOptions?.style?.[CREATED_BY_CROSS_FILTERING_STYLE_KEY] ===
  true;

/** The options a filter widget a selection creates is saved with: the mark rides in its style. */
const NEW_WIDGET_OPTIONS: SpecificWidgetOptions = {
  filtersOptions: { ignoreFilters: { all: true, ids: [] } },
  partialDtoOptions: { style: { [CREATED_BY_CROSS_FILTERING_STYLE_KEY]: true } },
};

/**
 * The dimension a filter would become, the way *Add to dashboard* converts it.
 *
 * @param filter - The filter a selection wrote.
 * @param defaultDataSource - The dashboard's data source, for a filter that names none.
 * @returns The dimension, or null when the filter cannot become one without a question.
 */
const newDimensionOf = (
  filter: Filter,
  defaultDataSource: DataSource | undefined,
): NewDimension | null => {
  const stored = toRawDashboardFilter(filter);
  const plan =
    stored &&
    planFilterConversion(stored, {
      defaultDataSource: defaultDataSource ? convertJaqlDataSource(defaultDataSource) : undefined,
    });
  // A filter that needs a confirmation to convert — primary, a clause no widget holds — gets
  // no dimension: a selection never asks.
  if (!plan || plan.reasons.length) return null;
  const props = plannedWidgetToProps(plan.widget, filter.config.guid);
  if (!isFilterWidgetProps(props)) return null;
  const [dimension] = getFilterWidgetDimensions(props);
  return dimension
    ? {
        dimension,
        dimensionFilters: props.dimensionFilters ?? [],
        dataSource: props.dataSource,
        showTitleInViewMode: props.showTitleInViewMode,
      }
    : null;
};

/** What {@link planSelectionFilterWidgets} reads: the dashboard and what a selection wrote. */
export type PlanSelectionFilterWidgetsParams = {
  /** The dashboard's widgets. */
  widgets: readonly WidgetProps[];
  /** The dashboard's widget options: the links and the mark. */
  widgetsOptions: WidgetsOptions;
  /** The dashboard's layout; a widget outside it does not count. */
  layout: WidgetsPanelLayout;
  /** The dashboard's filters after the selection. */
  filters: readonly Filter[];
  /** The guids of the filters the selection wrote. */
  writtenGuids: ReadonlySet<string>;
  /** The dashboard's data source, for a filter that names none. */
  defaultDataSource?: DataSource;
  /** Makes the id of a new widget. */
  createId: () => string;
};

/**
 * The filter widgets a selection adds: every filter it wrote on a field that no filter widget
 * dimension shows becomes a List dimension, the way *Add to dashboard* converts a filter, without a
 * menu, a dialog or a rewrite of the filter. Per data source, the dimensions are added to the first
 * filter widget in the layout a selection created before that is not locked — every filter it shows
 * locked — or make one new widget that carries the mark; a filter widget without the mark, or a
 * locked one, is never extended. The filters a dimension already
 * shows are left to it: it follows them.
 *
 * @param params - The dashboard and what the selection wrote. See {@link PlanSelectionFilterWidgetsParams}.
 * @returns At most one change per data source.
 */
export function planSelectionFilterWidgets(
  params: PlanSelectionFilterWidgetsParams,
): SelectionFilterWidgetChange[] {
  const { widgets, widgetsOptions, layout, filters, writtenGuids, defaultDataSource, createId } =
    params;
  const layoutOrder = widgetIdsOf(layout);
  const filterWidgets = layoutOrder
    .map((id) => widgets.find((widget) => widget.id === id))
    .filter((widget): widget is FilterWidget => !!widget && isFilterWidgetProps(widget));

  // Every filter a dimension shows, following included: a selection on its field changes nothing here.
  const peers = filterWidgets.map((widget) => ({
    widgetId: widget.id,
    dimensions: getFilterWidgetDimensions(widget),
    links: widgetsOptions[widget.id]?.filterWidgetOptions,
  }));
  const claims = claimFilterWidgetFilters(filters, peers);
  const shownByWidget = new Map(
    peers.map((peer) => [
      peer.widgetId,
      resolveFilterWidgetDimensionFilters(filters, peer.dimensions, peer.links, (index) =>
        isClaimedElsewhereBy(claims, peer.widgetId, index),
      ).flatMap((filter) => (filter ? [filter] : [])),
    ]),
  );
  const shown = new Set(
    [...shownByWidget.values()].flatMap((shownFilters) =>
      shownFilters.map((filter) => filter.config.guid),
    ),
  );
  // A widget is locked when it shows a filter and every filter it shows is locked; read here, once,
  // when the selection is planned. A partly locked widget, or one showing no filter, is not.
  const isLocked = (widgetId: string) => {
    const shownFilters = shownByWidget.get(widgetId) ?? [];
    return shownFilters.length > 0 && shownFilters.every((filter) => filter.config.locked === true);
  };

  const newDimensions = filters
    .filter(
      (filter) =>
        writtenGuids.has(filter.config.guid) &&
        !shown.has(filter.config.guid) &&
        !isIncludeAllMembersFilter(filter),
    )
    .flatMap((filter) => {
      const dimension = newDimensionOf(filter, defaultDataSource);
      return dimension ? [dimension] : [];
    });

  const byDataSource = new Map<string, NewDimension[]>();
  newDimensions.forEach((entry) => {
    const key = dataSourceKey(entry.dataSource);
    byDataSource.set(key, [...(byDataSource.get(key) ?? []), entry]);
  });

  return [...byDataSource.entries()].map(([key, group]): SelectionFilterWidgetChange => {
    // A locked marked widget is never extended: the first one that is not locked takes the
    // dimensions, and with none a new marked widget is created.
    const marked = filterWidgets.find(
      (widget) =>
        isCreatedByCrossFiltering(widgetsOptions, widget.id) &&
        dataSourceKey(widget.dataSource ?? defaultDataSource) === key &&
        !isLocked(widget.id),
    );
    const dimensions = group.map((entry) => entry.dimension);
    const dimensionFilters = group.flatMap((entry) => entry.dimensionFilters);

    if (marked) {
      return {
        kind: 'update',
        widgetId: marked.id,
        delta: {
          dimensions: [...getFilterWidgetDimensions(marked), ...dimensions],
          ...(dimensionFilters.length
            ? { dimensionFilters: [...(marked.dimensionFilters ?? []), ...dimensionFilters] }
            : {}),
        },
      };
    }

    const [first] = group;
    // The first dimension's settings are the widget's own as well, and every dimension goes in the
    // list: a widget without a title bar in view mode is a labelled row, as a reload reads it.
    const widget: FilterWidget = {
      ...first.dimension,
      id: createId(),
      widgetType: 'filter',
      title: '',
      ...(first.showTitleInViewMode !== undefined
        ? { showTitleInViewMode: first.showTitleInViewMode }
        : {}),
      ...(first.dataSource ? { dataSource: first.dataSource } : {}),
      dimensions,
      ...(dimensionFilters.length ? { dimensionFilters } : {}),
    };
    return { kind: 'create', widget, widgetOptions: NEW_WIDGET_OPTIONS };
  });
}
