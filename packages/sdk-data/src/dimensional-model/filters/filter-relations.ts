import cloneDeep from 'lodash-es/cloneDeep.js';
import isArray from 'lodash-es/isArray.js';

import { TranslatableError } from '../../translation/translatable-error.js';
import { readStoredGranularity } from '../attributes/date-level-jaql.js';
import type {
  Attribute,
  BaseMeasure,
  CalculatedMeasure,
  DateLevelJaql,
  Filter,
  FilterRelations,
  FilterRelationsJaql,
  FilterRelationsJaqlNode,
  FilterRelationsModel,
  FilterRelationsModelBracketNode,
  FilterRelationsModelCascadeNode,
  FilterRelationsModelIdNode,
  FilterRelationsModelNode,
  FilterRelationsNode,
  Measure,
} from '../interfaces.js';
import { isLevelAttribute } from '../interfaces.js';
import { isDimensionalCalculatedMeasure } from '../measures/measures.js';
import { MetadataTypes } from '../types.js';
import * as filterFactory from './factory.js';
import {
  isCascadingFilter,
  isDateMeasureMembersFilter,
  isDateMeasureRelativeFilter,
  isMeasureFilter,
  isMeasureRankingFilter,
} from './filters.js';

/**
 * Type guard for checking if the provided filters are FilterRelations.
 *
 * @example
 * A dashboard's filters can come back as a flat array or, when the user has grouped filters
 * with AND/OR logic in Fusion, as a `FilterRelations` tree. Use `isFilterRelations` to branch
 * and flatten the tree into a plain list either way:
 *
 * ```ts
 * import { Filter, FilterRelations, filterFactory, isFilterRelations } from '@sisense/sdk-data';
 * import * as DM from './sample-ecommerce';
 *
 * // A relations tree's `left`/`right` nodes can themselves be a Filter, a Filter[], or a
 * // nested FilterRelations, so walk it structurally rather than re-checking with the guard
 * // (whose signature only accepts the top-level `Filter[] | FilterRelations` shape).
 * function flattenNode(node: Filter | Filter[] | FilterRelations): Filter[] {
 *   if (Array.isArray(node)) {
 *     return node;
 *   }
 *   if ('operator' in node) {
 *     return [...flattenNode(node.left), ...flattenNode(node.right)];
 *   }
 *   return [node];
 * }
 *
 * function flattenFilters(filters: Filter[] | FilterRelations): Filter[] {
 *   return isFilterRelations(filters) ? flattenNode(filters) : filters;
 * }
 *
 * const dashboardFilters: FilterRelations = {
 *   operator: 'AND',
 *   left: filterFactory.members(DM.Commerce.Gender, ['Female']),
 *   right: {
 *     operator: 'OR',
 *     left: filterFactory.members(DM.Commerce.AgeRange, ['0-18']),
 *     right: filterFactory.members(DM.Commerce.AgeRange, ['19-24']),
 *   },
 * };
 *
 * const allFilters = flattenFilters(dashboardFilters);
 * // [Gender filter, AgeRange 0-18 filter, AgeRange 19-24 filter]
 * ```
 *
 * @param filters - The filters to check.
 * @returns `true` if the filters are FilterRelations, `false` otherwise.
 * @group Filter Utilities
 */
export function isFilterRelations(
  filters: Filter[] | FilterRelations | undefined,
): filters is FilterRelations {
  return (
    !!filters &&
    'operator' in filters &&
    (filters.operator === 'AND' || filters.operator === 'OR') &&
    !!filters.right &&
    !!filters.left
  );
}

/**
 * Rules of filter relations - logical operators of how filters are related to each other.
 *
 * @internal
 */
export type FilterRelationsRules = FilterRelationsRule | FilterRelationsRuleNode | null;

/** @internal */
export type FilterRelationsRule = {
  left: FilterRelationsRuleNode;
  right: FilterRelationsRuleNode;
  operator: 'AND' | 'OR';
};

/** @internal */
export type FilterRelationsRuleIdNode = { instanceid: string };

/** @internal */
export type FilterRelationsRuleNode = FilterRelationsRule | FilterRelationsRuleIdNode;

/**
 * Filter action types.
 *
 * @internal
 */
export type FilterAction =
  | { type: 'add'; payload: Filter }
  | { type: 'remove'; payload: Filter }
  | { type: 'replace'; payload: { prevFilter: Filter; newFilter: Filter } };

/**
 * Merges source filters with target filters and recalculates relations.
 *
 * @param sourceFilters - The source filters or filter relations to merge.
 * @param targetFilters - The target filters or filter relations to merge with.
 * @returns Updated source filters merged with target filters. If the source filters are FilterRelations, the relations are recalculated.
 * @internal
 */
export function mergeFiltersOrFilterRelations(
  sourceFilters: Filter[] | FilterRelations = [],
  targetFilters: Filter[] | FilterRelations = [],
): Filter[] | FilterRelations {
  if (!isFilterRelations(sourceFilters) && !isFilterRelations(targetFilters)) {
    return mergeFilters(sourceFilters, targetFilters);
  }

  const { filters: pureSourceFilters, relations: sourceRelations } =
    splitFiltersAndRelations(sourceFilters);
  const pureTargetFilters = getFiltersArray(targetFilters);
  const mergedFilters = mergeFilters(pureSourceFilters, pureTargetFilters);

  const mergedRelations = calculateNewRelations(pureSourceFilters, sourceRelations, mergedFilters);

  return combineFiltersAndRelations(mergedFilters, mergedRelations);
}

/**
 * Error thrown when an unknown node type is encountered in filter relations.
 *
 * @internal
 */
export class UnknownRelationsNodeError extends Error {
  constructor() {
    super('Broken filter relations. Unknown node type.');
  }
}

