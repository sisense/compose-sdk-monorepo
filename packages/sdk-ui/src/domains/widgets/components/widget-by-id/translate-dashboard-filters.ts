import type { BackgroundFilterJaql, BaseJaql, IncludeAllFilterJaql } from '@sisense/sdk-data';
import {
  createFilterFromJaql,
  getJaqlElementCompareId,
  isMembersFilter,
  MetadataTypes,
} from '@sisense/sdk-data';

import type {
  CascadingFilterDto,
  DashboardDto,
  FilterDto,
} from '../../../../infra/api/types/dashboard-dto.js';
import { extractFilterModelFromJaql, extractWidgetFilters } from './translate-widget-filters.js';
import type { FiltersIgnoringRules, FusionWidgetType, PanelItem, WidgetDto } from './types.js';
import { WidgetDashboardFilterMode } from './types.js';
import { getEnabledPanelItems, mergeFilters } from './utils.js';

/**
 * Extracts and merges dashboard and widget filters. This consolidates all
 * filters applicable for a widget.
 *
 * @param dashboard - The dashboard containing the filters.
 * @param widget - The widget containing the filters.
 * @returns An object containing an array of filters and an array of highlights.
 *
 * @sisenseInternal
 */
export function extractCombinedFilters(dashboard: DashboardDto, widget: WidgetDto) {
  const { filters: dashboardFilters, highlights } = extractDashboardFiltersForWidget(
    dashboard,
    widget,
  );
  const widgetFilters = extractWidgetFilters(widget.metadata.panels);
  const filters = mergeFilters(dashboardFilters, widgetFilters);
  return {
    filters,
    highlights,
  };
}

/**
 * Extracts dashboard filters applicable to a widget.
 *
 * @param dashboard - The dashboard containing the filters.
 * @param widget - The widget to extract filters from.
 * @returns An object containing an array of filters and an array of highlights.
 */
export function extractDashboardFiltersForWidget(dashboard: DashboardDto, widget: WidgetDto) {
  const filtersIgnoringRules = widget.metadata.ignore;

  const { filters, highlights } = groupDashboardFilters(
    getDashboardFilters(dashboard.filters || [], filtersIgnoringRules),
    getDashboardBackgroundFilters(dashboard.filters || []),
    widget,
  );

  return {
    filters: filters.map((f) => createFilterFromJaql(f.jaql, f.instanceid)),
    highlights: highlights.map((f) => createFilterFromJaql(f.jaql)),
  };
}

/**
 * Splits cascading dashboard filters into individual filters.
 *
 * @param dashboardFilters - The array of dashboard filters.
 * @returns An array of individual filters.
 */
function splitCascadingDashboardFilters(dashboardFilters: Array<FilterDto | CascadingFilterDto>) {
  const splitDashboardFilters: FilterDto[] = [];

  for (const filter of dashboardFilters) {
    if (filter.isCascading) {
      const cascadingFilter = filter;
      const { disabled } = cascadingFilter;
      const splittedFilters = cascadingFilter.levels.map((level) => ({ jaql: level, disabled }));
      splitDashboardFilters.push(...splittedFilters);
    } else {
      splitDashboardFilters.push(filter);
    }
  }

  return splitDashboardFilters;
}

/**
 * Retrieves the dashboard filters with optional exclusion rules.
 *
 * @param dashboardFilters - The array of dashboard filters.
 * @param filtersIgnoringRules - Optional rules for excluding filters.
 * @returns An array of filtered dashboard filters.
 */
export function getDashboardFilters(
  dashboardFilters: Array<FilterDto | CascadingFilterDto>,
  filtersIgnoringRules?: FiltersIgnoringRules,
): FilterDto[] {
  return splitCascadingDashboardFilters(dashboardFilters)
    .filter(({ instanceid = '', disabled }) => {
      return (
        !filtersIgnoringRules?.all && !disabled && !filtersIgnoringRules?.ids.includes(instanceid)
      );
    })
    .map(({ jaql, instanceid }) => {
      const { filter, turnOffMembersFilter } = extractFilterModelFromJaql(jaql);
      return {
        instanceid,
        jaql: {
          ...jaql,
          filter: {
            ...filter,
            ...(turnOffMembersFilter && { filter: turnOffMembersFilter }),
          },
        },
      };
    });
}

const JAQL_LEVELS: ReadonlyArray<string | undefined> = [
  'years',
  'quarters',
  'months',
  'weeks',
  'minutes',
  'days',
] satisfies BaseJaql['level'][];

function isJaqlLevel(level: string | undefined): level is BaseJaql['level'] {
  return JAQL_LEVELS.includes(level);
}

/**
 * Reads the `level` of a background filter as a JAQL `level`. Every JAQL `level` value passes
 * through; a value that is not one (JAQL keeps finer granularities in `dateTimeLevel`) is
 * dropped, the same as a background filter without a level.
 *
 * @param level - The background filter's `level`, if any.
 * @returns The JAQL level, or `undefined`.
 */
function toJaqlLevel(level: string | undefined): BaseJaql['level'] {
  return isJaqlLevel(level) ? level : undefined;
}

/**
 * Retrieves the dashboard background filters.
 *
 * @param dashboardFilters - The array of dashboard filters.
 * @returns An array of background filters from the dashboard.
 */
