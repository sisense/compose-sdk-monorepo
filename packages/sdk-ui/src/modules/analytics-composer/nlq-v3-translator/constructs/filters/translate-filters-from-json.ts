import type { Filter, FilterRelations, FilterRelationsNode } from '@sisense/sdk-data';
import {
  filterFactory,
  isLevelAttribute,
  isMembersFilter,
  simplifyFilterConfig,
} from '@sisense/sdk-data';

import type {
  NlqTranslationError,
  NlqTranslationErrorContext,
  NlqTranslationResult,
} from '../../../types.js';
import {
  combineEntriesOnOneColumn,
  normalizeFilterNode,
} from '../../shared/expression/normalize-filter-json.js';
import { processNode } from '../../shared/expression/process-node.js';
import { mergeTranslatedFilters } from '../../shared/utils/merge-translated-filters.js';
import { createSchemaIndex } from '../../shared/utils/schema-index.js';
import { validateNoDuplicateMembers } from '../../shared/validation/datetime-member-validation.js';
import { normalizeMemberForGranularity } from '../../shared/validation/normalize-member-for-granularity.js';
import type {
  FiltersFunctionCallInput,
  FiltersInput,
  FiltersTranslationInput,
  HighlightsFunctionCallInput,
  HighlightsInput,
} from '../../types.js';
import {
  isFilterElement,
  isFilterRelationsElement,
  isFunctionCall,
  isFunctionCallArray,
} from '../../types.js';

const UNKNOWN_ERROR_MSG = 'Unknown error';

/**
 * Normalizes a date members filter's values to its level and drops default config values.
 *
 * @param filter - A translated filter.
 * @param pathPrefix - Path used in error messages.
 * @param combined - True for a filter combined from several caller entries: values that only
 *   repeat after normalization (`'2012'` and `'2012-01-01T00:00:00'` on Years) are merged instead
 *   of reported, since each entry was valid on its own.
 * @returns The post-processed filter.
 */
function postProcessFilter(filter: Filter, pathPrefix = 'filters', combined = false) {
  const { attribute, config } = filter;
  if (isMembersFilter(filter) && isLevelAttribute(attribute)) {
    const { granularity } = attribute;
    const normalized = filter.members.map((member) =>
      normalizeMemberForGranularity(String(member), granularity),
    );
    const members = combined ? [...new Set(normalized)] : normalized;
    validateNoDuplicateMembers(members, pathPrefix);

    // Simplify config to remove default values before passing to filterFactory.members()
    // This ensures composeCode doesn't include config when all values match defaults
    const simplifiedConfig = simplifyFilterConfig(config);
    const configToPass = Object.keys(simplifiedConfig).length === 0 ? undefined : simplifiedConfig;

    return filterFactory.members(attribute, members, configToPass);
  }
  return filter;
}

function isFilterRelationsNode(node: FilterRelationsNode): node is FilterRelations {
  return (
    !Array.isArray(node) &&
    'operator' in node &&
    (node.operator === 'AND' || node.operator === 'OR') &&
    'left' in node &&
    'right' in node
  );
}

function postProcessFilterRelationsNode(
  node: FilterRelationsNode,
  pathPrefix: string,
): FilterRelationsNode {
  if (Array.isArray(node)) {
    return node.map((item, index) =>
      postProcessFilterRelationsNode(item, `${pathPrefix}[${index}]`),
    ) as Filter[];
  }
  if (isFilterRelationsNode(node)) {
    return {
      ...node,
      left: postProcessFilterRelationsNode(node.left, `${pathPrefix}.left`),
      right: postProcessFilterRelationsNode(node.right, `${pathPrefix}.right`),
    };
  }
  return postProcessFilter(node, pathPrefix);
}

function postProcessFilterRelations(
  filterRelations: FilterRelations,
  pathPrefix: string,
): FilterRelations {
  return {
    ...filterRelations,
    left: postProcessFilterRelationsNode(filterRelations.left, `${pathPrefix}.left`),
    right: postProcessFilterRelationsNode(filterRelations.right, `${pathPrefix}.right`),
  };
}

function postProcessFilters(
  filters: (Filter | FilterRelations)[],
  origins: readonly NlqTranslationErrorContext[],
): { data: Filter[] | FilterRelations | null; errors: NlqTranslationError[] } {
  const errors: NlqTranslationError[] = [];
  let mergedFilters: Filter[] | FilterRelations = [];

  filters.forEach((filter, index) => {
    const { path: itemPath, input } = origins[index];
    if (isFilterRelationsElement(filter)) {
      try {
        mergedFilters = mergeTranslatedFilters(
          mergedFilters,
          postProcessFilterRelations(filter, itemPath),
        );
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : UNKNOWN_ERROR_MSG;
        errors.push({ path: itemPath, input, message: errorMsg });
      }
      return;
    }
    // A combined entry's input lists the caller entries it came from.
    const combined = Array.isArray(input);
    try {
      mergedFilters = mergeTranslatedFilters(mergedFilters, [
        postProcessFilter(filter, itemPath, combined),
      ]);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : UNKNOWN_ERROR_MSG;
      errors.push({ path: itemPath, input, message: errorMsg });
    }
  });

  return {
    data: errors.length > 0 ? null : mergedFilters,
    errors,
  };
}