/**
 * Splits filters or filter relations into filters and relations rules.
 *
 * @param filtersOrFilterRelations - A flat filters array or a filter relations tree to split.
 * @returns The filters and the relations rules that reference them by GUID. A flat array comes
 *   back unchanged (duplicates kept) with `relations: null`; a tree yields its distinct filters in
 *   traversal order; `undefined` yields no filters and `relations: null`.
 * @throws {@link UnknownRelationsNodeError} When the tree contains a node that is neither a
 *   filter nor a relations node.
 * @internal
 */
export function splitFiltersAndRelations(
  filtersOrFilterRelations: Filter[] | FilterRelations | undefined,
): {
  filters: Filter[];
  relations: FilterRelationsRules;
} {
  if (!filtersOrFilterRelations) {
    return { filters: [], relations: null };
  }
  if (isArray(filtersOrFilterRelations)) {
    return { filters: filtersOrFilterRelations, relations: null };
  }
  const filtersSet = new Set<Filter>();
  function traverse(node: FilterRelationsNode): FilterRelationsRuleNode {
    if (isFilterNode(node)) {
      filtersSet.add(node);
      return { instanceid: node.config.guid };
    }
    if (isFilterRelations(node)) {
      const left = traverse(node.left);
      const right = traverse(node.right);
      return { left, right, operator: node.operator };
    }
    throw new UnknownRelationsNodeError();
  }

  const relations = traverse(filtersOrFilterRelations);

  return {
    filters: Array.from(filtersSet),
    relations,
  };
}

/**
 * Returns pure filters array from the given filters or filter relations.
 *
 * @param filtersOrFilterRelations - A flat filters array or a filter relations tree.
 * @returns The filters of the input with the relations dropped, or an empty array for
 *   `undefined`.
 * @internal
 */
export function getFiltersArray(
  filtersOrFilterRelations: Filter[] | FilterRelations | undefined,
): Filter[] {
  if (!filtersOrFilterRelations) {
    return [];
  }
  return splitFiltersAndRelations(filtersOrFilterRelations).filters;
}

/**
 * Combines filters and relations into a single FilterRelations object.
 * If the relations are empty or relations are trivial (single node), the filters are returned as is.
 *
 * @param filters - The filters that the relations reference by GUID.
 * @param relations - The relations rules to rebuild the tree from.
 * @returns A filter relations tree with each rule node replaced by its filter, or the `filters`
 *   array unchanged when there are no relations or only a single node.
 * @internal
 */
export function combineFiltersAndRelations(
  filters: Filter[],
  relations: FilterRelationsRules,
): Filter[] | FilterRelations {
  if (!relations || isTrivialSingleNodeRelations(relations)) {
    return filters;
  }

  const resultRelations = traverse(relations);

  return isFilterNode(resultRelations) ? [resultRelations] : resultRelations;

  function traverse(node: FilterRelationsRuleNode): Filter | FilterRelations {
    if (isRelationsRuleIdNode(node)) {
      const filter = filters.find(({ config }) => config.guid === node.instanceid);
      if (!filter) {
        throw new Error(
          `Broken filter relations. No filter with GUID "${node.instanceid}" among the filters.`,
        );
      }
      return filter;
    }
    if (isRelationsRule(node)) {
      const func = node.operator === 'AND' ? filterFactory.logic.and : filterFactory.logic.or;
      return func(traverse(node.left), traverse(node.right));
    }
    throw new UnknownRelationsNodeError();
  }
}

/**
 * Type guard for checking if a node is a single relations node (trivial case when relations are needless).
 *
 * @param relations - The relations rules to check.
 * @returns `true` when the relations consist of a single filter ID node and no operator.
 * @internal
 */
export function isTrivialSingleNodeRelations(
  relations: FilterRelationsRules,
): relations is FilterRelationsRuleIdNode {
  return !!relations && 'instanceid' in relations;
}

/** Flags controlling how {@link calculateNewRelations} diffs the filters. */
type CalculateNewRelationsOptions = {
  /**
   * When `true`, a new filter on the same attribute as an existing one (but with a different
   * GUID) is treated as an in-place replacement rather than a remove + add pair, preserving the
   * original relation tree structure.
   */
  shouldReplaceSameAttributeFilters?: boolean;
};

/**
 * Calculates new relations based on the changes in filters.
 *
 * @param prevFilters - The previous array of filters that the relations were built for.
 * @param prevRelations - The previous relation rules.
 * @param newFilters - The updated array of filters to build new relations for.
 * @param options - Optional flags controlling how the diff is computed; see
 *   {@link CalculateNewRelationsOptions}.
 * @returns The relations rules updated for the added, removed and replaced filters; the previous
 *   relations when nothing changed, or `null` when there were no previous relations.
 * @internal
 */
export function calculateNewRelations(
  prevFilters: Filter[],
  prevRelations: FilterRelationsRules,
  newFilters: Filter[],
  options: CalculateNewRelationsOptions = {},
): FilterRelationsRules {
  // If there are no previous relations - no need to recalculate them
  if (prevRelations === null) {
    return null;
  }
  const performedActions = diffFilters(
    prevFilters,
    newFilters,
    options.shouldReplaceSameAttributeFilters,
  );
  if (performedActions.length === 0) {
    return prevRelations;
  }
  return performedActions.reduce<FilterRelationsRules>((relations, action) => {
    switch (action.type) {
      case 'add':
        return addFilterToRelations(action.payload, relations);
      case 'remove':
        return removeFilterFromRelations(action.payload, relations);
      case 'replace':
        return getRelationsWithReplacedFilter(
          relations,
          action.payload.prevFilter,
          action.payload.newFilter,
        );
    }
  }, prevRelations);
}

