import type {
  Filter,
  FilterRelations,
  FilterRelationsJaql,
  FilterRelationsJaqlIdNode,
  FilterRelationsJaqlNode,
  FilterRelationsNode,
} from '@sisense/sdk-data';
import { isCascadingFilter } from '@sisense/sdk-data';
import flow from 'lodash-es/flow';
import isEqual from 'lodash-es/isEqual';
import isEqualWith from 'lodash-es/isEqualWith';

import { isSameAttribute } from './filters';

/**
 * Checks if the filters have changed by deep comparison.
 *
 * @param prevFilters - Previous filters.
 * @param newFilters - New filters.
 * @returns Whether the filters have changed.
 * @remarks
 * The function ignores randomly generated names of the filters.
 */
export function isFiltersChanged(
  prevFilters: Filter[] | undefined,
  newFilters: Filter[] | undefined,
): boolean {
  // if both filters are undefined, nothing has changed
  if (prevFilters === undefined && newFilters === undefined) {
    return false;
  }
  // if one of the filters is undefined, and other not - changed
  if (prevFilters === undefined || newFilters === undefined) {
    return true;
  }
  // if the length of the filters is different - changed
  if (prevFilters.length !== newFilters.length) {
    return true;
  }
  // if both filters are empty - nothing has changed

  if (prevFilters.length === 0 && newFilters.length === 0) {
    return false;
  }
  // compare filters with ignoring randomly generated names
  // if filters at some index in the two arrays do not equal,
  // return true (filters have changed)
  return prevFilters.some(
    (prevFilter, i) => !isEqualWith(prevFilter, newFilters[i], areFiltersEqual),
  );
}

/**
 * Checks whether two filters are on the same attribute.
 *
 * @param filterA - The first filter.
 * @param filterB - The second filter.
 * @returns `true` if the filters have the same attribute.
 */
export function haveSameAttribute(filterA: Filter, filterB: Filter) {
  return isSameAttribute(filterA.attribute, filterB.attribute);
}

/**
 * Compare filters with ignoring randomly generated things.
 *
 * @param filterA - The first filter.
 * @param filterB - The second filter.
 * @returns `true` if the filters are equal apart from their name, guid and tile collapse state.
 *   Cascading filters are compared by their effective levels, which take the root's `disabled` and
 *   `locked`, so stored levels that differ only in those two values do not count as a difference.
 */
export function areFiltersEqual(filterA: Filter, filterB: Filter): boolean {
  const withCleaning = flow(withEffectiveLevels, withoutName, withoutGuid, withoutTileCollapsed);
  return isEqual(withCleaning(filterA), withCleaning(filterB));
}

/**
 * Replaces a cascading filter's stored levels with its effective ones, which carry the root
 * `disabled` and `locked`. Two cascading filters with the same effective levels then compare equal
 * whether or not those values were also written into the levels they were built with. Must run
 * first: the later steps spread the filter into a plain object, which has no `filters` getter.
 *
 * @param filter - Filter to normalize.
 * @returns The filter, with a cascading filter's `_filters` replaced by its `filters`.
 */
function withEffectiveLevels(filter: Filter): Filter {
  const levels = isCascadingFilter(filter) ? filter.filters : undefined;
  return levels ? Object.assign({ ...filter }, { _filters: levels }) : filter;
}

/**
 * Removes the randomly generated name from the filter.
 *
 * @param filter - Filter to clean.
 * @returns The filter with an empty name.
 */
function withoutName(filter: Filter): Filter {
  return {
    ...filter,
    name: '',
  };
}

/**
 * Removes the filter tile expand state, which does not affect the query, including from cascading
 * levels.
 *
 * @param filter - Filter to clean.
 * @returns The filter without `config.collapsed` and the Fusion copy in `config.originalFilterJaql`.
 */
function withoutTileCollapsed(filter: Filter): Filter {
  const { originalFilterJaql } = filter.config;
  // Set on both compared sides, so a missing flag equals an undefined one without a deep clone
  const cleaned: Filter = {
    ...filter,
    config: {
      ...filter.config,
      collapsed: undefined,
      ...(originalFilterJaql && {
        originalFilterJaql: { ...originalFilterJaql, collapsed: undefined },
      }),
    },
  };
  return isCascadingFilter(filter)
    ? Object.assign(cleaned, { _filters: filter._filters.map(withoutTileCollapsed) })
    : cleaned;
}

/**
 * Removes the randomly generated guid from the filter.
 *
 * @param filter - Filter to clean.
 * @returns The filter with an empty guid.
 */
function withoutGuid(filter: Filter): Filter {
  return {
    ...filter,
    config: {
      ...filter.config,
      guid: '',
    },
  };
}

/**
 * Checks if filter relations have changed by deep comparison.
 *
 * @param prevFilters - Previous filters.
 * @param newFilters - New filters.
 * @param prevRelations - Previous relations.
 * @param newRelations - New relations.
 * @returns Whether filter relations have changed.
 * @remarks
 * The function ignores node swaps since this does not affect logical result.
 */
export function isRelationsChanged(
  prevFilters: Filter[] | undefined,
  newFilters: Filter[] | undefined,
  prevRelations: FilterRelations | FilterRelationsJaql | undefined,
  newRelations: FilterRelations | FilterRelationsJaql | undefined,
): boolean {
  // if both relations are undefined, nothing has changed
  if (prevRelations === undefined && newRelations === undefined) {
    return false;
  }
  // if one of the relations is undefined, and other not - changed
  if ([prevRelations, newRelations].some((relations) => relations === undefined)) {
    return true;
  }

  // check if trees are equal
  function areRelationsEqual(
    prevTreeNode: FilterRelationsNode | FilterRelationsJaqlNode | undefined,
    newTreeNode: FilterRelationsNode | FilterRelationsJaqlNode | undefined,
  ): boolean {
    const prevRelationNode = prevTreeNode as FilterRelations;
    const prevFilterNode = prevTreeNode as FilterRelationsJaqlIdNode;
    const newRelationNode = newTreeNode as FilterRelations;
    const newFilterNode = newTreeNode as FilterRelationsJaqlIdNode;

    // if both nodes are undefined - equal
    if (prevTreeNode === undefined && newTreeNode === undefined) {
      return true;
    }

    // if only one of the nodes is undefined - not equal
    if ([prevTreeNode, newTreeNode].some((node) => node === undefined)) {
      return false;
    }

    // if nodes have differrent operators or one node is a filter and another is a relation - not equal
    if (prevRelationNode.operator !== newRelationNode.operator) {
      return false;
    }

    // if both nodes are filters - compare them, if they are not equal - trees are not equal
    // since node has just filter uuid that will be different on every generation, actual filter comparison is done
    if (prevFilterNode.instanceid && newFilterNode.instanceid) {
      return !isFiltersChanged(
        prevFilters?.filter((filter) => filter.config.guid === prevFilterNode.instanceid),
        newFilters?.filter((filter) => filter.config.guid === newFilterNode.instanceid),
      );
    }

    // if both nodes are relations - recursively compare subtrees
    // if nodes are swapped (left -> right), logic does not change
    return (
      (areRelationsEqual(prevRelationNode.left, newRelationNode.left) &&
        areRelationsEqual(prevRelationNode.right, newRelationNode.right)) ||
      (areRelationsEqual(prevRelationNode.left, newRelationNode.right) &&
        areRelationsEqual(prevRelationNode.right, newRelationNode.left))
    );
  }

  // if trees are not equal - relations changed
  return !areRelationsEqual(prevRelations, newRelations);
}
