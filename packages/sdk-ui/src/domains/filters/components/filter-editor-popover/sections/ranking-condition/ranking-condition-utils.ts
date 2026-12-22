import type { Attribute, Filter, Measure } from '@sisense/sdk-data';
import { isRankingFilter } from '@sisense/sdk-data';

import {
  CRITERIA_FILTER_MAP,
  FilterOption,
} from '../../../criteria-filter-tile/criteria-filter-operations.js';

/** Count a new ranking condition starts with. */
export const DEFAULT_RANKING_COUNT = 10;
/** Count a new ranking condition starts with in the datetime condition section. */
export const DEFAULT_DATETIME_RANKING_COUNT = 1;

/** A ranking condition: Top or Bottom. */
export type RankingConditionType = typeof FilterOption.TOP | typeof FilterOption.BOTTOM;

/**
 * Checks whether a condition is a ranking condition.
 *
 * @param condition - The condition to check.
 * @returns Whether the condition is Top or Bottom.
 */
export function isRankingCondition(condition: string): condition is RankingConditionType {
  return condition === FilterOption.TOP || condition === FilterOption.BOTTOM;
}

/**
 * Removes the ranking conditions from a condition list, unless the edited filter already uses one.
 *
 * The exception keeps an existing ranking filter editable: dropping its condition would open the
 * editor onto a selection that is missing from the list, leaving the control blank. It also matches
 * Fusion, which keeps the currently applied filter kind available however the permissions read.
 *
 * @param editedFilter - The filter being edited, or `null` when creating a new one.
 * @returns A transformer that drops the ranking entries from a list of condition items.
 */
export const withoutRankingConditions =
  (editedFilter: Filter | null) =>
  <T extends { value: string }>(conditionItems: readonly T[]): readonly T[] =>
    editedFilter && isRankingFilter(editedFilter)
      ? conditionItems
      : conditionItems.filter((item) => !isRankingCondition(item.value));

/**
 * Reads the count of a ranking filter.
 *
 * @param filter - The edited filter.
 * @returns The filter's count, or the default ranking count for any other filter.
 */
export function getRankingCountFromFilter(filter: Filter): number {
  if (!isRankingFilter(filter)) {
    return DEFAULT_RANKING_COUNT;
  }
  return filter.count;
}

/**
 * Reads the measure a ranking filter ranks by.
 *
 * @param filter - The edited filter.
 * @returns The filter's measure, or `null` for any other filter.
 */
export function getRankingMeasureFromFilter(filter: Filter): Measure | null {
  if (!isRankingFilter(filter)) {
    return null;
  }
  return filter.measure;
}

/**
 * Reads the count and measure of a ranking filter.
 *
 * @param filter - The edited filter.
 * @returns The filter's count and measure, or the default ranking count and a `null` measure
 *   for any other filter.
 */
export function getRankingStateFromFilter(filter: Filter): {
  count: number;
  measure: Measure | null;
} {
  if (!isRankingFilter(filter)) {
    return { count: DEFAULT_RANKING_COUNT, measure: null };
  }
  return {
    count: filter.count,
    measure: filter.measure,
  };
}

/**
 * Builds a Top or Bottom ranking filter.
 *
 * @param baseFilter - The edited filter, which supplies the attribute and config.
 * @param condition - The ranking condition.
 * @param count - How many members to keep.
 * @param measure - The measure to rank by.
 * @param attributeOverride - The attribute to filter in place of the base filter's own, such
 *   as a date attribute at another level.
 * @returns The ranking filter, or `null` without a measure or a positive finite count.
 */
export function createRankingFilter(
  baseFilter: Filter,
  condition: RankingConditionType,
  count: number,
  measure: Measure | null,
  attributeOverride?: Attribute,
): Filter | null {
  if (!measure || !Number.isFinite(count) || count <= 0) {
    return null;
  }

  const attribute = attributeOverride ?? baseFilter.attribute;
  const builder = CRITERIA_FILTER_MAP[condition];
  return builder.fn(attribute, measure, count, baseFilter.config);
}
