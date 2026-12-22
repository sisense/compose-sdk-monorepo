import type {
  ExecutePivotQueryParams,
  ExecuteQueryParams,
} from '@/domains/query-execution/index.js';
import type { DynamicChartType } from '@/domains/visualizations/core/chart-options-processor/translations/types.js';
import { ALL_CHART_TYPES } from '@/domains/visualizations/core/chart-options-processor/translations/types.js';
import type { ChartWidgetProps } from '@/domains/widgets/components/chart-widget/types';
import type { PivotTableWidgetProps } from '@/domains/widgets/components/pivot-table-widget/types';
import { TranslatableError } from '@/infra/translation/translatable-error';

import type { ExpandedQueryModel, SimpleQueryModel } from '../types.js';

/**
 * Converts a string to kebab case: whitespace and camelCase boundaries become hyphens.
 *
 * @param str - The string to convert.
 * @returns The kebab-case string, lowercased.
 */
export function toKebabCase(str: string): string {
  return str
    .replace(/\s+/g, '-') // Replace whitespace with hyphens
    .replace(/([a-z])([A-Z])/g, '$1-$2') // Convert camelCase to kebab-case
    .toLowerCase(); // Convert to lowercase
}

/**
 * Capitalizes the first letter of a string.
 *
 * @param str - The string.
 * @returns The string with its first character in upper case.
 */
