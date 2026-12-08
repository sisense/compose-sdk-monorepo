import type { Filter, FilterRelations } from '@sisense/sdk-data';
import { convertDataSource } from '@sisense/sdk-data';

import type { PivotTableProps } from '@/props.js';

import type { NlqTranslationError } from '../../types.js';
import type { NlqTranslationOptions, NlqTranslationResult } from '../../types.js';
import { translateFiltersFromJSONWithSchemaIndex } from '../constructs/filters/translate-filters-from-json.js';
import { translateHighlightsFromJSON } from '../constructs/filters/translate-filters-from-json.js';
import { createSchemaIndex } from '../shared/utils/schema-index.js';
import { collectTranslationErrors } from '../shared/utils/translation-helpers.js';
import type { PivotTableInput } from '../types.js';
import {
  translatePivotTableDataOptionsFromJSON,
  validatePivotTableJSONStructure,
} from './helpers/index.js';

/**
 * Translates NLQ PivotTableJSON format to CSDK pivot table props.
 * Direction: JSON → CSDK.
 *
 * @param input - PivotTableInput object containing pivotTableJSON and data schema context.
 * @param _options - The widget types the JSON is translated against. Accepted so that every
 *   from-JSON translator takes the same optional second argument, and read by none of the pivot
 *   table's own translation: its data options keys are fixed (`rows`, `columns`, `values`,
 *   `grandTotals`), not projected from a widget type's slots.
 * @returns NlqTranslationResult with PivotTableProps or errors.
 * @sisenseInternal
 */
export const translatePivotTableFromJSON = (
  input: PivotTableInput,
  _options?: NlqTranslationOptions,
): NlqTranslationResult<PivotTableProps> => {
  const { data: pivotTableJSON, context } = input;
  const { dataSource, tables } = context;

  // Phase 1: Validate top-level structure
  const { normalized, errors: structureErrors } = validatePivotTableJSONStructure(pivotTableJSON);
  if (structureErrors.length > 0) {
    return { success: false, errors: structureErrors };
  }

  const schemaIndex = createSchemaIndex(tables);
  const translationErrors: NlqTranslationError[] = [];

  // Translate dataOptions
  const dataOptions = translatePivotTableDataOptionsFromJSON(
    normalized.dataOptions,
    { dataSource, schemaIndex },
    translationErrors,
  );

  // Translate filters if present
  let filters: Filter[] | FilterRelations | null = null;
  if (normalized.filters && normalized.filters.length > 0) {
    filters = collectTranslationErrors<Filter[] | FilterRelations>(
      () =>
        translateFiltersFromJSONWithSchemaIndex({
          data: normalized.filters || [],
          context: { dataSource, schemaIndex },
        }),
      translationErrors,
    );
  }

  // Translate highlights if present
  let highlights: Filter[] | null = null;
  if (normalized.highlights && normalized.highlights.length > 0) {
    highlights = collectTranslationErrors<Filter[]>(
      () =>
        translateHighlightsFromJSON({
          data: normalized.highlights || [],
          context: { dataSource, schemaIndex },
        }),
      translationErrors,
    );
  }

  if (translationErrors.length > 0 || dataOptions === null) {
    return {
      success: false,
      errors: translationErrors,
    };
  }

  const result: PivotTableProps = {
    dataSet: convertDataSource(dataSource),
    dataOptions,
    ...(normalized.styleOptions && { styleOptions: normalized.styleOptions }),
    ...(filters && { filters }),
    ...(highlights && { highlights }),
  };

  return {
    success: true,
    data: result,
  };
};
