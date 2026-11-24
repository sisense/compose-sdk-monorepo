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

export function getFilterByAttribute(filters: Filter[], attribute: Attribute) {
  return filters.find((f) => isSameAttribute(f.attribute, attribute));
}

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

export function isEqualMembersFilters(filterA: Filter, filterB: Filter) {
  return (
    haveSameAttribute(filterA, filterB) &&
    'members' in filterA &&
    'members' in filterB &&
    isEqual((filterA as MembersFilter).members, (filterB as MembersFilter).members)
  );
}

type GetWidgetDataOptionsWithDrilldownParams = {
  widgetType?: WidgetType;
  chartType?: ChartType;
  dataOptions: ChartDataOptions | PivotTableDataOptions | GenericDataOptions;
  drilldownOptions?: DrilldownOptions | PivotTableDrilldownOptions;
};

/**
 * Applies drilldown to the widget data options.
 *
 * @param params - The parameters for the function.
 * @param params.widgetType - The type of the widget.
 * @param params.chartType - The type of the chart.
 * @param params.dataOptions - The data options of the widget.
 * @param params.drilldownOptions - The drilldown options of the widget.
 * @returns The widget data options with drilldown applied.
 */
export function getWidgetDataOptionsWithDrilldown({
  widgetType,
  chartType,
  dataOptions,
  drilldownOptions,
}: GetWidgetDataOptionsWithDrilldownParams) {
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