/**
 * Compares two filters and determines if they are equal in terms of relations.
 *
 * @param filter1 - The first filter.
 * @param filter2 - The second filter.
 * @returns `true` when both filters have the same GUID, so they map to the same relations node.
 */
function areFiltersEqualForRelations(filter1: Filter, filter2: Filter): boolean {
  return filter1.config.guid === filter2.config.guid;
}

/**
 * Replaces a filter in the relations tree with a new filter.
 *
 * @param relations - The relations rules to update.
 * @param filterToReplace - The filter whose GUID node is replaced.
 * @param newFilter - The filter whose GUID takes the replaced node's place.
 * @returns A new relations tree with every node of `filterToReplace` pointing to `newFilter`, the
 *   same structure otherwise, or `null` when `relations` is empty.
 * @internal
 */
export function getRelationsWithReplacedFilter(
  relations: FilterRelationsRules,
  filterToReplace: Filter,
  newFilter: Filter,
): FilterRelationsRules {
  if (!relations) {
    return null;
  }

  const replacedRelations = traverse(relations);
  return replacedRelations;

  function traverse(node: FilterRelationsRuleNode): FilterRelationsRuleNode {
    if (isRelationsRuleIdNode(node)) {
      return node.instanceid === filterToReplace.config.guid
        ? { instanceid: newFilter.config.guid }
        : node;
    }
    if (isRelationsRule(node)) {
      return {
        left: traverse(node.left),
        right: traverse(node.right),
        operator: node.operator,
      };
    }
    throw new UnknownRelationsNodeError();
  }
}

/**
 * Compares two arrays of Filter objects and determines the actions needed
 * to transform prevFilters into newFilters.
 *
 * When `shouldReplaceSameAttributeFilters` is enabled, a new filter whose attribute matches
 * an existing one (same `getFilterCompareId`) but has a different GUID is emitted as a single
 * `replace` action instead of a `remove` + `add` pair. This preserves the relation tree node
 * at the original position rather than appending the new filter with AND at the root.
 * The disabled existing filters are excluded from the same-attribute replacement check
 * and will therefore never be replaced in-place.
 *
 * @param prevFilters - The original array of filters.
 * @param newFilters - The updated array of filters.
 * @param shouldReplaceSameAttributeFilters - Optional flag to enable same-attribute filter replacement.
 * @returns An array of FilterAction objects representing the changes.
 */
function diffFilters(
  prevFilters: Filter[],
  newFilters: Filter[],
  shouldReplaceSameAttributeFilters = false,
): FilterAction[] {
  const actions: FilterAction[] = [];

  // Track which filters from each side have already been matched to avoid double-counting.
  const matchedPrevFilters = new Set<number>();
  const matchedNewFilters = new Set<number>();

  if (shouldReplaceSameAttributeFilters) {
    prevFilters.forEach((prevFilter, prevIdx) => {
      // Disabled filters are never eligible for in-place replacement.
      if (prevFilter.config.disabled) {
        return;
      }

      // Look for a new filter on the same attribute with a different GUID.
      const newIdx = newFilters.findIndex(
        (newFilter, idx) =>
          !matchedNewFilters.has(idx) &&
          !areFiltersEqualForRelations(prevFilter, newFilter) &&
          getFilterCompareId(prevFilter) === getFilterCompareId(newFilter),
      );

      if (newIdx !== -1) {
        actions.push({ type: 'replace', payload: { prevFilter, newFilter: newFilters[newIdx] } });
        matchedPrevFilters.add(prevIdx);
        matchedNewFilters.add(newIdx);
      }
    });
  }

  // Removals: prev filters not matched by GUID in new filters (and not already handled as replace).
  prevFilters.forEach((prevFilter, prevIdx) => {
    if (matchedPrevFilters.has(prevIdx)) return;
    const existsInNew = newFilters.some((newFilter) =>
      areFiltersEqualForRelations(prevFilter, newFilter),
    );
    if (!existsInNew) {
      actions.push({ type: 'remove', payload: prevFilter });
    }
  });

  // Additions: new filters not matched by GUID in prev filters (and not already handled as replace).
  newFilters.forEach((newFilter, newIdx) => {
    if (matchedNewFilters.has(newIdx)) return;
    const existsInPrev = prevFilters.some((prevFilter) =>
      areFiltersEqualForRelations(newFilter, prevFilter),
    );
    if (!existsInPrev) {
      actions.push({ type: 'add', payload: newFilter });
    }
  });

  return actions;
}

/**
 * Adds a filter to root of relations tree as a new node connected with AND operator.
 * If the relations tree is empty, the filter is added as the root node.
 *
 * @param filter - The filter to add.
 * @param relations - The relations rules to add the filter to.
 * @returns New relations rules with the filter's node ANDed to the previous root, or the filter's
 *   node alone when `relations` is empty.
 */
function addFilterToRelations(
  filter: Filter,
  relations: FilterRelationsRules,
): FilterRelationsRules {
  if (!relations) {
    return { instanceid: filter.config.guid };
  }

  return {
    left: relations,
    right: { instanceid: filter.config.guid },
    operator: 'AND',
  };
}

/**
 * Removes a filter from the relations tree.
 * If the filter is not found, the relations tree is returned as is.
 *
 * @param filter - The filter whose node is removed, matched by GUID.
 * @param relations - The relations rules to remove the filter from.
 * @returns The relations rules without the filter's node, where an operator left with one operand
 *   collapses to that operand; `null` when no node remains.
 */
