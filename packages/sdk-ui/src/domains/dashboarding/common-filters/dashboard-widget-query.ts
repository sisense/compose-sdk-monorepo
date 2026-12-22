import type { Filter } from '@sisense/sdk-data';

import type { DashboardProps } from '@/domains/dashboarding/types.js';
import type { ExecutePivotQueryParams, ExecuteQueryParams } from '@/domains/query-execution/types';
import {
  isChartWidgetProps,
  isFilterWidgetProps,
  isPivotTableWidgetProps,
} from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { abilitiesOf } from '@/domains/widgets/widget-identity';
import type { WidgetMetadataLookup } from '@/domains/widgets/widget-identity/widget-metadata-lookup.js';
import {
  fromWidgetProps,
  toExecutePivotQueryParams,
  toExecuteQueryParams,
} from '@/domains/widgets/widget-model/widget-model-translator/widget-model-translator.js';
import { i18nextInstance } from '@/infra/translation/initialize-i18n.js';
import { TranslatableError } from '@/infra/translation/translatable-error';
import {
  type FilterRelationsRules,
  splitFiltersAndRelations,
} from '@/shared/utils/filter-relations.js';

import { connectWidgetToCommonFilters } from './connect-widget-to-common-filters.js';

// The filters are only read: a change they would request has nowhere to go.
const noop = () => {};

/**
 * The widget as saved, without the points it is drilled through.
 *
 * @param widget - The widget.
 * @returns The widget with no drilldown selections.
 */
function withoutDrilldownSelections(widget: WidgetProps): WidgetProps {
  if (isChartWidgetProps(widget) && widget.drilldownOptions?.drilldownSelections?.length) {
    return { ...widget, drilldownOptions: { ...widget.drilldownOptions, drilldownSelections: [] } };
  }
  if (isPivotTableWidgetProps(widget) && widget.drilldownOptions?.drilldownSelections?.length) {
    return { ...widget, drilldownOptions: { ...widget.drilldownOptions, drilldownSelections: [] } };
  }
  return widget;
}

/**
 * Applies the dashboard filters to one widget the way the rendered dashboard does, through the
 * same rule `useCommonFilters` renders with ({@link connectWidgetToCommonFilters}): the filters
 * the widget does not ignore become slice filters merged with its own, filters on an attribute the
 * widget itself selects by stay highlights and are not applied, and the relations among the
 * dashboard filters carry over, as do the widget's own relations.
 *
 * @param widget - The widget; one without data, a filter widget, or one without data options is
 *   returned as is.
 * @param filters - Dashboard filters.
 * @param relations - Relations among the dashboard filters, if any.
 * @param dashboard - Dashboard holding the per-widget filter options.
 * @param widgetRegistry - The registry holding plugin and custom widget definitions, so their
 *   abilities resolve as on the rendered dashboard; built-ins resolve without it.
 * @returns The widget with the dashboard filters merged into its own.
 */
export function withDashboardFilters(
  widget: WidgetProps,
  filters: Filter[],
  relations: FilterRelationsRules | null,
  dashboard: Pick<DashboardProps, 'widgetsOptions'>,
  widgetRegistry?: WidgetMetadataLookup,
): WidgetProps {
  // As `useCommonFilters`: widgets without data take no filters, and a filter widget is a source.
  if (abilitiesOf(widget, widgetRegistry).data === 'none' || isFilterWidgetProps(widget)) {
    return widget;
  }
  if (!('dataOptions' in widget)) return widget;
  // The query is built from the undrilled data options (`toExecuteQueryParams` reads no drilldown
  // selections), so the slice/highlight split must use them too: a dashboard filter on a drilled-to
  // dimension would otherwise count as a highlight and drop out of a query that has no such
  // dimension. The rendered dashboard keeps its drilled view; only this read is undrilled.
  const undrilled = withoutDrilldownSelections(widget);
  const connected = connectWidgetToCommonFilters(undrilled, {
    filters,
    relations,
    setFilters: noop,
    options: dashboard.widgetsOptions?.[widget.id]?.filtersOptions ?? {},
    translate: i18nextInstance.t,
    widgetRegistry,
  });
  return 'filters' in connected ? { ...widget, filters: connected.filters } : widget;
}

/**
 * The query a dashboard widget runs: `query` for a chart, `pivotQuery` for a pivot table.
 *
 * @sisenseInternal
 */
export type DashboardWidgetQueryParams =
  | { query: ExecuteQueryParams; pivotQuery?: never }
  | { pivotQuery: ExecutePivotQueryParams; query?: never };

/**
 * Builds the query a dashboard widget runs, with the dashboard filters applied the way the
 * rendered dashboard applies them (see {@link withDashboardFilters}). Highlights are left out:
 * they mark data points without changing the data. A KPI is the exception: its headline follows a
 * member highlight on its category, which this query, covering every bucket, does not reproduce,
 * and the KPI applies any other highlight on its category as a filter, which this query omits.
 *
 * Works on any `DashboardProps`: a saved dashboard translated from Fusion, a dashboard on screen
 * with unsaved changes, or one composed in code. Needs no Sisense context.
 *
 * @param dashboard - The dashboard holding the widget.
 * @param widgetId - The widget's `id`.
 * @param widgetRegistry - The registry holding plugin and custom widget definitions; built-ins
 *   resolve without it.
 * @returns The widget's query; `query` for a chart, `pivotQuery` for a pivot table.
 * @throws `TranslatableError` when the dashboard has no such widget, or the widget is not a chart
 *   or a pivot table.
 * @example
 * ```ts
 * const { query } = getDashboardWidgetQueryParams(dashboard, widget.id);
 * const result = await executeQuery(query, app);
 * ```
 * @sisenseInternal
 */
export function getDashboardWidgetQueryParams(
  dashboard: Pick<DashboardProps, 'widgets' | 'filters' | 'widgetsOptions' | 'defaultDataSource'>,
  widgetId: string,
  widgetRegistry?: WidgetMetadataLookup,
): DashboardWidgetQueryParams {
  const widget = dashboard.widgets.find(({ id }) => id === widgetId);
  if (!widget) {
    throw new TranslatableError('errors.dashboardWidgetQuery.widgetNotFound', { widgetId });
  }
  if (!isChartWidgetProps(widget) && !isPivotTableWidgetProps(widget)) {
    throw new TranslatableError('errors.dashboardWidgetQuery.unsupportedWidgetType', {
      widgetId,
      widgetType: widget.widgetType,
    });
  }

  const { filters, relations } = dashboard.filters
    ? splitFiltersAndRelations(dashboard.filters)
    : { filters: [], relations: null };
  // A widget without a data source of its own queries the dashboard's default, as it renders.
  const sourced =
    widget.dataSource || !dashboard.defaultDataSource
      ? widget
      : { ...widget, dataSource: dashboard.defaultDataSource };
  const connected = filters.length
    ? withDashboardFilters(sourced, filters, relations, dashboard, widgetRegistry)
    : sourced;
  const widgetModel = fromWidgetProps(connected);

  return isPivotTableWidgetProps(widget)
    ? { pivotQuery: { ...toExecutePivotQueryParams(widgetModel), highlights: [] } }
    : { query: { ...toExecuteQueryParams(widgetModel), highlights: [] } };
}