const INVALID_FILTERS_JSON_MSG =
  "Invalid filters JSON. Expected an array of function calls with 'function' and 'args' properties.";

/**
 * The one error for filters JSON that is not an array, shared by both entry points.
 *
 * @param input - The filters JSON as received.
 * @returns A failed translation result with a single `filters` error.
 */
function invalidFiltersJSONResult(
  input: unknown,
): NlqTranslationResult<Filter[] | FilterRelations> {
  return {
    success: false,
    errors: [{ path: 'filters', input, message: INVALID_FILTERS_JSON_MSG }],
  };
}

/** Per-entry input: entries are checked one by one, so a bad entry is reported at its index. */
type FilterEntriesInput = Omit<FiltersFunctionCallInput, 'data'> & { data: readonly unknown[] };

/**
 * Translate an array of JSON objects to filters.
 *
 * @param input - The filter entries with the data source and its schema index.
 * @returns A result with a `Filter[]` or `FilterRelations` object, or the errors of every entry
 *   that failed.
 * @example
 * ```json
 * [
 *   {
 *     "function": "filterFactory.logic.or",
 *     "args": [
 *       {
 *         "function": "filterFactory.startsWith",
 *         "args": ["DM.Country.Country", "A"]
 *       },
 *       {
 *         "function": "filterFactory.measureGreaterThan",
 *         "args": [
 *           {
 *             "function": "measureFactory.sum",
 *             "args": ["DM.Commerce.Revenue", "Total Revenue"]
 *           },
 *           1000
 *         ]
 *       }
 *     ]
 *   }
 * ]
 * ```
 *
 * is translated to the following FilterRelations object (the dimensional names resolve to
 * attributes):
 *
 * ```ts
 * filterFactory.logic.or(
 *   filterFactory.startsWith(DM.Country.Country, 'A'),
 *   filterFactory.measureGreaterThan(
 *     measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue'),
 *     1000,
 *   ),
 * );
 * ```
 */
