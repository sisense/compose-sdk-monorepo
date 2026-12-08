import { normalizeName } from '@sisense/sdk-data';

import type { StyledColumn } from '@/domains/visualizations/core/chart-data-options/types.js';
import { getDataOptionTitle } from '@/domains/visualizations/core/chart-data-options/utils.js';
import type { MultiColumnValueToColorMap, ValueToColorMap } from '@/types';

/**
 * Type guard that distinguishes a flat value→color map from a column→nested-map structure.
 *
 * @param seriesToColorMap - Color map from the Sankey data options.
 * @returns `true` when every entry is a color string. An empty map returns `false`.
 */
function isValueToColorMap(
  seriesToColorMap: ValueToColorMap | MultiColumnValueToColorMap,
): seriesToColorMap is ValueToColorMap {
  const values = Object.values(seriesToColorMap);
  return values.length > 0 && values.every((value) => typeof value === 'string');
}

/**
 * Parses the category column index embedded in a Sankey node id (`{index}__{displayValue}`).
 *
 * @param nodeId - Sankey node id.
 * @returns The stage (category column) index, or `undefined` when the id has no `__` separator,
 *   starts with it, or does not start with a number.
 */
function parseSankeyNodeColumnIndex(nodeId: string): number | undefined {
  const separatorIndex = nodeId.indexOf('__');
  if (separatorIndex <= 0) {
    return undefined;
  }
  const index = Number.parseInt(nodeId.slice(0, separatorIndex), 10);
  return Number.isNaN(index) ? undefined : index;
}

/**
 * Returns column keys to try when resolving a nested {@link MultiColumnValueToColorMap} entry.
 *
 * @param category - Category column of the node's stage.
 * @returns The distinct keys in lookup order: the data option title, the column name and the
 *   column title, each as given and normalized.
 */
function getSankeyColumnColorMapKeys(category: StyledColumn): readonly string[] {
  const keys = new Set<string>();
  const title = getDataOptionTitle(category);
  if (title) {
    keys.add(title);
    keys.add(normalizeName(title));
  }
  keys.add(category.column.name);
  keys.add(normalizeName(category.column.name));
  if ('title' in category.column && typeof category.column.title === 'string') {
    keys.add(category.column.title);
    keys.add(normalizeName(category.column.title));
  }
  return [...keys];
}

/**
 * Resolves an explicit color for a Sankey node from `seriesToColorMap`.
 *
 * Supports both {@link ValueToColorMap} (flat, keyed by display name) and
 * {@link MultiColumnValueToColorMap} (nested, keyed by category column then display name).
 * Multi-column lookup uses the column index encoded in the node id.
 *
 * @param nodeId - Sankey node id, `<stage index>__<display value>`.
 * @param displayName - Display value of the node, the key inside the color map.
 * @param categories - Category columns of the data options, in stage order.
 * @param seriesToColorMap - Color map from the data options, if any.
 * @returns The color set for the node, or `undefined` when there is no map or no entry for it.
 */
export function getSankeyNodeColorFromMap(
  nodeId: string,
  displayName: string,
  categories: readonly StyledColumn[],
  seriesToColorMap?: ValueToColorMap | MultiColumnValueToColorMap,
): string | undefined {
  if (!seriesToColorMap) {
    return undefined;
  }

  if (isValueToColorMap(seriesToColorMap)) {
    const color = seriesToColorMap[displayName];
    return typeof color === 'string' ? color : undefined;
  }

  const columnIndex = parseSankeyNodeColumnIndex(nodeId);
  if (columnIndex === undefined || columnIndex >= categories.length) {
    return undefined;
  }

  for (const columnKey of getSankeyColumnColorMapKeys(categories[columnIndex])) {
    const columnColorMap = seriesToColorMap[columnKey];
    const color = columnColorMap?.[displayName];
    if (typeof color === 'string') {
      return color;
    }
  }

  return undefined;
}