function removeFilterFromRelations(
  filter: Filter,
  relations: FilterRelationsRules,
): FilterRelationsRules {
  if (!relations) {
    return null;
  }

  if (isTrivialSingleNodeRelations(relations)) {
    return relations.instanceid === filter.config.guid ? null : relations;
  }

  if (!isRelationsRule(relations)) {
    throw new UnknownRelationsNodeError();
  }

  const leftAfterRemoval = removeFilterFromRelations(filter, relations.left);
  const rightAfterRemoval = removeFilterFromRelations(filter, relations.right);

  // with one side removed, the other side (or null, when both are removed) takes the node's place
  if (leftAfterRemoval === null) {
    return rightAfterRemoval;
  }

  if (rightAfterRemoval === null) {
    return leftAfterRemoval;
  }

  return {
    left: leftAfterRemoval,
    right: rightAfterRemoval,
    operator: relations.operator,
  };
}

/**
 * Converts filter relations model from Fusion to internal CSDK filter relations rules.
 *
 * @param filterRelationsModel - The Fusion filter relations model, or one of its nodes.
 * @param filters - The filters the model refers to, used to resolve a cascading node to its
 *   cascading filter.
 * @returns The equivalent relations rules with brackets dropped and each cascade collapsed to its
 *   cascading filter's GUID, or `null` when no model is given.
 * @throws Error When a cascade's cascading filter is not in `filters` or a node type is unknown.
 * @internal
 */
export function convertFilterRelationsModelToRelationRules(
  filterRelationsModel: FilterRelationsModel | FilterRelationsModelNode | undefined,
  filters: Filter[],
): FilterRelationsRules {
  if (!filterRelationsModel) {
    return null;
  }

  function traverse(
    node: FilterRelationsModel | FilterRelationsModelNode,
  ): FilterRelationsRuleNode {
    if (isModelIdNode(node)) {
      return { instanceid: node.instanceId };
    }
    if (isModelBracketNode(node)) {
      return traverse(node.value);
    }
    if (isModelRelationNode(node)) {
      const newNode: FilterRelationsRule = {
        operator: node.operator,
        left: traverse(node.left),
        right: traverse(node.right),
      };
      return newNode;
    }
    if (isModelCascadeNode(node)) {
      // CSDK filter relations model work with cascading filters as with a single node.
      const cascadingFilterForThisCascade = filters.find((filter) => {
        if (!isCascadingFilter(filter)) {
          return false;
        }
        const levelIds = filter.filters.map((f) => f.config.guid);
        return node.levels.every((levelFilter) => levelIds.includes(levelFilter.instanceId));
      });
      if (cascadingFilterForThisCascade) {
        return { instanceid: cascadingFilterForThisCascade.config.guid };
      }
      throw new Error('Broken filter relations model. Cascading filter not found.');
    }
    throw new Error('Broken filter relations model. Unknown node type.');
  }

  return traverse(filterRelationsModel);
}

function isModelIdNode(
  node: FilterRelationsModel | FilterRelationsModelNode,
): node is FilterRelationsModelIdNode {
  return 'instanceId' in node;
}
function isModelBracketNode(
  node: FilterRelationsModel | FilterRelationsModelNode,
): node is FilterRelationsModelBracketNode {
  return 'value' in node;
}
function isModelRelationNode(
  node: FilterRelationsModel | FilterRelationsModelNode,
): node is FilterRelationsModel {
  return 'operator' in node;
}
function isModelCascadeNode(
  node: FilterRelationsModel | FilterRelationsModelNode,
): node is FilterRelationsModelCascadeNode {
  return 'levels' in node && isArray(node.levels);
}

/**
 * Type guard for checking if a relations rules node is a leaf that references a filter by GUID.
 *
 * @param node - The relations rules node to check.
 * @returns `true` when the node has an `instanceid` (a filter reference), not an operator.
 * @internal
 */
export function isRelationsRuleIdNode(
  node: FilterRelationsRuleNode,
): node is FilterRelationsRuleIdNode {
  return 'instanceid' in node;
}
/**
 * Type guard for checking if a relations rules node is an AND/OR operator node.
 *
 * @param node - The relations rules node to check.
 * @returns `true` when the node has an `operator` with `left` and `right` operands.
 * @internal
 */
export function isRelationsRule(node: FilterRelationsRuleNode): node is FilterRelationsRule {
  return 'operator' in node;
}

function isFilterNode(node: FilterRelationsNode): node is Filter {
  return 'config' in node && 'guid' in node.config;
}

/**
 * Wraps a nested {@link FilterRelationsModel} child in `ParenthesizedLogicalExpression` so Fusion
 * receives explicit grouping for any logical subgroup (same or mixed AND/OR). Identifier and
 * bracket nodes are left unchanged.
 *
 * @param child - The operand of a `LogicalExpression` node.
 * @returns The child wrapped in a `ParenthesizedLogicalExpression` when it is a
 *   `LogicalExpression`, otherwise the child itself.
 */
function wrapNestedLogicalSubgroupForFusion(
  child: FilterRelationsModelNode,
): FilterRelationsModelNode {
  if (child.type === 'LogicalExpression') {
    return {
      type: 'ParenthesizedLogicalExpression',
      value: child,
    };
  }
  return child;
}

/**
 * Ensures every nested logical subtree under a {@link FilterRelationsModel} is wrapped in
 * `ParenthesizedLogicalExpression` (covers same-operator chains and mixed AND/OR precedence).
 *
 * Idempotent: safe to call on an already-parenthesized model.
 *
 * @param node - The filter relations model node to process.
 * @returns A new model in which every logical operand of a `LogicalExpression` is parenthesized;
 *   identifier nodes are returned as is.
 * @throws TranslatableError When the node has an unknown `type`.
 * @internal
 */