export const translateFiltersFromJSONFunctionCall = (
  input: FilterEntriesInput,
): NlqTranslationResult<Filter[] | FilterRelations> => {
  // Rewrite shapes Fusion cannot hold or query, then combine top-level entries on one column.
  // Each entry keeps the caller's index and JSON, so errors point at what the caller sent.
  const entries = combineEntriesOnOneColumn(
    input.data.map((entry, index) => ({
      index,
      original: entry,
      node: isFunctionCall(entry) ? normalizeFilterNode(entry) : entry,
    })),
  );
  const { dataSource, schemaIndex } = input.context;
  const filters: (Filter | FilterRelations)[] = [];
  const origins: NlqTranslationErrorContext[] = [];
  const errors: NlqTranslationError[] = [];

  // Process each filter and collect errors instead of throwing
  entries.forEach(({ index, original, node }) => {
    const context: NlqTranslationErrorContext = {
      path: `filters[${index}]`,
      input: original,
    };
    if (!isFunctionCall(node)) {
      errors.push({
        ...context,
        message: "Expected a function call with 'function' and 'args' properties.",
      });
      return;
    }
    try {
      const filter = processNode({
        data: node,
        context: { dataSource, schemaIndex, pathPrefix: '' },
      });
      if (!isFilterRelationsElement(filter) && !isFilterElement(filter)) {
        errors.push({ ...context, message: `Invalid filter JSON` });
      } else {
        filters.push(filter);
        origins.push(context);
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : UNKNOWN_ERROR_MSG;
      errors.push({ ...context, message: errorMsg });
    }
  });

  if (errors.length > 0) {
    return { success: false, errors };
  }

  const postProcessResult = postProcessFilters(filters, origins);
  // `data` is null exactly when there are errors.
  if (postProcessResult.errors.length > 0 || postProcessResult.data === null) {
    return { success: false, errors: postProcessResult.errors };
  }

  return { success: true, data: postProcessResult.data };
};

/**
 * Translate an array of JSON objects to filters.
 * Direction: JSON → CSDK.
 *
 * @param input - FiltersInput object.
 * @returns `NlqTranslationResult<Filter[] | FilterRelations>`.
 */
export const translateFiltersFromJSONWithSchemaIndex = (
  input: FiltersInput,
): NlqTranslationResult<Filter[] | FilterRelations> => {
  const { data: filtersJSON } = input;
  const { dataSource, schemaIndex } = input.context;
  if (!filtersJSON) {
    return { success: true, data: [] };
  }

  if (!isFunctionCallArray(filtersJSON)) {
    return invalidFiltersJSONResult(filtersJSON);
  }

  return translateFiltersFromJSONFunctionCall({
    data: filtersJSON,
    context: { dataSource, schemaIndex },
  });
};

/**
 * Translate a JSON array of filter function calls to filters, resolving columns against the given
 * tables. Independent filters stay a `Filter[]`; `filterFactory.logic.and` / `or` entries produce
 * `FilterRelations`. Errors are returned, not thrown: per entry at `filters[i]`, including an entry
 * that is not a function call; `data` that is not an array, or `context.tables` that is not an
 * array, is one error.
 * Direction: JSON → CSDK.
 *
 * @example
 * ```ts
 * const result = translateFiltersFromJSON({
 *   data: [
 *     { function: 'filterFactory.members', args: ['DM.Category.Category', ['Apple Mac Desktops']] },
 *     { function: 'filterFactory.members', args: ['DM.Country.Country', ['United States']] },
 *   ],
 *   context: { dataSource, tables },
 * });
 * if (result.success) {
 *   // result.data: Filter[] | FilterRelations
 * }
 * ```
 * @param input - Filters JSON with the data source and its tables.
 * @returns The filters, or the errors of every entry that failed.
 * @sisenseInternal
 */
export const translateFiltersFromJSON = (
  input: FiltersTranslationInput,
): NlqTranslationResult<Filter[] | FilterRelations> => {
  const { data, context } = input;
  if (!context || !Array.isArray(context.tables)) {
    return {
      success: false,
      errors: [
        {
          path: 'context.tables',
          input: context?.tables,
          message: 'Invalid context. Expected tables to be an array of data model tables.',
        },
      ],
    };
  }
  if (data === undefined || data === null) {
    return { success: true, data: [] };
  }
  if (!Array.isArray(data)) {
    return invalidFiltersJSONResult(data);
  }
  return translateFiltersFromJSONFunctionCall({
    data,
    context: { dataSource: context.dataSource, schemaIndex: createSchemaIndex(context.tables) },
  });
};

/**
 * Translate an array of highlight function calls to filters, collecting an error per entry that
 * fails instead of throwing.
 *
 * @param input - The highlight function calls with the data source and its schema index.
 * @returns A result with the highlight filters, or the errors of every entry that failed.
 */
export const translateHighlightsFromJSONFunctionCall = (
  input: HighlightsFunctionCallInput,
): NlqTranslationResult<Filter[]> => {
  const { data: highlightsJSON } = input;
  const { dataSource, schemaIndex } = input.context;
  const results: Filter[] = [];
  const errors: NlqTranslationError[] = [];

  // Process each highlight and collect errors instead of throwing
  highlightsJSON.forEach((filterJSON, index) => {
    const context: NlqTranslationErrorContext = {
      path: `highlights[${index}]`,
      input: filterJSON,
    };
    try {
      const filter = processNode({
        data: filterJSON,
        context: { dataSource, schemaIndex, pathPrefix: '' },
      });
      if (!isFilterElement(filter)) {
        errors.push({ ...context, message: `Invalid filter JSON` });
      } else {
        results.push(postProcessFilter(filter, `highlights[${index}]`));
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : UNKNOWN_ERROR_MSG;
      errors.push({ ...context, message: errorMsg });
    }
  });

  return errors.length > 0 ? { success: false, errors } : { success: true, data: results };
};

/**
 * Translate an array of JSON objects to highlights.
 * Direction: JSON → CSDK.
 *
 * @param input - HighlightsInput object.
 * @returns `NlqTranslationResult<Filter[]>`.
 */
export const translateHighlightsFromJSON = (
  input: HighlightsInput,
): NlqTranslationResult<Filter[]> => {
  const { data: highlightsJSON } = input;
  const { dataSource, schemaIndex } = input.context;

  if (!highlightsJSON) {
    return { success: true, data: [] };
  }

  if (!isFunctionCallArray(highlightsJSON)) {
    return {
      success: false,
      errors: [
        {
          path: 'highlights',
          input: highlightsJSON,
          message:
            "Invalid highlights JSON. Expected an array of function calls with 'function' and 'args' properties.",
        },
      ],
    };
  }

  return translateHighlightsFromJSONFunctionCall({
    data: highlightsJSON,
    context: { dataSource, schemaIndex },
  });
};
