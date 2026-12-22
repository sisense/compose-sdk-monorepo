import type { Filter, FilterRelations } from '@sisense/sdk-data';
import {
  type FunctionCall,
  isFilterRelations,
  parseComposeCodeToFunctionCall,
} from '@sisense/sdk-data';

import type { NlqTranslationError, NlqTranslationResult } from '../../../types.js';
import { toCustomFilterFromSavedJaql } from './pass-through-jaql-filter.js';

const UNKNOWN_ERROR_MESSAGE = 'Unknown error';

/**
 * Says why a filter has no compose code to translate. A filter read from saved JAQL that the SDK
 * cannot model is kept as a pass-through filter, which carries the JAQL and no compose code; the
 * message names it by its JAQL title (or dimension), since the reader (a person or a model) knows
 * the filter by that, not by its compose code. Without either it falls back to the position.
 *
 * @param filter - The filter without compose code.
 * @param label - What the filter is, as the message names it (`Filter`, `Highlight filter`).
 * @param index - Its position in the array translated.
 * @returns The error message.
 */
const missingComposeCodeMessage = (filter: Filter, label: string, index: number): string => {
  // Saved JAQL of a formula- or measure-based filter can lack both, whatever its type says.
  const savedJaql = filter.config?.originalFilterJaql;
  const savedName = savedJaql?.title || savedJaql?.dim;
  if (savedName) {
    return `${label} "${savedName}" uses a JAQL filter the SDK cannot represent`;
  }
  return `${label} at index ${index} (${
    (filter as { name?: string }).name ?? 'unnamed'
  }) is missing composeCode`;
};

/**
 * Translates CSDK Filter array or FilterRelations to NLQ JSON format (FunctionCall array).
 *
 * Parses composeCode directly to FunctionCall format. The composeCode contains [[delimiters]]
 * around names that need normalization, which are stripped at the final step in translateQueryToJSON.
 *
 * @param filters - Filter array or FilterRelations object.
 * @returns `NlqTranslationResult<FunctionCall[]>` with array of FunctionCall objects or
 *   structured errors.
 * @sisenseInternal
 */
export function translateFiltersToJSON(
  filters: Filter[] | FilterRelations | undefined,
): NlqTranslationResult<FunctionCall[]> {
  if (!filters) {
    return { success: true, data: [] };
  }

  const errors: NlqTranslationError[] = [];

  // Handle FilterRelations (single object with composeCode containing the entire expression)
  if (isFilterRelations(filters)) {
    if (!filters.composeCode) {
      return {
        success: false,
        errors: [
          {
            path: 'filters',
            input: filters,
            message: `FilterRelations is missing composeCode. Operator: ${
              filters.operator || 'unknown'
            }`,
          },
        ],
      };
    }

    try {
      // Parse composeCode directly - delimiters stripped at end in translateQueryToJSON
      const functionCall = parseComposeCodeToFunctionCall(filters.composeCode);
      return { success: true, data: [functionCall] };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : UNKNOWN_ERROR_MESSAGE;
      return {
        success: false,
        errors: [
          {
            path: 'filters',
            input: filters,
            message: `Failed to parse composeCode for FilterRelations: ${errorMessage}. ComposeCode: '${filters.composeCode}'`,
          },
        ],
      };
    }
  }

  // Handle Filter array
  const results: FunctionCall[] = [];
  filters.forEach((savedFilter, index) => {
    // A filter CSDK could not classify is written as a custom JAQL filter on its dimension.
    const filter = savedFilter.composeCode
      ? savedFilter
      : toCustomFilterFromSavedJaql(savedFilter) ?? savedFilter;
    if (!filter.composeCode) {
      errors.push({
        path: `filters[${index}]`,
        input: filter,
        message: missingComposeCodeMessage(filter, 'Filter', index),
      });
      return;
    }

    try {
      // Parse composeCode directly - delimiters stripped at end in translateQueryToJSON
      const functionCall = parseComposeCodeToFunctionCall(filter.composeCode);
      results.push(functionCall);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : UNKNOWN_ERROR_MESSAGE;
      errors.push({
        path: `filters[${index}]`,
        input: filter,
        message: `Failed to parse composeCode for filter at index ${index}: ${errorMessage}. ComposeCode: '${filter.composeCode}'`,
      });
    }
  });

  return errors.length > 0 ? { success: false, errors } : { success: true, data: results };
}

/**
 * Translates CSDK Filter array to NLQ JSON format (FunctionCall array).
 *
 * Parses composeCode directly to FunctionCall format. The composeCode contains [[delimiters]]
 * around names that need normalization, which are stripped at the final step in translateQueryToJSON.
 * Same as translateFiltersToJSON but specifically for highlights array.
 *
 * @param highlights - Array of CSDK Filter objects.
 * @returns `NlqTranslationResult<FunctionCall[]>` with array of FunctionCall objects or
 *   structured errors.
 */
export function translateHighlightsToJSON(
  highlights: Filter[] | undefined,
): NlqTranslationResult<FunctionCall[]> {
  if (!highlights) {
    return { success: true, data: [] };
  }

  const results: FunctionCall[] = [];
  const errors: NlqTranslationError[] = [];

  highlights.forEach((savedFilter, index) => {
    const filter = savedFilter.composeCode
      ? savedFilter
      : toCustomFilterFromSavedJaql(savedFilter) ?? savedFilter;
    if (!filter.composeCode) {
      errors.push({
        path: `highlights[${index}]`,
        input: filter,
        message: missingComposeCodeMessage(filter, 'Highlight filter', index),
      });
      return;
    }

    try {
      // Parse composeCode directly - delimiters stripped at end in translateQueryToJSON
      const functionCall = parseComposeCodeToFunctionCall(filter.composeCode);
      results.push(functionCall);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : UNKNOWN_ERROR_MESSAGE;
      errors.push({
        path: `highlights[${index}]`,
        input: filter,
        message: `Failed to parse composeCode for highlight filter at index ${index}: ${errorMessage}. ComposeCode: '${filter.composeCode}'`,
      });
    }
  });

  return errors.length > 0 ? { success: false, errors } : { success: true, data: results };
}
