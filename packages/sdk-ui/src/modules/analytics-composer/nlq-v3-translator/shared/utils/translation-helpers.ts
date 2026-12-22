/**
 * Translation result and JSON helpers.
 */
import type {
  DataSource,
  Filter,
  FilterRelations,
  FilterRelationsNode,
  JSONObject,
} from '@sisense/sdk-data';
import { isFilterRelations } from '@sisense/sdk-data';

import type { NlqTranslationError, NlqTranslationResult } from '../../../types.js';
import type { DataSourceJSON } from '../../types.js';

type WithOptionalToJSON = {
  toJSON?: () => JSONObject;
};

/**
 * Serializes a CSDK data source to NLQ JSON (title string only).
 *
 * @param dataSource - Widget or dashboard data source.
 * @returns Data source title for JSON output.
 */
export function translateDataSourceToJSON(dataSource: DataSource): DataSourceJSON {
  return typeof dataSource === 'string' ? dataSource : dataSource.title;
}

/**
 * Returns a JSON-friendly snapshot for translation error reporting.
 * Uses `toJSON()` when present (CSDK Attribute/Measure); otherwise returns the value as-is.
 *
 * @param value - The value to snapshot.
 * @returns The result of `value.toJSON()`, or the value itself.
 */
export function toNlqErrorInput(value: WithOptionalToJSON | unknown): unknown {
  if (typeof value === 'object' && value !== null && 'toJSON' in value) {
    const withToJSON = value as WithOptionalToJSON;
    if (typeof withToJSON.toJSON === 'function') {
      return withToJSON.toJSON();
    }
  }
  return value;
}

/**
 * Recursively strips [[delimiters]] from all strings in a JSON structure.
 * Transforms "DM.[[Commerce Sales]].[[Order Date]]" → "DM.Commerce Sales.Order Date".
 *
 * Accepts NLQ output shapes (e.g. ChartJSON) that are JSON-serializable at runtime but are not
 * assignable to sdk-data `JSONValue` because of `Record<string, unknown>` style fields.
 *
 * @param value - The value to process.
 * @returns The value with all [[delimiters]] stripped from strings.
 */
export function stripDelimitersFromJson<T>(value: T): T {
  if (typeof value === 'string') {
    return value.replace(/\[\[([^\]]+)\]\]/g, '$1') as T;
  }
  if (Array.isArray(value)) {
    return value.map(stripDelimitersFromJson) as T;
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, stripDelimitersFromJson(v)]),
    ) as T;
  }
  return value; // numbers, booleans, null
}

/**
 * Returns the data of a successful translation result.
 *
 * @param result - The translation result.
 * @returns The translated data.
 * @throws Error if the result is not successful.
 */
export function getSuccessData<T>(result: NlqTranslationResult<T>): T {
  if (!result.success) throw new Error('Expected success result');
  return result.data;
}

/**
 * Returns the error messages of a failed translation result.
 *
 * @param result - The translation result.
 * @returns The messages of the result's errors.
 * @throws Error if the result is successful.
 */
export function getErrors<T>(result: NlqTranslationResult<T>): string[] {
  if (result.success) throw new Error('Expected error result');
  return result.errors.map((error) => error.message);
}

/**
 * Asserts and narrows a `FilterRelationsNode` (which also allows a lone `Filter`) to
 * `FilterRelations`, for assertions on a relation tree's `left`/`right` children (or on a
 * translation result's top-level `filters`).
 *
 * @param node - The value to narrow.
 * @returns The node as `FilterRelations`.
 * @throws Error if the node is not a filter relations object.
 */
export function asFilterRelations(
  node: Filter[] | FilterRelationsNode | undefined,
): FilterRelations {
  const candidate = node as Filter[] | FilterRelations | undefined;
  if (!isFilterRelations(candidate)) {
    throw new Error('Expected FilterRelations');
  }
  return candidate;
}

/**
 * Helper function to collect structured errors from translation operations.
 *
 * Executes a translation function and collects any errors into the provided errors array.
 * Returns the translated data if successful, or null if errors occurred.
 *
 * @param translateFn - Function that returns a NlqTranslationResult.
 * @param errors - Array to collect errors into.
 * @param mapError - Optional mapper to transform errors before pushing (e.g., add axis context for chart dataOptions).
 * @returns The translated data if successful, or null if errors occurred.
 */
export function collectTranslationErrors<T>(
  translateFn: () => NlqTranslationResult<T>,
  errors: NlqTranslationError[],
  mapError?: (e: NlqTranslationError) => NlqTranslationError,
): T | null {
  const result = translateFn();
  if (!result.success) {
    const toPush = mapError ? result.errors.map(mapError) : result.errors;
    errors.push(...toPush);
    return null;
  }
  return result.data;
}
