import type { Filter, FilterRelations } from '@sisense/sdk-data';

import { cloneFilterWithLocked } from '@/domains/filters/shared/clone-filter-and-toggle-locked.js';
import { getFilterWidgetDimensions } from '@/domains/widgets/components/filter-widget/filter-widget-dimensions.js';
import type { FilterWidgetProps } from '@/domains/widgets/components/filter-widget/types.js';
import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';
import {
  calculateNewRelations,
  combineFiltersAndRelations,
  splitFiltersAndRelations,
} from '@/shared/utils/filter-relations.js';

/** The filters a filter widget shows, and whether they are all locked. */
export type FilterWidgetLockState = {
  /** The guids of the dashboard filters the widget's dimensions show, in dimension order. */
  guids: string[];
  /** Every one of them is locked: the widget is locked. */
  isLocked: boolean;
};

/**
 * Reads a connected filter widget's lock state from the filters its dimensions show. A widget with
 * no dimension, or whose dimensions show no filter yet, has nothing to lock.
 *
 * @param widget - The filter widget, connected to the dashboard filters.
 * @returns The widget's filters and whether they are all locked, or `null` with none.
 */
export function getFilterWidgetLockState(widget: FilterWidgetProps): FilterWidgetLockState | null {
  const filters = getFilterWidgetDimensions(widget).flatMap((dimension) =>
    dimension.filter ? [dimension.filter] : [],
  );
  if (!filters.length) return null;
  return {
    guids: filters.map((filter) => filter.config.guid),
    isLocked: filters.every((filter) => filter.config.locked === true),
  };
}

/**
 * Sets the lock of the given filters, keeping their clauses and on/off state, and the relations
 * among the dashboard filters, as the filters panel's lock does.
 *
 * @param filtersOrRelations - The dashboard filters.
 * @param guids - The filters to lock or unlock.
 * @param locked - The lock state to set.
 * @returns The dashboard filters with those filters locked or unlocked.
 */
export function withFiltersLocked(
  filtersOrRelations: Filter[] | FilterRelations,
  guids: readonly string[],
  locked: boolean,
): Filter[] | FilterRelations {
  const { filters, relations } = splitFiltersAndRelations(filtersOrRelations);
  const next = filters.map((filter) =>
    guids.includes(filter.config.guid) && Boolean(filter.config.locked) !== locked
      ? cloneFilterWithLocked(filter, locked)
      : filter,
  );
  return combineFiltersAndRelations(next, calculateNewRelations(filters, relations, next));
}

/**
 * Drops the given header items from a filter widget that is locked, as its filters are drawn —
 * the controls a host adds that must not be offered on a locked widget, such as its Edit control.
 * Any other widget, and a filter widget that is not locked, is returned as it is.
 *
 * @param itemIds - The ids of the header items a locked filter widget does not show.
 * @returns A transformer of a widget, connected to the dashboard filters.
 */
export const withoutHeaderItemsWhenLocked =
  (itemIds: readonly string[]) =>
  (widget: WidgetProps): WidgetProps => {
    const items = widget.config?.header?.items;
    if (!itemIds.length || !items?.length || !isFilterWidgetProps(widget)) return widget;
    if (!getFilterWidgetLockState(widget)?.isLocked) return widget;
    const kept = items.filter((item) => !itemIds.includes(item.id));
    if (kept.length === items.length) return widget;
    return {
      ...widget,
      config: { ...widget.config, header: { ...widget.config?.header, items: kept } },
    };
  };
