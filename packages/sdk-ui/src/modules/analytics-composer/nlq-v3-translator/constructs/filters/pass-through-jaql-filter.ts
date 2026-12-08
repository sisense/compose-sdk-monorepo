import {
  type Attribute,
  createDimensionalElementFromJaql,
  type Filter,
  filterFactory,
  type Jaql,
} from '@sisense/sdk-data';

/**
 * Rebuilds a filter CSDK could not classify as a custom JAQL filter on its dimension.
 *
 * Such a filter carries its saved JAQL (`config.originalFilterJaql`) but no compose code, so it
 * cannot be written as a function call. A `filterFactory.customFilter` on the same dimension, with
 * the same filter JAQL, sends the same JAQL to the server and has compose code. Only a filter on a
 * plain dimension qualifies: a formula or a measure filter has no attribute to rebuild it on.
 * `disabled` and `locked` are kept; `collapsed` is UI state the compose code never carries; a
 * filter with a background filter is not rebuilt.
 *
 * @param filter - A filter without compose code.
 * @returns The custom filter, or `undefined` when the saved JAQL does not describe one.
 */
export function toCustomFilterFromSavedJaql(filter: Filter): Filter | undefined {
  const savedJaql = filter.config?.originalFilterJaql as
    | (Record<string, unknown> & { dim?: unknown; filter?: unknown })
    | undefined;
  if (
    !savedJaql ||
    typeof savedJaql.dim !== 'string' ||
    savedJaql.filter === undefined ||
    'formula' in savedJaql ||
    'agg' in savedJaql
  ) {
    return undefined;
  }

  const { filter: filterJaql, ...dimensionJaql } = savedJaql;
  const attribute = createDimensionalElementFromJaql(dimensionJaql as unknown as Jaql) as Attribute;
  if (!attribute.composeCode) return undefined;

  // The state the author set travels in the compose code. A background filter has no place in a
  // custom filter, so such a filter is not rebuilt and stays an error rather than lose it.
  const config = filter.config as typeof filter.config & { backgroundFilter?: unknown };
  if (config.backgroundFilter) return undefined;
  const state = {
    ...(config.disabled && { disabled: true }),
    ...(config.locked && { locked: true }),
  };
  return Object.keys(state).length > 0
    ? filterFactory.customFilter(attribute, filterJaql, state)
    : filterFactory.customFilter(attribute, filterJaql);
}
