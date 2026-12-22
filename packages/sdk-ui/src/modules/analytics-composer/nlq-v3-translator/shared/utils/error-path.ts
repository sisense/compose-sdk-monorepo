import type { NlqTranslationError } from '../../../types.js';

/**
 * Builds a path string for a dataOptions field.
 *
 * @param axisKey - Axis name (e.g. `category`), a numeric index for array-shaped dataOptions,
 *   or `-1` for the dataOptions root.
 * @param itemIndex - Optional index of the item within a named axis.
 * @returns The path, e.g. `dataOptions.category[0]`, `dataOptions[1]` or `dataOptions`.
 */
export function dataOptionsPath(axisKey: string | number, itemIndex?: number): string {
  if (axisKey === -1) {
    return 'dataOptions';
  }
  if (typeof axisKey === 'number') {
    return `dataOptions[${axisKey}]`;
  }
  if (itemIndex !== undefined) {
    return `dataOptions.${axisKey}[${itemIndex}]`;
  }
  return `dataOptions.${axisKey}`;
}

/**
 * Joins path segments using pathPrefix notation (e.g. "widgets[0].dataOptions.category[0]").
 *
 * @param prefix - The leading path segment; may be empty.
 * @param suffix - The trailing path segment; may be empty or omitted.
 * @returns The segments joined with a dot, or whichever one is non-empty.
 */
export function joinPathStrings(prefix: string, suffix?: string): string {
  if (!prefix) {
    return suffix ?? '';
  }
  if (!suffix) {
    return prefix;
  }
  return `${prefix}.${suffix}`;
}

/**
 * Prefixes an error path with a structural segment.
 *
 * @param prefix - The segment to prepend to each error's path.
 * @returns A mapper that returns a copy of an error with the prefixed path.
 */
export function prefixPath(prefix: string): (error: NlqTranslationError) => NlqTranslationError {
  return (error) => ({
    ...error,
    path: joinPathStrings(prefix, error.path),
  });
}

/**
 * Prefixes path with widgets[index] for dashboard-level widget errors.
 *
 * @param widgetIndex - Index of the widget in the dashboard's widgets array.
 * @returns A mapper that returns a copy of an error with the `widgets[index]` prefix.
 */
export function withWidgetsArrayPath(
  widgetIndex: number,
): (error: NlqTranslationError) => NlqTranslationError {
  return prefixPath(`widgets[${widgetIndex}]`);
}

/**
 * Prefixes filter errors with filters[index] at dashboard level.
 *
 * @param filterIndex - Index of the filter in the dashboard's filters array.
 * @returns A mapper that returns a copy of an error with the `filters[index]` prefix.
 */
export function withFilterPath(
  filterIndex: number,
): (error: NlqTranslationError) => NlqTranslationError {
  return (error) => ({
    ...error,
    path: joinPathStrings(`filters[${filterIndex}]`, error.path),
  });
}

/**
 * Maps errors from a translation result through a mapper.
 *
 * @param errors - The translation errors to map.
 * @param mapError - The mapper applied to each error.
 * @returns A new array of mapped errors.
 */
export function mapTranslationErrors(
  errors: readonly NlqTranslationError[],
  mapError: (error: NlqTranslationError) => NlqTranslationError,
): NlqTranslationError[] {
  return errors.map(mapError);
}
