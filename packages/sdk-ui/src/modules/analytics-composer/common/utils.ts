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

export function toKebabCase(str: string): string {
  return str
    .replace(/\s+/g, '-') // Replace whitespace with hyphens
    .replace(/([a-z])([A-Z])/g, '$1-$2') // Convert camelCase to kebab-case
    .toLowerCase(); // Convert to lowercase
}

export function capitalizeFirstLetter(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Sanitize ID of a dimension.
 *
 * @param str - Input string.
 * @return Sanitized ID.
 */
export function sanitizeDimensionId(str: string) {
  // Regular expression pattern to match [table.column (Calendar)]
  const regex = /\[(.+?)\s\(Calendar\)\]/;

  // Replace [table.column (Calendar)] with [table.column]
  return str.replace(regex, '[$1]').trim();
}

export function validateQueryModel(model: any): SimpleQueryModel {
  if (!model) {
    throw new TranslatableError('errors.emptyModel');
  } else if (!model.metadata) {
    throw new TranslatableError('errors.missingMetadata');
  } else if (!model.model) {
    throw new TranslatableError('errors.missingModelTitle');
  }

  return model;
}

export function isEmptyQueryModel(queryModel: ExpandedQueryModel | undefined | null): boolean {
  return !queryModel || !queryModel.jaql.datasource.title || !queryModel.jaql.metadata.length;
}

export function validateChartType(chartType: DynamicChartType | 'pivot' | 'pivot2') {
  const ALLOWED_TYPES = [...ALL_CHART_TYPES, 'pivot', 'pivot2'] as const;

  if (!ALLOWED_TYPES.includes(chartType))
    throw new TranslatableError('errors.chartTypeNotSupported', { chartType });
}

function isPivotTableWidgetPropsLocal(props: any): props is PivotTableWidgetProps {
  return 'widgetType' in props && props.widgetType === 'pivot';
}

function hasExpressionWithParentheses(column: any): boolean {
  return 'column' in column && column.column?.expression && /\(.*\)/.test(column.column.expression);
}

export function checkIfMeasuresExist(
  props: ChartWidgetProps | PivotTableWidgetProps | ExecuteQueryParams | ExecutePivotQueryParams,
): boolean {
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
        ('size' in props.dataOptions &&
          props.dataOptions.size !== undefined &&
          hasExpressionWithParentheses(props.dataOptions.size))
      );
    if (props.chartType === 'areamap')
      return (
        'geo' in props.dataOptions &&
        isNonEmptyArray(props.dataOptions.geo) &&
        'color' in props.dataOptions &&
        isNonEmptyArray(props.dataOptions.color!)
      );
    return 'value' in props.dataOptions && isNonEmptyArray(props.dataOptions.value as []);
  }

  return hasMeasuresOrValues;
}

export function isNonEmptyArray<T>(array: T[]): boolean {
  return Array.isArray(array) && array.length > 0;
}

/**
 * Removes the first empty line or string if the next line contains "import *" or "import {".
 *
 * The `stringifyExtraImports` function can return an empty string if there are no measures or filters, then
 * `filterFactory` or `measureFactory` are not required for import.
 * In our code templates, we use the `{{extraImportsString}}` placeholder, and
 * if it is replaced with an empty string, our tests may break.
 * This function ensures that such invalid empty lines before imports are removed to maintain proper formatting.
 *
 * @param input - The populated template.
 * @returns The modified string with the first empty line removed if the next line contains "import *" or "import {". If no such condition is met, the input remains unchanged.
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
 * quoteUnsafeKeys({ "user-id": true, normalKey: 42 })
 * // => { '"user-id"': true, normalKey: 42 }
 */
export function quoteUnsafeKeys<T extends Record<string, any>>(obj: T): Record<string, any> {
  const isSafeKey = (key: string): boolean => /^[$A-Z_][0-9A-Z_$]*$/i.test(key);

  if ('composeCode' in obj) {
    return obj;
  }

  const result: Record<string, any> = {};

  for (const [key, value] of Object.entries(obj)) {
    const newKey = isSafeKey(key) ? key : `"${key}"`;
    result[newKey] = value;
  }

  return result;
}