export function parenthesizeNestedLogicalSubgroupsInFilterRelationsModel(
  node: FilterRelationsModelNode,
): FilterRelationsModelNode {
  if (node.type === 'Identifier' || node.type === 'CascadingIdentifier') {
    return node;
  }
  if (node.type === 'ParenthesizedLogicalExpression') {
    return {
      type: 'ParenthesizedLogicalExpression',
      value: parenthesizeNestedLogicalSubgroupsInFilterRelationsModel(node.value),
    };
  }
  if (node.type === 'LogicalExpression') {
    const left = parenthesizeNestedLogicalSubgroupsInFilterRelationsModel(node.left);
    const right = parenthesizeNestedLogicalSubgroupsInFilterRelationsModel(node.right);
    return {
      type: 'LogicalExpression',
      operator: node.operator,
      left: wrapNestedLogicalSubgroupForFusion(left),
      right: wrapNestedLogicalSubgroupForFusion(right),
    };
  }
  return assertUnreachableFilterRelationsModelNode(node);
}

function assertUnreachableFilterRelationsModelNode(value: never): FilterRelationsModelNode {
  throw new TranslatableError('errors.filter.unexpectedFilterRelationsModelNode', {
    node: JSON.stringify(value),
  });
}

/**
 * Converts internal CSDK filter relations rules to filter relations model for Fusion.
 *
 * @param filterRelationRules - The relations rules to convert.
 * @param filters - The filters the rules refer to, used to expand a cascading filter's node into
 *   a `CascadingIdentifier` of its level filters.
 * @returns The Fusion filter relations model with nested logical subgroups parenthesized, or
 *   `undefined` when there are no rules.
 * @throws Error When the rules contain an unknown node type.
 * @internal
 */
export function filterRelationRulesToFilterRelationsModel(
  filterRelationRules: FilterRelationsRules,
  filters: Filter[],
): FilterRelationsModel | FilterRelationsModelNode | undefined {
  if (!filterRelationRules) {
    return undefined;
  }

  function traverse(node: FilterRelationsRuleNode): FilterRelationsModelNode {
    if (isRelationsRuleIdNode(node)) {
      // Check if this instanceid corresponds to a cascading filter
      const filter = filters.find((f) => f.config.guid === node.instanceid);
      if (filter && isCascadingFilter(filter)) {
        // Build a CascadingIdentifier node
        const levels = filter.filters.map((levelFilter) => ({
          type: 'Identifier' as const,
          instanceId: levelFilter.config.guid,
        }));
        return {
          type: 'CascadingIdentifier',
          levels,
        };
      } else {
        // Build an Identifier node
        return {
          type: 'Identifier',
          instanceId: node.instanceid,
        };
      }
    }
    if (isRelationsRule(node)) {
      return {
        type: 'LogicalExpression',
        operator: node.operator,
        left: traverse(node.left),
        right: traverse(node.right),
      };
    }
    throw new Error('Unknown node type in filter relations rules.');
  }

  return parenthesizeNestedLogicalSubgroupsInFilterRelationsModel(traverse(filterRelationRules));
}

/**
 * Finds a filter by its GUID.
 *
 * @param filters - The filters to search.
 * @param guid - The GUID (`config.guid`) to look for.
 * @returns The first filter with that GUID, or `undefined` when none matches.
 * @internal
 */
export function findFilterByGuid(filters: Filter[], guid: string): Filter | undefined {
  return filters.find((filter) => filter.config.guid === guid);
}

/** @internal */
export type FilterRelationsDescription = FilterRelationsDescriptionNode[];

/** @internal */
export type FilterRelationsDescriptionNode =
  | OpenBracketDescriptionNode
  | CloseBracketDescriptionNode
  | AttributeDescriptionNode
  | OperatorDescriptionNode;

/** @internal */
export type OpenBracketDescriptionNode = {
  nodeType: 'openBracket';
};

/**
 * Type guard for checking if a filter relations description node is an opening bracket.
 *
 * @param node - The description node to check.
 * @returns `true` when the node's `nodeType` is `openBracket`.
 * @internal
 */
export function isOpenBracketDescriptionNode(
  node: FilterRelationsDescriptionNode,
): node is OpenBracketDescriptionNode {
  return node.nodeType === 'openBracket';
}

/** @internal */
export type CloseBracketDescriptionNode = {
  nodeType: 'closeBracket';
};

/**
 * Type guard for checking if a filter relations description node is a closing bracket.
 *
 * @param node - The description node to check.
 * @returns `true` when the node's `nodeType` is `closeBracket`.
 * @internal
 */
export function isCloseBracketDescriptionNode(
  node: FilterRelationsDescriptionNode,
): node is CloseBracketDescriptionNode {
  return node.nodeType === 'closeBracket';
}

/** @internal */
export type AttributeDescriptionNode = {
  nodeType: 'attribute';
  attribute: string;
};

/**
 * Type guard for checking if a filter relations description node names a filtered attribute.
 *
 * @param node - The description node to check.
 * @returns `true` when the node's `nodeType` is `attribute`.
 * @internal
 */
export function isAttributeDescriptionNode(
  node: FilterRelationsDescriptionNode,
): node is AttributeDescriptionNode {
  return node.nodeType === 'attribute';
}

/** @internal */
export type OperatorDescriptionNode = {
  nodeType: 'operator';
  operator: 'AND' | 'OR';
};
/**
 * Type guard for checking if a filter relations description node is an AND/OR operator.
 *
 * @param node - The description node to check.
 * @returns `true` when the node's `nodeType` is `operator`.
 * @internal
 */
export function isOperatorDescriptionNode(
  node: FilterRelationsDescriptionNode,
): node is OperatorDescriptionNode {
  return node.nodeType === 'operator';
}

