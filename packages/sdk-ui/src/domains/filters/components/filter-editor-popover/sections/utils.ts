import type {
  Attribute,
  DimensionalLevelAttribute,
  Filter,
  MembersFilterConfig,
} from '@sisense/sdk-data';
import { filterFactory, isMembersFilter } from '@sisense/sdk-data';

import { CRITERIA_FILTER_MAP } from '../../criteria-filter-tile/criteria-filter-operations.js';

/**
 * Returns the filter builder of a criteria condition.
 *
 * @param condition - The criteria condition.
 * @returns The condition's entry of the criteria filter map.
 */
export function getCriteriaFilterBuilder(condition: keyof typeof CRITERIA_FILTER_MAP) {
  return CRITERIA_FILTER_MAP[condition];
}

/**
 * Builds a members filter that excludes the given members.
 *
 * @param attribute - The attribute to filter.
 * @param members - The members to exclude.
 * @param config - The filter config to keep.
 * @returns The exclude members filter, or `null` when there is neither a member nor a
 *   deactivated member.
 */
export function createExcludeMembersFilter(
  attribute: Attribute,
  members: string[],
  config?: MembersFilterConfig,
) {
  return members.length || config?.deactivatedMembers?.length
    ? filterFactory.members(attribute, members, {
        ...config,
        excludeMembers: true,
      })
    : null;
}

/**
 * Builds a members filter that includes the given members.
 *
 * @param attribute - The attribute to filter.
 * @param members - The members to include.
 * @param config - The filter config to keep.
 * @param emptyIncludesAll - Whether an empty selection makes an "Include all" filter that keeps
 *   `config` rather than `null`.
 * @returns The include members filter. With neither a member nor a deactivated member, an
 *   "Include all" filter when `emptyIncludesAll` is set, else `null`.
 */
export function createIncludeMembersFilter(
  attribute: Attribute,
  members: string[],
  config?: MembersFilterConfig,
  emptyIncludesAll = false,
) {
  return members.length || config?.deactivatedMembers?.length || emptyIncludesAll
    ? filterFactory.members(attribute, members, { ...config, excludeMembers: false })
    : null;
}

/**
 * Members are typed as strings, but a filter deserialized from JAQL keeps whatever the JAQL held —
 * numbers for a filter on a numeric column or calculated dimension. The member selects search and
 * compare them as strings, so normalize every member read off a filter.
 *
 * @param members - The members read off a filter.
 * @returns The members as strings.
 */
function toMemberStrings(members: string[]): string[] {
  return members.map((member) => String(member));
}

/**
 * Removes the filter's deactivated members from a member selection.
 *
 * @param filter - The edited filter.
 * @param selectedMembers - The selected members.
 * @returns The selected members that are not deactivated in a members filter.
 */
export function getMembersWithoutDeactivated(filter: Filter, selectedMembers: string[]) {
  if (!isMembersFilter(filter) || !filter.config?.deactivatedMembers) {
    return selectedMembers;
  }
  const deactivatedMembers = toMemberStrings(filter.config.deactivatedMembers);
  return selectedMembers.filter((member) => !deactivatedMembers.includes(member));
}

/**
 * Returns every member a members filter selects, active and deactivated, as strings.
 *
 * @param filter - The filter to read.
 * @returns The active members followed by the deactivated ones, or an empty array for any
 *   other filter.
 */
export function getMembersWithDeactivated(filter: Filter) {
  return isMembersFilter(filter)
    ? toMemberStrings([...filter.members, ...filter.config.deactivatedMembers])
    : [];
}

/**
 * Returns the deactivated members of a members filter, normalized to strings.
 *
 * @param filter - The filter to read.
 * @returns The deactivated members, or an empty array for any other filter.
 */
export function getDeactivatedMembers(filter: Filter): string[] {
  return isMembersFilter(filter) ? toMemberStrings(filter.config.deactivatedMembers ?? []) : [];
}

/**
 * Limits a member selection to what the selection mode allows.
 *
 * @param members - The selected members.
 * @param enableMultiSelection - Whether multi-selection is enabled.
 * @returns The members unchanged in multi-select mode, otherwise only the first one in sort
 *   order.
 */
export function withMembersLimitedToSelectionMode(
  members: string[],
  enableMultiSelection: boolean,
): string[] {
  return enableMultiSelection || members.length <= 1 ? members : [[...members].sort()[0]];
}

/**
 * Returns the filter config with its deactivated members narrowed to the selected ones.
 *
 * @param filter - The edited filter.
 * @param selectedMembers - The selected members.
 * @returns The members filter's config, keeping only the deactivated members that are still
 *   selected, or the filter's config unchanged for any other filter.
 */
export function getConfigWithUpdatedDeactivated(filter: Filter, selectedMembers: string[]) {
  return isMembersFilter(filter) && filter?.config?.deactivatedMembers
    ? {
        ...filter.config,
        deactivatedMembers: toMemberStrings(filter.config.deactivatedMembers).filter((member) =>
          selectedMembers.includes(member),
        ),
      }
    : filter.config;
}

/**
 * Returns the granularities that are restricted by the parent filters (previous cascading levels).
 * @param datetimeAttribute - The datetime attribute.
 * @param parentFilters - The parent filters.
 * @returns The restricted granularities.
 */
export function getRestrictedGranularities(
  datetimeAttribute: Attribute,
  parentFilters: Filter[] = [],
) {
  return parentFilters
    .filter((filter) => filter.attribute.expression === datetimeAttribute.expression)
    .map((f) => (f.attribute as DimensionalLevelAttribute).granularity);
}