export function capitalizeFirstLetter(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Sanitize ID of a dimension.
 *
 * @param str - Input string.
 * @returns Sanitized ID.
 */
export function sanitizeDimensionId(str: string) {
  // Regular expression pattern to match [table.column (Calendar)]
  const regex = /\[(.+?)\s\(Calendar\)\]/;

  // Replace [table.column (Calendar)] with [table.column]
  return str.replace(regex, '[$1]').trim();
}

/**
 * Checks that a query model has metadata and a data model title.
 *
 * @param model - The query model to check.
 * @returns The same model, typed as a simple query model.
 * @throws TranslatableError if the model is empty or lacks `metadata` or `model`.
 */
export function validateQueryModel(model: unknown): SimpleQueryModel {
  // only `metadata` and `model` are checked; the rest of the model is taken on trust
  const candidate = model as Partial<SimpleQueryModel> | null | undefined;
  if (!candidate) {
    throw new TranslatableError('errors.emptyModel');
  } else if (!candidate.metadata) {
    throw new TranslatableError('errors.missingMetadata');
  } else if (!candidate.model) {
    throw new TranslatableError('errors.missingModelTitle');
  }

  return candidate as SimpleQueryModel;
}

/**
 * Checks whether an expanded query model is missing, has no data source title or has no metadata.
 *
 * @param queryModel - The expanded query model.
 * @returns `true` if the query model is empty.
 */
export function isEmptyQueryModel(queryModel: ExpandedQueryModel | undefined | null): boolean {
  return !queryModel || !queryModel.jaql.datasource.title || !queryModel.jaql.metadata.length;
}

/**
 * Checks that a chart type is supported.
 *
 * @param chartType - The chart type, or `'pivot'` / `'pivot2'` for a pivot table.
 * @throws TranslatableError if the chart type is not supported.
 */
export function validateChartType(chartType: DynamicChartType | 'pivot' | 'pivot2') {
  const ALLOWED_TYPES = [...ALL_CHART_TYPES, 'pivot', 'pivot2'] as const;

  if (!ALLOWED_TYPES.includes(chartType))
    throw new TranslatableError('errors.chartTypeNotSupported', { chartType });
}

/** The props `checkIfMeasuresExist` accepts. */
type MeasureCheckProps =
  | ChartWidgetProps
  | PivotTableWidgetProps
  | ExecuteQueryParams
  | ExecutePivotQueryParams;

function isPivotTableWidgetPropsLocal(props: MeasureCheckProps): props is PivotTableWidgetProps {
  return 'widgetType' in props && props.widgetType === 'pivot';
}

/**
 * Tells whether a data option wraps a column whose expression has parentheses, as a measure's
 * does.
 *
 * @param dataOption - A data option from widget props.
 * @returns `true` when `dataOption.column.expression` is a string with parentheses.
 */
function hasExpressionWithParentheses(dataOption: unknown): boolean {
  if (typeof dataOption !== 'object' || dataOption === null || !('column' in dataOption)) {
    return false;
  }
  const { column } = dataOption;
  return (
    typeof column === 'object' &&
    column !== null &&
    'expression' in column &&
    typeof column.expression === 'string' &&
    /\(.*\)/.test(column.expression)
  );
}

/**
 * Checks whether widget props or query params include a measure.
 *
 * What counts depends on the chart type: for a table, a column whose expression has parentheses;
 * for a box plot, never.
 *
 * @param props - The chart widget props, pivot table widget props or query params.
 * @returns `true` if a measure is present.
 */
export function checkIfMeasuresExist(props: MeasureCheckProps): boolean {
  const hasMeasuresOrValues =
    ('measures' in props && isNonEmptyArray(props.measures as [])) ||
    ('values' in props && isNonEmptyArray(props.values as []));

  // for pivot table widget
  if (isPivotTableWidgetPropsLocal(props)) {
    return 'values' in props.dataOptions && isNonEmptyArray(props.dataOptions.values as []);
  }

  if ('chartType' in props) {
    if (props.chartType === 'indicator') {
      return (
        ('value' in props.dataOptions && isNonEmptyArray(props.dataOptions.value as [])) ||
        ('secondary' in props.dataOptions && isNonEmptyArray(props.dataOptions.secondary as []))
      );
    }
    if (props.chartType === 'table') {
      if (!('columns' in props.dataOptions) || !isNonEmptyArray(props.dataOptions.columns))
        return false;
      const columns = props.dataOptions.columns;
      return columns.some((column) => hasExpressionWithParentheses(column));
    }
    if (props.chartType === 'boxplot') {
      return false;
    }
    if (props.chartType === 'scatter') {
      return (
        ('x' in props.dataOptions &&
          props.dataOptions.x !== undefined &&
          hasExpressionWithParentheses(props.dataOptions.x)) ||
        ('y' in props.dataOptions &&
          props.dataOptions.y !== undefined &&
          hasExpressionWithParentheses(props.dataOptions.y)) ||
        ('size' in props.dataOptions && props.dataOptions.size !== undefined)
      );
    }
    if (props.chartType === 'scattermap')
      return (
        ('colorBy' in props.dataOptions &&
          props.dataOptions.colorBy !== undefined &&
          hasExpressionWithParentheses(props.dataOptions.colorBy)) ||
        ('details' in props.dataOptions &&
          props.dataOptions.details !== undefined &&
          hasExpressionWithParentheses(props.dataOptions.details)) ||
        // `size` is always a measure, as in the scatter branch above.
        ('size' in props.dataOptions && props.dataOptions.size !== undefined)
      );
    if (props.chartType === 'areamap')
      return (
        'geo' in props.dataOptions &&
        isNonEmptyArray(props.dataOptions.geo) &&
        'color' in props.dataOptions &&
        isNonEmptyArray(props.dataOptions.color)
      );
    return 'value' in props.dataOptions && isNonEmptyArray(props.dataOptions.value as []);
  }

  return hasMeasuresOrValues;
}

/**
 * Checks whether a value is an array with at least one item.
 *
 * @param array - The value to check.
 * @returns `true` if it is a non-empty array.
 */
export function isNonEmptyArray<T>(array: T[] | undefined): boolean {
  return Array.isArray(array) && array.length > 0;
}

/**
 * Removes the first empty line or string if the next line starts with `import *` or `import {`.
 *
 * The `stringifyExtraImports` function can return an empty string if there are no measures or filters, then
 * `filterFactory` or `measureFactory` are not required for import.
 * In our code templates, we use the `{{extraImportsString}}` placeholder, and
 * if it is replaced with an empty string, our tests may break.
 * This function ensures that such invalid empty lines before imports are removed to maintain proper formatting.
 *
 * @param input - The populated template.
 * @returns The string without its first empty line followed by an import line, or the input
 *   unchanged when there is none.
 */
export function removeEmptyLineBeforeImport(input: string) {
  const lines = input.split('\n');

  for (let i = 0; i < lines.length - 1; i++) {
    if (lines[i].trim() === '') {
      // Check if the current line is empty
      const nextLine = lines[i + 1].trim();
      // Check if the next line contains "import *" or "import {"
      if (nextLine.startsWith('import *') || nextLine.startsWith('import {')) {
        lines.splice(i, 1); // Remove the empty line
        break; // Stop after removing the first match
      }
    }
  }

  return lines.join('\n');
}

/**
 * Returns a new object where any "unsafe" keys (i.e., keys that contain
 * characters not allowed in JavaScript dot notation — such as spaces, slashes, dashes, etc.)
 * are wrapped in double quotes.
 *
 * If the object contains a `composeCode` field, it is returned as-is without modification.
 *
 * Safe keys (valid JS identifiers) are left unchanged.
 *
 * @param obj - The input object with arbitrary string keys.
 * @returns A new object with the same values, but with unsafe keys wrapped in quotes,
 *          unless the object has a `composeCode` field.
 *
 * @example
 * ```ts
 * quoteUnsafeKeys({ "user-id": true, normalKey: 42 })
 * // => { '"user-id"': true, normalKey: 42 }
 * ```
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- callers rely on the untyped result; typing it needs a wider refactor
export function quoteUnsafeKeys<T extends object>(obj: T): Record<string, any> {
  const isSafeKey = (key: string): boolean => /^[$A-Z_][0-9A-Z_$]*$/i.test(key);

  if ('composeCode' in obj) {
    return obj;
  }

  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj)) {
    const newKey = isSafeKey(key) ? key : `"${key}"`;
    result[newKey] = value;
  }

  return result;
}