/**
 * A quoted string literal (single or double quotes, with backslash escapes) or a bracketed reference
 * such as `[98300-A00]`. Literals are matched so that a reference-like text inside one is skipped.
 */
const LITERAL_OR_REFERENCE = /'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|\[[^\]]*\]/g;

/** The part of a calculated attribute that its compare id reads. */
type CalculatedAttributeLike = { context?: Record<string, unknown> };

/** A calculated attribute as an SDK element (`expression`) or as raw JAQL (`formula`). */
type RawCalculatedAttributeLike = CalculatedAttributeLike & {
  expression?: unknown;
  formula?: unknown;
};

/**
 * Gets the identity of one calculated-attribute context entry, or `undefined` when the entry is
 * not an attribute or a measure (for example a filter), whose identity this module cannot derive.
 *
 * An attribute entry is identified by its column and, when set, its `dateTimePart`: a calculated
 * dimension's JAQL drops the `level`, `dateTimeLevel` and `bucket` of its context entries, so the
 * formula operates on the raw column and those do not change the result, while a date-part
 * extraction is kept. A date dimension entry is identified by its column too, so it matches its
 * own levels. A raw JAQL operand (an entry not built by the SDK, such as one nested inside
 * a raw calculated dimension) is identified the same way, by its column: see
 * {@link getRawOperandCompareId}.
 *
 * @param entry - The context entry.
 * @returns The entry's compare id, or `undefined`.
 */
function getCalculatedAttributeContextEntryCompareId(entry: unknown): string | undefined {
  if (MetadataTypes.isMeasure(entry) && typeof (entry as Measure).jaql === 'function') {
    return getMeasureCompareId(entry as Measure);
  }
  if (MetadataTypes.isCalculatedAttribute(entry)) {
    // An SDK calculated attribute holds its formula in `expression`; a raw JAQL one (optionally
    // wrapped in `{ jaql }`) holds it in `formula`.
    const element = entry as RawCalculatedAttributeLike & { jaql?: unknown };
    const source: RawCalculatedAttributeLike =
      element.jaql && typeof element.jaql === 'object' ? element.jaql : element;
    const formula = source.expression || source.formula;
    return typeof formula === 'string'
      ? canonicalizeCalculatedAttributeFormula(formula, source.context)
      : undefined;
  }
  // A date dimension (an object whose `type` is a date dimension, as an SDK element or as JSON)
  // is its column, like a date level without a date-part extraction; one without an expression
  // falls through. `isDateDimension` gets `type`: on an object it tests a raw date level instead.
  if (
    entry &&
    typeof entry === 'object' &&
    MetadataTypes.isDateDimension((entry as { type?: unknown }).type)
  ) {
    const { expression } = entry as { expression?: unknown };
    if (typeof expression === 'string' && expression) return expression;
  }
  if (MetadataTypes.isAttribute(entry)) {
    const dateTimePart = isLevelAttribute(entry)
      ? entry.translateGranularityToJaql().dateTimePart
      : undefined;
    return entry.expression ? `${entry.expression}${dateTimePart ?? ''}` : undefined;
  }
  return getRawOperandCompareId(entry);
}

/** A raw JAQL operand of a calculated dimension, optionally wrapped in `{ jaql }`. */
type RawOperand = {
  dim?: unknown;
  agg?: unknown;
  dateTimePart?: unknown;
  filter?: unknown;
  formula?: unknown;
};

/**
 * Gets the identity of a raw JAQL operand by its column: `dim`, plus its `dateTimePart` when set,
 * plus `_<agg>` for a raw measure (the shape {@link getMeasureCompareId} gives a base measure). As
 * for an SDK attribute, the `level`, `dateTimeLevel` and `bucket` that the calculated dimension's
 * JAQL drops are ignored.
 *
 * An operand with a `filter` or a `formula`, or without a `dim`, has no identity derivable here
 * (two such operands on one column can differ in their filter values), so it keeps its key.
 *
 * @param entry - The context entry.
 * @returns The operand's compare id, or `undefined`.
 */
function getRawOperandCompareId(entry: unknown): string | undefined {
  if (!entry || typeof entry !== 'object') {
    return undefined;
  }
  const wrapped = (entry as { jaql?: unknown }).jaql;
  const operand: RawOperand = wrapped && typeof wrapped === 'object' ? wrapped : entry;
  if (typeof operand.dim !== 'string' || 'filter' in operand || 'formula' in operand) {
    return undefined;
  }
  const dateTimePart = typeof operand.dateTimePart === 'string' ? operand.dateTimePart : '';
  const aggregation = typeof operand.agg === 'string' ? `_${operand.agg}` : '';
  return `${operand.dim}${dateTimePart}${aggregation}`;
}

/**
 * Rewrites a calculated attribute's formula so that each context key is replaced by the identity
 * of the element it refers to.
 *
 * Context keys are arbitrary: Fusion gives every copy of a calculated dimension its own random keys
 * (`Length([98300-A00])` and `Length([A48D2-DD1])` for the same `Length([Category])`), so the raw
 * formula cannot tell two copies of one calculated dimension apart from two different ones. A key
 * whose entry has no derivable identity is left as is. All keys are replaced in one pass, so an
 * entry identity written into the formula is never itself matched as a key, and text inside a
 * quoted string literal is never replaced.
 *
 * @param formula - The calculated attribute's formula.
 * @param context - The calculated attribute's context, keyed by the references in the formula.
 * @returns The formula with resolvable context keys replaced by `{<entry compare id>}`.
 */
