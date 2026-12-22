import type { JaqlDataSourceForDto, Measure } from '@sisense/sdk-data';
import { isSortDirection } from '@sisense/sdk-data';
import omit from 'lodash-es/omit';

import type {
  SeriesStyle,
  ValueStyle,
} from '@/domains/visualizations/core/chart-data-options/types.js';

import type {
  NlqTranslationError,
  NlqTranslationErrorContext,
  NlqTranslationResult,
} from '../../../types.js';
import { processNode } from '../../shared/expression/process-node.js';
import { isConditionalColor } from '../../shared/utils/conditional-color.js';
import type { SchemaIndex } from '../../shared/utils/schema-index.js';
import type {
  FunctionCall,
  InternalDataSchemaContext,
  MeasuresInput,
  MeasureTranslationItem,
  StyledMeasureColumnJSON,
} from '../../types.js';
import { isFunctionCall, isMeasureElement, isStyledMeasureColumnJSON } from '../../types.js';

const UNKNOWN_ERROR_MESSAGE = 'Unknown error';

/**
 * Validates sortType for error reporting. Does not apply sort.
 *
 * @param sortType - The sort direction.
 * @param context - Error context.
 * @returns An error for an invalid sort direction; `undefined` when it is valid or absent.
 */
const validateMeasureSortType = (
  sortType: string | undefined,
  context: NlqTranslationErrorContext,
): NlqTranslationError | undefined => {
  if (!sortType) return undefined;
  if (!isSortDirection(sortType)) {
    return {
      ...context,
      message: `Invalid sort type. Expected 'sortAsc', 'sortDesc', or 'sortNone'. Got: '${sortType}'.`,
    };
  }
  return undefined;
};

/**
 * Translate a single function call to a measure.
 *
 * @param functionCall - The measure function call, e.g. `measureFactory.sum`.
 * @param context - Schema context for translation.
 * @param errorContext - Path and input attached to any error.
 * @returns A successful result with the measure, or a failed result with a single error.
 */
export const translateMeasureFromJSONFunctionCall = (
  functionCall: FunctionCall,
  context: InternalDataSchemaContext,
  errorContext: NlqTranslationErrorContext,
): NlqTranslationResult<Measure> => {
  const { dataSource, schemaIndex } = context;
  try {
    const measure = processNode({
      data: functionCall,
      context: { dataSource, schemaIndex, pathPrefix: '' },
    });
    if (!isMeasureElement(measure)) {
      return {
        success: false,
        errors: [{ ...errorContext, message: 'Invalid measure JSON' }],
      };
    }
    return { success: true, data: measure };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : UNKNOWN_ERROR_MESSAGE;
    return {
      success: false,
      errors: [{ ...errorContext, message: errorMsg }],
    };
  }
};

/**
 * Translates each formula-driven color condition's `valueMeasure` from a `FunctionCall` to a
 * {@link Measure}, so the chart can query the threshold it compares against.
 *
 * @param color - The `color` style of a styled measure column JSON item.
 * @param dataSource - Data source.
 * @param schemaIndex - Schema index.
 * @returns The color style with translated condition measures.
 * @throws Error when a condition measure is not a valid measure function call.
 */
const translateColorConditionMeasuresFromJSON = (
  color: unknown,
  dataSource: JaqlDataSourceForDto,
  schemaIndex: SchemaIndex,
): unknown => {
  if (!isConditionalColor<{ valueMeasure?: unknown }>(color)) return color;
  return {
    ...color,
    conditions: color.conditions.map((condition, index) => {
      if (condition?.valueMeasure === undefined) return condition;
      const pathPrefix = `color.conditions[${index}].valueMeasure`;
      const invalidMessage = `${pathPrefix}: Expected a measure function call (function/args).`;
      if (!isFunctionCall(condition.valueMeasure)) {
        throw new Error(invalidMessage);
      }
      const valueMeasure = processNode({
        data: condition.valueMeasure,
        context: { dataSource, schemaIndex, pathPrefix },
      });
      if (!isMeasureElement(valueMeasure)) {
        throw new Error(invalidMessage);
      }
      return { ...condition, valueMeasure };
    }),
  };
};

/**
 * Processes a single styled measure column JSON item into a measure and style.
 * Does not apply sort to the measure.
 *
 * @param styledMeasure - The styled measure column JSON object.
 * @param dataSource - Data source.
 * @param schemaIndex - Schema index.
 * @param context - Error context.
 * @returns Object with the measure, style, and any validation errors.
 */
