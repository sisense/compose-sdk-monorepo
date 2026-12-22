import type {
  Attribute,
  DimensionalLevelAttribute,
  Filter,
  MembersFilter,
} from '@sisense/sdk-data';
import {
  filterFactory,
  getAttributeCompareId,
  isMembersFilter,
  MetadataTypes,
} from '@sisense/sdk-data';
import cloneDeep from 'lodash-es/cloneDeep.js';

import { TranslatableError } from '@/infra/translation/translatable-error';

/**
 * Deep-clones a filter, keeping the original filter as the clone's prototype.
 *
 * @param filter - Filter to clone.
 * @returns The cloned filter.
 */
export const cloneFilter = <TFilter extends Filter>(filter: TFilter): TFilter => {
  const newFilter = cloneDeep(filter);
  Object.setPrototypeOf(newFilter, filter);
  return newFilter;
};

/**
 * Clones a filter with a toggled 'disabled' state.
 *
 * @param filter - Filter to clone.
 * @returns The cloned filter, with `config.disabled` inverted.
 */
export const cloneFilterAndToggleDisabled = <TFilter extends Filter>(filter: TFilter): TFilter => {
  const newFilter = cloneFilter(filter);
  newFilter.config.disabled = !filter.config.disabled;
  return newFilter;
};

/**
 * Creates a members filter with no members selected, which includes all members.
 *
 * @param attribute - Attribute to filter.
 * @param guid - Guid of the filter.
 * @param backgroundFilter - Background filter to keep, if any.
 * @param collapsed - Filter tile collapse state to keep, if set.
 * @returns The include-all members filter.
 */
function createIncludeAllFilter(
  attribute: Attribute,
  guid: string,
  backgroundFilter?: Filter,
  collapsed?: boolean,
) {
  const config = {
    guid,
    ...(backgroundFilter ? { backgroundFilter } : {}),
    ...(collapsed === undefined ? {} : { collapsed }),
  };
  return filterFactory.members(attribute, [], config);
}

/**
 * Clears the selected members of a members filter, keeping its guid, background filter and tile
 * collapse state.
 *
 * @param filter - Members filter to clear.
 * @returns An include-all members filter on the same attribute.
 * @throws TranslatableError if the filter is not a members filter.
 */
export function clearMembersFilter(filter: Filter) {
  if (!isMembersFilter(filter)) {
    throw new TranslatableError('errors.notAMembersFilter');
  }
  const {
    attribute,
    config: { guid, backgroundFilter, collapsed },
  } = filter;
  return createIncludeAllFilter(attribute, guid, backgroundFilter, collapsed);
}

/**
 * Checks whether a filter is a members filter with no members selected.
 *
 * @param filter - Filter to check.
 * @returns `true` if the filter includes all members.
 */
export function isIncludeAllFilter(filter: Filter) {
  return 'members' in filter && (filter as MembersFilter).members.length === 0;
}

/**
 * Whether two attributes have the same expression and granularity. Two calculated dimensions are
 * the same only when their raw formulas are equal, context keys included.
 *
 * @param attributeA - The first attribute.
 * @param attributeB - The second attribute.
 * @returns `true` when the expressions and granularities are equal.
 */
export function hasSameExpressionAndGranularity(attributeA: Attribute, attributeB: Attribute) {
  return (
    attributeA.expression === attributeB?.expression &&
    (attributeA as DimensionalLevelAttribute).granularity ===
      (attributeB as DimensionalLevelAttribute).granularity
  );
}

/**
 * Whether two attributes are the same element.
 *
 * Two calculated dimensions are compared by their compare id (formula with resolved context keys,
 * plus granularity): Fusion gives each copy of one calculated dimension its own random context
 * keys, so a dashboard filter and a widget's own copy have different raw formulas. Any other
 * attribute is compared by expression and granularity.
 *
 * @param attributeA - The first attribute.
 * @param attributeB - The second attribute.
 * @returns `true` when both attributes are the same element.
 * @internal
 */
export function isSameAttribute(attributeA: Attribute, attributeB: Attribute) {
  if (
    MetadataTypes.isCalculatedAttribute(attributeA) &&
    MetadataTypes.isCalculatedAttribute(attributeB)
  ) {
    return getAttributeCompareId(attributeA) === getAttributeCompareId(attributeB);
  }
  return hasSameExpressionAndGranularity(attributeA, attributeB);
}