function canonicalizeCalculatedAttributeFormula(
  formula: string,
  context: Record<string, unknown> | undefined,
): string {
  const replacements = new Map(
    Object.entries(context ?? {}).flatMap(([key, entry]): [string, string][] => {
      const entryId = getCalculatedAttributeContextEntryCompareId(entry);
      const reference = key.startsWith('[') ? key : `[${key}]`;
      return entryId === undefined ? [] : [[reference, `{${entryId}}`]];
    }),
  );
  if (replacements.size === 0) {
    return formula;
  }
  return formula.replace(LITERAL_OR_REFERENCE, (token) => replacements.get(token) ?? token);
}

/**
 * Builds the identity string for an attribute (its `expression` plus optional `granularity`) from
 * the attribute and the JAQL it resolves to.
 *
 * Shared by {@link getAttributeCompareId}, {@link getFilterCompareId} and
 * {@link getJaqlElementCompareId} so they stay in sync; each caller supplies its own JAQL source
 * (the attribute's own JAQL, the filter's JAQL, or a query's JAQL element with no attribute).
 *
 * @param attribute - The attribute to identify; `undefined` when only a query's JAQL element is at
 *   hand.
 * @param jaql - The JAQL the attribute resolves to, read for the column, the calculated-dimension
 *   formula and the stored datetime granularity; `undefined` when none is available.
 * @returns The expression (or canonicalized calculated-dimension formula) followed by the stored
 *   granularity, if any.
 */
function buildAttributeCompareId(
  attribute: Attribute | undefined,
  jaql:
    | (DateLevelJaql & RawCalculatedAttributeLike & { dim?: string; datatype?: string })
    | undefined,
): string {
  // A calculated dimension's identity lives in its formula. Falling back to it keeps distinct
  // calculated dimensions apart, instead of all collapsing to the same compare id and being deduped
  // down to one when merged. A pass-through (generic) filter on a calculated dimension has no
  // calculated attribute, so its raw JAQL is read the same way, to keep one identity for both.
  const isCalculatedAttribute = MetadataTypes.isCalculatedAttribute(attribute);
  const expression =
    isCalculatedAttribute || MetadataTypes.isCalculatedAttribute(jaql)
      ? canonicalizeCalculatedAttributeFormula(
          attribute?.expression || (typeof jaql?.formula === 'string' ? jaql.formula : ''),
          isCalculatedAttribute ? (attribute as CalculatedAttributeLike).context : jaql?.context,
        )
      : attribute?.expression ||
        jaql?.dim ||
        (typeof jaql?.formula === 'string' ? jaql.formula : '');
  // Only a level that is stored counts: a datetime element with no level adds nothing
  const granularity =
    (attribute && isLevelAttribute(attribute) ? attribute.granularity : '') ||
    (jaql?.datatype === 'datetime' ? readStoredGranularity(jaql) ?? '' : '');

  return `${expression}${granularity}`;
}

/**
 * Gets a unique identifier for an attribute, combining its expression and granularity if available.
 *
 * Used to match filters by the attribute they target (for example filters embedded in
 * calculated-measure formulas), so that targeting by attribute and by filter instance
 * resolve to the same identity.
 *
 * @param attribute - The attribute to generate the unique identifier for.
 * @returns The unique identifier for the attribute.
 * @internal
 */
export function getAttributeCompareId(attribute: Attribute): string {
  // Some synthetic attributes lack a `jaql()` method; degrade to expression + granularity only.
  const attributeJaql = typeof attribute.jaql === 'function' ? attribute.jaql(true) : undefined;
  return buildAttributeCompareId(attribute, attributeJaql);
}

/**
 * Gets a unique identifier for the element of a JAQL query item (a dimension or a filter). It is
 * usually the identifier {@link getAttributeCompareId} gives the attribute that resolves to it.
 *
 * Used where only the query's JAQL is at hand. A calculated dimension is identified by its
 * formula with the context keys resolved, so it matches a copy of itself whose context keys
 * differ (each Fusion widget and dashboard filter gives its copy its own keys). One exception: a
 * context entry that is a calculated measure keeps its key here, so a copy holding one matches
 * only a copy with the same keys.
 *
 * @param jaql - The JAQL of the query item.
 * @returns The unique identifier for the element.
 * @internal
 */
export function getJaqlElementCompareId(
  jaql: DateLevelJaql & RawCalculatedAttributeLike & { dim?: string; datatype?: string },
): string {
  return buildAttributeCompareId(undefined, jaql);
}

/**
 * Gets a unique identifier for a measure: what it computes, never what it is called.
 *
 * A base measure is identified by its attribute (expression plus granularity, as in
 * {@link getAttributeCompareId}) and its aggregation. A calculated measure is identified by its
 * expression and the identities of its context entries. Title, format, sort and data source are
 * ignored, so the same measure carrying different labels - for example one rebuilt from a stored
 * ranking filter, which is titled with its ranking message - still compares equal.
 *
 * @param measure - The measure to generate the unique identifier for.
 * @returns The unique identifier for the measure.
 * @internal
 */
export function getMeasureCompareId(measure: Measure): string {
  if (MetadataTypes.isCalculatedMeasure(measure)) {
    const { expression, context } = measure as CalculatedMeasure;
    const contextId = Object.keys(context)
      .sort()
      .map((key) => `${key}=${getContextEntryCompareId(context[key])}`)
      .join(',');
    return `${expression}{${contextId}}`;
  }
  if (MetadataTypes.isBaseMeasure(measure)) {
    const { attribute, aggregation } = measure as BaseMeasure;
    return `${getAttributeCompareId(attribute)}_${aggregation}`;
  }
  return measure.id;
}

/**
 * Gets the identifier of one calculated-measure context entry, which is a measure or an attribute.
 *
 * @param entry - The context entry.
 * @returns The unique identifier for the entry.
 */
function getContextEntryCompareId(entry: Measure | Attribute): string {
  return MetadataTypes.isMeasure(entry)
    ? getMeasureCompareId(entry as Measure)
    : getAttributeCompareId(entry as Attribute);
}