export function getDashboardBackgroundFilters(
  dashboardFilters: Array<FilterDto | CascadingFilterDto>,
) {
  const dashboardBackgroundFilters: FilterDto[] = [];

  splitCascadingDashboardFilters(dashboardFilters).forEach(({ jaql, instanceid }) => {
    const { backgroundFilter } = extractFilterModelFromJaql(jaql);
    if (backgroundFilter) {
      const backgroundFilterDto: FilterDto = {
        /* Its parent's identity, so a consumer that drops a particular filter drops the
           background hanging off it too. A FilterWidget excludes its own linked filter from its
           member query — self-filtering would pin the dropdown to the selection it just made —
           and without this the background survived that exclusion and did the pinning anyway. */
        instanceid,
        jaql: {
          ...jaql,
          filter: backgroundFilter,
          ...(jaql.datatype === 'datetime' && {
            level: toJaqlLevel((backgroundFilter as BackgroundFilterJaql).level),
          }),
        },
      };
      dashboardBackgroundFilters.push(backgroundFilterDto);
    }
  });

  return dashboardBackgroundFilters;
}

/**
 * Groups dashboard filters into filters and highlights based on widget configuration.
 *
 * @param dashboardFilters - The array of dashboard filters.
 * @param dashboardBackgroundFilters - The background filters split off the dashboard filters.
 *   They always go to the filters, never to the highlights.
 * @param widget - The widget that filters are applied to.
 * @returns An object containing an array of filters and an array of highlights.
 */
function groupDashboardFilters(
  dashboardFilters: FilterDto[],
  dashboardBackgroundFilters: FilterDto[],
  widget: WidgetDto,
) {
  const isWidgetAllowHighlightFilters =
    widget.options?.dashboardFiltersMode === WidgetDashboardFilterMode.SELECT;
  let filters: FilterDto[] = [];
  const highlights: FilterDto[] = [];

  dashboardFilters.forEach((dashboardFilter) => {
    if (
      isWidgetAllowHighlightFilters &&
      isHighlightFilterApplicableToWidget(dashboardFilter, widget) &&
      isHighlightKindAcceptedByWidget(dashboardFilter, widget)
    ) {
      highlights.push(dashboardFilter);
    } else {
      filters.push(dashboardFilter);
    }
  });

  filters = [...filters, ...dashboardBackgroundFilters];

  return { filters, highlights };
}

/**
 * Checks whether a widget takes this kind of filter as a highlight. A KPI takes only member
 * selections (a members filter, what a click on a chart point creates), the rule the KPI chart's own
 * loader applies (`withNonMemberHighlightsAsFilters`). A range, relative-date or condition filter on
 * its category is meant to slice the card, as it did before the KPI took highlights, so it stays a
 * filter here, with its own instance id and in its own place among the dashboard filters. Callers
 * that query the widget's data themselves, such as `useExecuteQueryByWidgetId`, then get the rows
 * the card shows. Every other widget type takes any kind of filter.
 *
 * @param filter - The dashboard filter a highlight panel of the widget holds the element of.
 * @param widget - The widget that filters are applied to.
 * @returns `true` if the widget takes the filter as a highlight; otherwise, `false`.
 */
function isHighlightKindAcceptedByWidget(filter: FilterDto, widget: WidgetDto): boolean {
  return widget.type !== 'kpi' || isMembersFilter(createFilterFromJaql(filter.jaql));
}

/**
 * Checks if a highlight filter is applicable to a widget: the widget shows the filter's element in
 * a panel that allows highlights.
 *
 * @param filter - The filter to be checked.
 * @param widget - The widget that filters are applied to.
 * @returns `true` if the filter is applicable; otherwise, `false`.
 */
function isHighlightFilterApplicableToWidget(filter: FilterDto, widget: WidgetDto) {
  if ((filter.jaql.filter as IncludeAllFilterJaql).all) {
    return false;
  }
  const filterElementId = getHighlightElementId(filter.jaql);
  return (
    filterElementId !== undefined &&
    getAllowedWidgetHighlightJaqls(widget).some(
      (jaql) => getHighlightElementId(jaql) === filterElementId,
    )
  );
}

/**
 * Gets the identity a highlight is matched by: the `dim` of a regular element, or the compare id of
 * a calculated dimension (formula with resolved context keys, plus level), which has no `dim` and
 * whose context keys differ in every copy Fusion stores.
 *
 * @param jaql - The JAQL of a filter or a panel item.
 * @returns The identity, or `undefined` when the element has none.
 */
function getHighlightElementId(jaql: BaseJaql): string | undefined {
  return MetadataTypes.isCalculatedAttribute(jaql) ? getJaqlElementCompareId(jaql) : jaql.dim;
}

/**
 * Retrieves the JAQL of the widget's panel items that allow highlight filters.
 *
 * @param widgetDto - The widget to retrieve the panel items from.
 * @returns The JAQL of the panel items that allow highlight filters.
 */
function getAllowedWidgetHighlightJaqls(widgetDto: WidgetDto): BaseJaql[] {
  return getHighlightsAllowedPanelNames(widgetDto.type).flatMap((panelName) =>
    getEnabledPanelItems(widgetDto.metadata.panels, panelName).map(
      (item: PanelItem) => item.jaql as BaseJaql,
    ),
  );
}

/**
 * Gets the panel names allowed for highlight filters based on the widget type.
 *
 * @param widgetType - The type of the widget.
 * @returns An array of panel names allowed for highlight filters.
 */
function getHighlightsAllowedPanelNames(widgetType: FusionWidgetType) {
  switch (widgetType) {
    case 'chart/line':
    case 'chart/area':
      return ['x-axis'];
    case 'chart/bar':
    case 'chart/column':
    case 'chart/polar':
    case 'chart/pie':
    case 'treemap':
      return ['categories'];
    case 'chart/scatter':
      return ['x-axis', 'y-axis', 'point'];
    case 'chart/boxplot':
      return ['category'];
    case 'sankey':
    case 'kpi':
      return ['category'];
    case 'map/scatter':
      return ['geo'];
    case 'pivot':
    case 'pivot2':
      return ['rows', 'columns'];
    default:
      // Note: all other widgets are not support highlight filters. For example: funnel, table, indicator
      return [];
  }
}
