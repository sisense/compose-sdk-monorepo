import type { Attribute, Filter, FilterRelations } from '@sisense/sdk-data';
import {
  DateLevels,
  filterFactory,
  getFilterCompareId,
  getFiltersArray,
  isAttributeInstance,
  isLevelAttribute,
  isMembersFilter,
} from '@sisense/sdk-data';

import { isIncludeAllFilter } from '@/domains/filters/components/filter-editor-popover/utils';
import { getFilterAttributeValueType } from '@/domains/filters/shared/filter-attribute-value-type';
import type { PivotTableDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types';
import { getDataOptionTitle } from '@/domains/visualizations/core/chart-data-options/utils';
import { cloneFilter } from '@/shared/utils/filters';

/** A Rows or Columns field of the pivot that a header filter can filter. */
export type PivotHeaderField = {
  /** The field's index in the pivot query (`field.index`): Rows first, then Columns. */
  readonly jaqlIndex: number;
  /** The field's attribute. */
  readonly attribute: Attribute;
  /** The field's title, as its header shows it. */
  readonly title: string;
  /** Identifies the filters on this field: equal to `getFilterCompareId` of such a filter. */
  readonly compareId: string;
  /**
   * Identifies the filters on this field's column at any date level: `compareId` without the
   * field's date level. Equal to `compareId` for a field that is not a date level.
   */
  readonly columnId: string;
};

const DATE_LEVELS: ReadonlySet<unknown> = new Set(Object.values(DateLevels));

/**
 * Returns a field's column id: its compare id without its date level (see
 * {@link PivotHeaderField.columnId}).
 *
 * @param attribute - The field's attribute.
 * @param compareId - The field's compare id.
 * @returns The column id.
 */
const getColumnId = (attribute: Attribute, compareId: string): string => {
  const level = isLevelAttribute(attribute) ? attribute.granularity : '';
  return level && compareId.endsWith(level) ? compareId.slice(0, -level.length) : compareId;
};

/**
 * Returns the compare id of the filters on an attribute, as `getFilterCompareId` gives it.
 *
 * @param attribute - The attribute.
 * @returns The compare id a filter on the attribute has.
 */
const getAttributeFilterCompareId = (attribute: Attribute) =>
  getFilterCompareId(filterFactory.members(attribute, []));

/**
 * Lists the pivot's Rows and Columns fields that a header filter can filter, with their index in
 * the pivot query. A calculated dimension, which has no members to pick, and an attribute whose
 * type the filter editor does not edit are left out.
 *
 * @param dataOptions - The pivot's internal data options.
 * @returns The fields, Rows first, then Columns.
 */
export function getPivotHeaderFields(
  dataOptions: PivotTableDataOptionsInternal,
): PivotHeaderField[] {
  const dimensions = [...(dataOptions.rows ?? []), ...(dataOptions.columns ?? [])];
  return dimensions.flatMap((styledColumn, jaqlIndex) => {
    const { column } = styledColumn;
    if (!isAttributeInstance(column) || getFilterAttributeValueType(column) === null) {
      return [];
    }
    const compareId = getAttributeFilterCompareId(column);
    return [
      {
        jaqlIndex,
        attribute: column,
        title: getDataOptionTitle(styledColumn),
        compareId,
        columnId: getColumnId(column, compareId),
      },
    ];
  });
}

/**
 * Whether a filter filters the given field.
 *
 * @param filter - The filter.
 * @param field - The field.
 * @returns `true` when the filter is on the field (the same attribute and date level).
 */
export const isFilterOnField = (filter: Filter, field: Pick<PivotHeaderField, 'compareId'>) =>
  getFilterCompareId(filter) === field.compareId;

/**
 * Whether a filter filters the given field's column at any date level, as the Fusion widget editor
 * matches a filter to a field: a date field's filter may be on another level of its date column.
 *
 * @param filter - The filter.
 * @param field - The field.
 * @returns `true` when the filter is on the field, or on another date level of its column.
 */
export const isFilterOnFieldColumn = (
  filter: Filter,
  field: Pick<PivotHeaderField, 'compareId' | 'columnId'>,
): boolean => {
  const compareId = getFilterCompareId(filter);
  return (
    compareId === field.compareId ||
    compareId === field.columnId ||
    (compareId.startsWith(field.columnId) &&
      DATE_LEVELS.has(compareId.slice(field.columnId.length)))
  );
};

/**
 * Whether applying a filter would override a filter the user cannot override: in a dashboard, a
 * widget filter replaces the dashboard filter with its compare id.
 *
 * @param lockedFilters - The filters the user cannot override.
 * @param filter - The filter to apply.
 * @returns `true` when a locked filter has the filter's compare id.
 */
export const overridesLockedFilter = (
  lockedFilters: readonly Filter[],
  filter: Filter,
): boolean => {
  const compareId = getFilterCompareId(filter);
  return lockedFilters.some((item) => getFilterCompareId(item) === compareId);
};

/**
 * Finds the widget's active filter on a field: on its own date level first, else on another date
 * level of its column, which the header shows as the field's filter.
 *
 * @param widgetFilters - The widget's own filters.
 * @param field - The field.
 * @returns The first enabled filter on the field, or on its column, or `undefined`.
 */
export function findFieldFilter(
  widgetFilters: readonly Filter[],
  field: Pick<PivotHeaderField, 'compareId' | 'columnId'>,
): Filter | undefined {
  const enabled = widgetFilters.filter((filter) => !filter.config.disabled);
  return (
    enabled.find((filter) => isFilterOnField(filter, field)) ??
    enabled.find((filter) => isFilterOnFieldColumn(filter, field))
  );
}

/**
 * Returns the filter the header filter's editor opens: the field's current filter, of any kind,
 * or a filter that includes all of the field's members.
 *
 * @param field - The field.
 * @param currentFilter - The widget's current filter on the field, if any.
 * @returns The filter to edit.
 */
export function createHeaderFilterToEdit(
  field: Pick<PivotHeaderField, 'attribute'>,
  currentFilter: Filter | undefined,
): Filter {
  return currentFilter ?? filterFactory.members(field.attribute, []);
}

/**
 * Whether applying a filter from the header filter's editor clears the field: "Include all"
 * selected, or Clear all in the members list, with no background filter to keep.
 *
 * @param filter - The applied filter.
 * @returns `true` for a members filter that selects nothing and has no background filter.
 */
export const isClearingFilter = (filter: Filter): boolean =>
  isIncludeAllFilter(filter) && !filter.config.backgroundFilter;

/**
 * Gives a filter the id of the filter it replaces, so the host updates that widget filter.
 *
 * @param guid - The id to keep.
 * @returns A transformer that returns a copy of the filter with the id; the same filter when it
 *   already has it.
 */
export const withGuid =
  (guid: string) =>
  (filter: Filter): Filter => {
    if (filter.config.guid === guid) {
      return filter;
    }
    const copy = cloneFilter(filter);
    // the copy's config is its own: setting its id leaves the edited filter as it was
    (copy.config as { guid: string }).guid = guid;
    return copy;
  };

/**
 * Puts a filter into the widget's filters: one filter per field, so it replaces every filter on
 * the same field, in the place of the first one; on a new field it is added at the end. The
 * other filters are kept as they are.
 *
 * Given the filter it replaces, the new filter takes that filter's place, and every filter on
 * either one's field is dropped: a datetime filter edited to another date level leaves no filter
 * on its old level, nor a second one on its new level.
 *
 * @param widgetFilters - The widget's own filters.
 * @param filter - The new filter.
 * @param replacedFilter - The widget's filter the new one replaces, if any.
 * @returns The new widget filters.
 */
export function withFieldFilter(
  widgetFilters: readonly Filter[],
  filter: Filter,
  replacedFilter?: Filter,
): Filter[] {
  const compareIds = new Set(
    [filter, ...(replacedFilter ? [replacedFilter] : [])].map(getFilterCompareId),
  );
  const isReplaced = (item: Filter) => compareIds.has(getFilterCompareId(item));
  const replacedIndex = replacedFilter ? widgetFilters.indexOf(replacedFilter) : -1;
  const index = replacedIndex !== -1 ? replacedIndex : widgetFilters.findIndex(isReplaced);
  if (index === -1) {
    return [...widgetFilters, filter];
  }
  return widgetFilters.flatMap((item, itemIndex) => {
    if (itemIndex === index) {
      return [filter];
    }
    return isReplaced(item) ? [] : [item];
  });
}

/**
 * Returns the background filter of a widget filter read from a saved widget filter that has one:
 * loading reads such a saved filter as two widget filters with one id, the filter and its
 * background filter.
 *
 * @param widgetFilters - The widget's own filters.
 * @param filter - A widget filter.
 * @returns The other enabled widget filter on its field with its id, or `undefined`.
 */
export function findSavedBackgroundFilter(
  widgetFilters: readonly Filter[],
  filter: Filter,
): Filter | undefined {
  const compareId = getFilterCompareId(filter);
  return widgetFilters.find(
    (item) =>
      item !== filter &&
      !item.config.disabled &&
      item.config.guid === filter.config.guid &&
      getFilterCompareId(item) === compareId,
  );
}

/**
 * Sets a filter's background filter, which restricts the members it lists and selects.
 *
 * @param backgroundFilter - The background filter, or `undefined` for none.
 * @returns A transformer that returns a copy of the filter with it; the same filter when it
 *   already has it.
 */
export const withBackgroundFilter =
  (backgroundFilter: Filter | undefined) =>
  (filter: Filter): Filter => {
    if ((filter.config as { backgroundFilter?: Filter }).backgroundFilter === backgroundFilter) {
      return filter;
    }
    const copy = cloneFilter(filter);
    // the copy's config is its own: setting it leaves the given filter as it was
    (copy.config as { backgroundFilter?: Filter }).backgroundFilter = backgroundFilter;
    return copy;
  };

/**
 * Applies a filter on a field whose widget filter has a saved background filter (see
 * {@link findSavedBackgroundFilter}): as {@link withFieldFilter}, the background filter kept right
 * after the filter, so writing the widget keeps it nested under the filter.
 *
 * @param widgetFilters - The widget's own filters.
 * @param filter - The filter to apply, without a background filter.
 * @param replacedFilter - The widget filter it replaces.
 * @param backgroundFilter - The saved background filter to keep.
 * @returns The new widget filters.
 */
export function withFieldFilterOnBackground(
  widgetFilters: readonly Filter[],
  filter: Filter,
  replacedFilter: Filter,
  backgroundFilter: Filter,
): Filter[] {
  const filters = withFieldFilter(
    widgetFilters.filter((item) => item !== backgroundFilter),
    filter,
    replacedFilter,
  );
  const index = filters.indexOf(filter);
  return [...filters.slice(0, index + 1), backgroundFilter, ...filters.slice(index + 1)];
}

/**
 * Removes the widget's filters on the field of a filter. The other filters are kept as they are.
 *
 * @param widgetFilters - The widget's own filters.
 * @param filter - The filter to clear.
 * @returns The new widget filters.
 */
export function withoutFieldFilter(widgetFilters: readonly Filter[], filter: Filter): Filter[] {
  const compareId = getFilterCompareId(filter);
  return widgetFilters.filter((item) => getFilterCompareId(item) !== compareId);
}

/**
 * Returns the parent filters of a field's member list: the filters of the pivot query without
 * the filters on that field's column, at any date level, so the user can pick a member that the widget or dashboard filter
 * on it leaves out. A members filter's background filter on the field still applies.
 *
 * @param queryFilters - The filters of the pivot query.
 * @param field - The field.
 * @returns The parent filters. A filter relations tree is flattened, its filters all applied.
 */
export function getMembersQueryParentFilters(
  queryFilters: Filter[] | FilterRelations | undefined,
  field: Pick<PivotHeaderField, 'compareId' | 'columnId'>,
): Filter[] {
  return getFiltersArray(queryFilters).flatMap((filter) => {
    if (filter.config.disabled) {
      return [];
    }
    if (!isFilterOnFieldColumn(filter, field)) {
      return [filter];
    }
    return isMembersFilter(filter) && filter.config.backgroundFilter
      ? [filter.config.backgroundFilter]
      : [];
  });
}