/**
 * Gets a unique identifier for a filter, combining its attribute expression and granularity if available.
 *
 * @param filter - The filter object to generate the unique identifier for.
 * @returns The unique identifier for the filter.
 * @internal
 */
export function getFilterCompareId(filter: Filter): string {
  if (isCascadingFilter(filter)) {
    return filter.filters.map(getFilterCompareId).join('-');
  }
  // TODO: remove fallback on 'filter.jaql()' after removing temporal 'jaql()' workaround from filter translation layer
  // The filter's own JAQL (not the bare attribute's) carries the resolved datetime granularity and
  // the calculated-dimension formula, so identity is derived from it.
  const attributeCompareId = buildAttributeCompareId(filter.attribute, filter.jaql().jaql);

  // A measure filter holds the LEVEL in `attribute`, so a min-date and a max-date filter on one
  // dimension would share an identity and mergeFilters would keep only one of them.
  if (isDateMeasureMembersFilter(filter) || isDateMeasureRelativeFilter(filter)) {
    return `${filter.measure.id}_${attributeCompareId}`;
  }

  // A filter on a formula holds its first operand in `attribute`. Fusion matches widget and
  // dashboard filters by `dim`, which a formula filter has none of, so a formula filter never
  // replaces a dashboard filter on that column. Its identity is the formula with its context,
  // which already covers every operand, so the first operand (which depends on the order of the
  // context keys) is left out. A filter on a base measure keeps the column's identity: Fusion lets
  // a widget filter on SUM(X) replace a dashboard filter on X.
  if (
    (isMeasureFilter(filter) || isMeasureRankingFilter(filter)) &&
    isDimensionalCalculatedMeasure(filter.measure)
  ) {
    return `measure:${getMeasureCompareId(filter.measure)}`;
  }

  return attributeCompareId;
}

/**
 * Merges two arrays of filter objects, prioritizing 'targetFilters' over 'sourceFilters',
 * and removes duplicates based on filter compare id.
 *
 * Saves the 'sourceFilters' filters order, while adds new filters to the end of the array.
 *
 * @param sourceFilters - The source array of filter objects.
 * @param targetFilters - The target array of filter objects.
 * @returns The merged array of filter objects.
 * @internal
 */
export function mergeFilters(sourceFilters: Filter[] = [], targetFilters: Filter[] = []) {
  const filters = [...sourceFilters];

  targetFilters.forEach((filter) => {
    // filters will always have findIndex as sourceFilters fall back to an empty array
    const existingFilterIndex = filters.findIndex(
      (existingFilter) => getFilterCompareId(filter) === getFilterCompareId(existingFilter),
    );
    const isFilterAlreadyExist = existingFilterIndex !== -1;

    if (isFilterAlreadyExist) {
      filters[existingFilterIndex] = filter;
    } else {
      filters.push(filter);
    }
  });

  return filters;
}

/**
 * Replaces nodes of filter reations tree with fetched filters by instance id.
 *
 * @param filters - The filters.
 * @param highlights - The highlights.
 * @param filterRelations - Fetched filter relations.
 * @returns Filter relations with filters in nodes.
 * @internal
 */
export function getFilterRelationsFromJaql(
  filters: Filter[],
  highlights: Filter[],
  filterRelations: FilterRelationsJaql | undefined,
): FilterRelations | Filter[] {
  if (!filterRelations) {
    return filters;
  }

  // If highlights are present, nodes in filter relations reference both filters and highlights
  // and thus cannot be replaced with filters. Return filters in this case.
  if (highlights.length) {
    return filters;
  }

  const mergedFilterRelations = cloneDeep(filterRelations);

  function traverse(
    node: FilterRelationsJaqlNode | FilterRelationsNode,
  ): FilterRelationsJaqlNode | FilterRelationsNode {
    if ('instanceid' in node) {
      const filter = filters.find((filter) => filter.config.guid === node.instanceid);
      if (!filter) {
        throw new TranslatableError('errors.unknownFilterInFilterRelations', {
          filterGuid: node.instanceid,
        });
      }
      return filter;
    }
    if ('operator' in node) {
      const newNode = { operator: node.operator } as FilterRelations | FilterRelationsJaql;
      if ('left' in node) {
        newNode.left = traverse(node.left);
      }
      if ('right' in node) {
        newNode.right = traverse(node.right);
      }
      return newNode;
    }
    return node;
  }

  return traverse(mergedFilterRelations) as FilterRelations;
}

/**
 * Converts filter relations model to filter relations jaql.
 *
 * @param filterRelations - Filter relations model.
 * @returns Filter relations jaql.
 * @internal
 */
export function convertFilterRelationsModelToJaql(
  filterRelations: FilterRelationsModel | FilterRelationsModelNode | undefined,
): FilterRelationsJaql | undefined {
  if (!filterRelations) {
    return filterRelations;
  }

  const convertedFilterRelations = cloneDeep(filterRelations);

  function traverse(
    node: FilterRelationsModelNode | FilterRelationsJaqlNode,
  ): FilterRelationsModelNode | FilterRelationsJaqlNode {
    if ('instanceId' in node) {
      return { instanceid: node.instanceId };
    }
    if ('value' in node) {
      return traverse(node.value);
    }
    if ('operator' in node) {
      const newNode = { operator: node.operator } as FilterRelationsModel | FilterRelationsJaql;
      if ('left' in node) {
        newNode.left = traverse(node.left);
      }
      if ('right' in node) {
        newNode.right = traverse(node.right);
      }
      return newNode;
    }
    return node;
  }

  return traverse(convertedFilterRelations) as FilterRelationsJaql;
}
