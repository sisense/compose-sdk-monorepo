import type { Filter, MembersFilter, RelativeDateFilter } from '@sisense/sdk-data';
import {
  isCustomFilter,
  isMeasureFilter,
  isMembersFilter,
  isNumericFilter,
  isRankingFilter,
  isRelativeDateFilter,
  isTextFilter,
  NumericOperators,
} from '@sisense/sdk-data';

import { parseISOWithTimezoneCheck } from '@/shared/utils/parseISOWithTimezoneCheck';

export {
  getFilterAttributeValueType,
  getFilterEditorValueType,
  type FilterAttributeValueType,
} from '@/domains/filters/shared/filter-attribute-value-type.js';

/**
 * Checks whether the filter editor can edit a filter.
 *
 * @param filter - The filter to check.
 * @returns Whether the filter is not a custom filter.
 */
export function isSupportedByFilterEditor(filter: Filter): boolean {
  return !isCustomFilter(filter);
}

/**
 * Checks whether a filter is a members filter with no members, active or deactivated.
 *
 * @param filter - The filter to check.
 * @returns Whether the filter includes all members.
 */
export function isIncludeAllFilter(filter: Filter): filter is MembersFilter {
  return (
    isMembersFilter(filter) && !filter.members.length && !filter.config.deactivatedMembers.length
  );
}

/**
 * Checks whether a filter is a members filter that includes its members.
 *
 * @param filter - The filter to check.
 * @returns Whether the filter is a members filter without `excludeMembers`.
 */
export function isIncludeMembersFilter(filter: Filter): filter is MembersFilter {
  return isMembersFilter(filter) && !filter.config.excludeMembers;
}

/**
 * Checks whether a filter is a members filter that excludes its members.
 *
 * @param filter - The filter to check.
 * @returns Whether the filter is a members filter with `excludeMembers`.
 */
export function isExcludeMembersFilter(filter: Filter): filter is MembersFilter {
  return isMembersFilter(filter) && filter.config.excludeMembers;
}

/**
 * Checks whether a filter is edited in a condition section.
 *
 * @param filter - The filter to check.
 * @returns Whether the filter is an exclude members, measure, numeric, text or ranking filter.
 */
export function isConditionalFilter(filter: Filter) {
  return (
    isExcludeMembersFilter(filter) ||
    isMeasureFilter(filter) ||
    isNumericFilter(filter) ||
    isTextFilter(filter) ||
    isRankingFilter(filter)
  );
}

/**
 * Checks whether a filter is a numeric range: a numeric filter from one value to another.
 *
 * @param filter - The filter to check.
 * @returns Whether the filter is a numeric filter with the From and To operators.
 */
export function isNumericBetweenFilter(filter: Filter): boolean {
  return (
    isNumericFilter(filter) &&
    filter.operatorA === NumericOperators.From &&
    filter.operatorB === NumericOperators.To
  );
}

/**
 * Checks whether a filter is a relative date filter anchored to a date.
 *
 * @param filter - The filter to check.
 * @returns Whether the filter is a relative date filter with an anchor.
 */
export function isRelativeDateFilterWithAnchor(filter: Filter): filter is RelativeDateFilter {
  return isRelativeDateFilter(filter) && !!filter.anchor;
}

/**
 * Checks whether a filter is a relative date filter that counts from today.
 *
 * @param filter - The filter to check.
 * @returns Whether the filter is a relative date filter without an anchor.
 */
export function isRelativeDateFilterWithoutAnchor(filter: Filter): filter is RelativeDateFilter {
  return isRelativeDateFilter(filter) && !filter.anchor;
}

/**
 * Resolves a filter date value into the UTC-midnight Date the filter editor works with.
 *
 * Timezone-less strings name a calendar day rather than an instant, so they are anchored to UTC.
 *
 * @param value - The date value, as an ISO string or a Date.
 * @returns The parsed date, or the given Date unchanged.
 */
export function asUtcDate(value: string | Date): Date {
  return typeof value === 'string' ? parseISOWithTimezoneCheck(value) : value;
}

/**
 * Formats a given Date object into a string in the format "YYYY-MM-DDT00:00:00".
 *
 * Reads the UTC calendar fields, matching the convention in {@link asUtcDate}.
 * @param date - The Date object to format.
 * @returns The formatted date string in "YYYY-MM-DDT00:00:00" format.
 */
export function convertDateToMemberString(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');

  return `${year}-${month}-${day}T00:00:00`;
}
