import type { Attribute, Filter, MembersFilter } from '@sisense/sdk-data';
import { filterFactory } from '@sisense/sdk-data';
import isEqual from 'lodash-es/isEqual';
import last from 'lodash-es/last';

import { applyDrilldownDimension } from '@/domains/drilldown/drilldown-utils.js';
import {
  applyDrilldownDimensionToPivot,
  getInitialDimensionLocation,
} from '@/domains/widgets/components/pivot-table-widget/utils.js';
import type { WidgetType } from '@/domains/widgets/components/widget/types';
import type {
  ChartDataOptions,
  ChartType,
  DrilldownOptions,
  GenericDataOptions,
  PivotTableDataOptions,
  PivotTableDrilldownOptions,
} from '@/index.js';
import { haveSameAttribute } from '@/shared/utils/filters-comparator.js';
import { isSameAttribute } from '@/shared/utils/filters.js';

import type { FiltersIgnoringRules, PureFilter } from './types.js';

/**
 * Drops the filters the ignoring rules exclude.
 *
 * @param filters - The filters to check.
 * @param ignoreFiltersOptions - The filters ignoring rules.
 * @returns No filters when all are ignored, otherwise the filters whose guid is not ignored.
 */
export function getAllowedFilters(
  filters: PureFilter[],
  ignoreFiltersOptions: FiltersIgnoringRules,
) {
  if (ignoreFiltersOptions.all) {
    return [];
  }

  return filters.filter((pureFilter) => {
    return !ignoreFiltersOptions.ids?.includes(pureFilter.config.guid);
  });
}

/**
 * Finds the first filter on a given attribute.
 *
 * @param filters - The filters to search.
 * @param attribute - The attribute to match.
 * @returns The first filter on the attribute, or `undefined` when there is none.
 */
export function getFilterByAttribute(filters: Filter[], attribute: Attribute) {
  return filters.find((f) => isSameAttribute(f.attribute, attribute));
}

/**
 * Creates a members common filter, reusing the guid, attribute, background filter and collapsed
 * state of an existing filter on the same attribute.
 *
 * @param attribute - The attribute to filter.
 * @param members - The members to include; converted to strings.
 * @param existingCommonFilters - The existing common filters to look the same attribute up in.
 * @returns The new members filter.
 */
export function createCommonFilter(
  attribute: Attribute,
  members: (string | number)[],
  existingCommonFilters: Filter[],
) {
  const existingFilter = getFilterByAttribute(existingCommonFilters, attribute);
  return filterFactory.members(
    existingFilter?.attribute ?? attribute,
    members.map((v) => `${v}`),
    {
      guid: existingFilter?.config.guid,
      backgroundFilter: (existingFilter as MembersFilter | undefined)?.config.backgroundFilter,
      // keep the filter tile expanded or collapsed as it was
      ...(existingFilter?.config.collapsed !== undefined && {
        collapsed: existingFilter.config.collapsed,
      }),
    },
  );
}

/**
 * Whether two filters are members filters on the same attribute with equal members.
 *
 * @param filterA - The first filter.
 * @param filterB - The second filter.
 * @returns `true` when both filters have the same attribute and equal member lists, otherwise
 *   `false`.
 */
export function isEqualMembersFilters(filterA: Filter, filterB: Filter) {
  return (
    haveSameAttribute(filterA, filterB) &&
    'members' in filterA &&
    'members' in filterB &&
    isEqual((filterA as MembersFilter).members, (filterB as MembersFilter).members)
  );
}

/** Parameters of {@link getWidgetDataOptionsWithDrilldown}. */
type GetWidgetDataOptionsWithDrilldownParams = {
  /** The type of the widget. */
  widgetType?: WidgetType;
  /** The type of the chart. */
  chartType?: ChartType;
  /** The data options of the widget. */
  dataOptions: ChartDataOptions | PivotTableDataOptions | GenericDataOptions;
  /** The drilldown options of the widget. */
  drilldownOptions?: DrilldownOptions | PivotTableDrilldownOptions;
};

/**
 * Applies drilldown to the widget data options.
 *
 * @param params - The widget type, chart type, data options and drilldown options of the widget.
 * @returns The widget data options with drilldown applied.
 */
export function getWidgetDataOptionsWithDrilldown(params: GetWidgetDataOptionsWithDrilldownParams) {
  const { widgetType, chartType, dataOptions, drilldownOptions } = params;
  if (widgetType === 'pivot') {
    const pivotDrilldownOptions = drilldownOptions as PivotTableDrilldownOptions | undefined;
    const pivotDataOptions = dataOptions as PivotTableDataOptions;
    const drilldownSelections = pivotDrilldownOptions?.drilldownSelections;
    const drilldownTarget = pivotDrilldownOptions?.drilldownTarget;

    if (drilldownSelections && drilldownSelections.length && drilldownTarget) {
      const initialDimensionLocation = getInitialDimensionLocation(
        pivotDataOptions,
        drilldownTarget,
        drilldownSelections,
      );
      const lastSelection = last(drilldownSelections);

      if (initialDimensionLocation && lastSelection?.nextDimension) {
        return applyDrilldownDimensionToPivot(
          pivotDataOptions,
          initialDimensionLocation,
          lastSelection.nextDimension,
        );
      }
    }
  }

  if (chartType) {
    const chartWidgetDrilldownOptions = drilldownOptions;
    const chartWidgetDataOptions = dataOptions as ChartDataOptions;
    const drilldownSelections = chartWidgetDrilldownOptions?.drilldownSelections;

    if (drilldownSelections && drilldownSelections.length) {
      const lastSelection = last(drilldownSelections);

      if (lastSelection?.nextDimension) {
        return applyDrilldownDimension(
          chartType,
          chartWidgetDataOptions,
          lastSelection.nextDimension,
        );
      }
    }
  }

  return dataOptions;
}