const processStyledMeasureColumn = (
  styledMeasure: StyledMeasureColumnJSON,
  dataSource: JaqlDataSourceForDto,
  schemaIndex: SchemaIndex,
  context: NlqTranslationErrorContext,
): { measure?: Measure; style: ValueStyle & SeriesStyle; error?: NlqTranslationError } => {
  const measureElement = processNode({
    data: styledMeasure.column,
    context: { dataSource, schemaIndex, pathPrefix: '' },
  });

  if (!isMeasureElement(measureElement)) {
    return {
      style: {},
      error: { ...context, message: 'Invalid measure JSON' },
    };
  }

  const style = omit(styledMeasure, 'column') as ValueStyle & SeriesStyle;

  const sortError = validateMeasureSortType(styledMeasure.sortType, context);
  if (sortError) {
    return { measure: measureElement, style, error: sortError };
  }

  if (style.color !== undefined) {
    try {
      style.color = translateColorConditionMeasuresFromJSON(
        style.color,
        dataSource,
        schemaIndex,
      ) as ValueStyle['color'];
    } catch (error) {
      const message = error instanceof Error ? error.message : UNKNOWN_ERROR_MESSAGE;
      return { measure: measureElement, style, error: { ...context, message } };
    }
  }

  return { measure: measureElement, style };
};

/**
 * Processes a single measure JSON item into a measure and optional style.
 *
 * @param measureJSON - The measure JSON item (FunctionCall or StyledMeasureColumnJSON).
 * @param dataSource - Data source.
 * @param schemaIndex - Schema index.
 * @param context - Error context.
 * @returns Object with the measure, optional style, and any validation errors.
 */
const processMeasureItem = (
  measureJSON: FunctionCall | StyledMeasureColumnJSON | unknown,
  dataSource: JaqlDataSourceForDto,
  schemaIndex: SchemaIndex,
  context: NlqTranslationErrorContext,
): { measure?: Measure; style?: ValueStyle & SeriesStyle; error?: NlqTranslationError } => {
  if (isStyledMeasureColumnJSON(measureJSON)) {
    return processStyledMeasureColumn(measureJSON, dataSource, schemaIndex, context);
  }

  if (isFunctionCall(measureJSON)) {
    const result = translateMeasureFromJSONFunctionCall(
      measureJSON,
      { dataSource, schemaIndex },
      context,
    );
    if (!result.success) {
      return { error: result.errors[0] };
    }
    return { measure: result.data };
  }

  return {
    error: {
      ...context,
      message:
        "Invalid measure item. Expected a function call (function/args) or object with 'column' and optional 'sortType'.",
    },
  };
};

/**
 * Translates an array of JSON measure items (FunctionCall or StyledMeasureColumnJSON) to enriched format.
 *
 * Direction: JSON → CSDK.
 *
 * @param input - The measure items JSON and the schema context to translate them with.
 * @returns A successful result with the translated measures and their styles, or a failed result
 *   with an error per invalid item.
 * @example
 * ```json
 * [
 *   { "function": "measureFactory.sum", "args": ["DM.Commerce.Revenue", "Total Revenue"] },
 *   {
 *     "column": { "function": "measureFactory.sum", "args": ["DM.Commerce.Cost", "Total Cost"] },
 *     "sortType": "sortDesc"
 *   }
 * ]
 * ```
 */
export const translateMeasuresFromJSON = (
  input: MeasuresInput,
): NlqTranslationResult<MeasureTranslationItem[]> => {
  const { data: measuresJSON } = input;
  const { dataSource, schemaIndex } = input.context;

  if (!measuresJSON) {
    return { success: true, data: [] };
  }

  if (!Array.isArray(measuresJSON)) {
    return {
      success: false,
      errors: [
        {
          path: 'measures',
          input: measuresJSON,
          message: 'Invalid measures JSON. Expected an array.',
        },
      ],
    };
  }

  const results: MeasureTranslationItem[] = [];
  const errors: NlqTranslationError[] = [];

  measuresJSON.forEach((measureJSON, index) => {
    const context: NlqTranslationErrorContext = {
      path: `measures[${index}]`,
      input: measureJSON,
    };
    try {
      const result = processMeasureItem(measureJSON, dataSource, schemaIndex, context);
      if (result.error) {
        errors.push(result.error);
        return;
      }
      if (result.measure) {
        results.push(
          result.style !== undefined
            ? { measure: result.measure, style: result.style }
            : { measure: result.measure },
        );
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : UNKNOWN_ERROR_MESSAGE;
      errors.push({ ...context, message: errorMsg });
    }
  });

  return errors.length > 0 ? { success: false, errors } : { success: true, data: results };
};
