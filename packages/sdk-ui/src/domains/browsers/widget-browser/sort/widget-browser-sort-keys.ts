import type { BrowserListSort, BrowserSortDirection } from '../../browser/types';
import { WIDGET_BROWSER_LIST_COLUMN_IDS } from '../list/widget-browser-list-column-ids';

/**
 * The orders the toolbar's sort offers. `recent` keeps the order the widgets were given in, which
 * is how their source ranks them; every other one sorts by the list column of the same id, so the
 * sort and the column headers share one order.
 */
export const WIDGET_BROWSER_SORT_KEYS = [
  'recent',
  WIDGET_BROWSER_LIST_COLUMN_IDS.lastModified,
  WIDGET_BROWSER_LIST_COLUMN_IDS.name,
  WIDGET_BROWSER_LIST_COLUMN_IDS.dashboard,
  WIDGET_BROWSER_LIST_COLUMN_IDS.author,
] as const;

/** One of the orders the toolbar's sort offers. */
export type WidgetBrowserSortKey = (typeof WIDGET_BROWSER_SORT_KEYS)[number];

/**
 * @param key - An order's key.
 * @returns Whether the toolbar's sort offers it.
 */
export const isWidgetBrowserSortKey = (key: string): key is WidgetBrowserSortKey =>
  WIDGET_BROWSER_SORT_KEYS.some((sortKey) => sortKey === key);

/** The sort key with no column: the order the widgets were given in. */
export const RECENT_SORT_KEY: WidgetBrowserSortKey = 'recent';

/** The order the design groups apart: by time, then by name. */
export const FIRST_SORT_KEY_BY_NAME: WidgetBrowserSortKey = WIDGET_BROWSER_LIST_COLUMN_IDS.name;

// Newest first; every other order starts A to Z, as its column header does.
const INITIAL_DIRECTIONS: Partial<Record<WidgetBrowserSortKey, BrowserSortDirection>> = {
  lastModified: 'descending',
};

/**
 * @param sort - The list's order.
 * @returns What the toolbar's sort shows for it: the column it sorts by, which may be one the sort
 *   does not offer (picked from a header), or `recent` when nothing is sorted.
 */
export const getWidgetBrowserSortKey = (sort: BrowserListSort | undefined): string =>
  sort?.columnId ?? RECENT_SORT_KEY;

/**
 * The order picked in the toolbar's sort, as the list's order: `recent` drops the sort; the order
 * in use, picked again, turns round; any other starts its usual way.
 *
 * @param current - The list's order now.
 * @param key - The order picked.
 * @returns The list's new order.
 */
export const pickWidgetBrowserSort = (
  current: BrowserListSort | undefined,
  key: WidgetBrowserSortKey,
): BrowserListSort | undefined => {
  if (key === RECENT_SORT_KEY) return undefined;
  if (current?.columnId === key) {
    return {
      columnId: key,
      direction: current.direction === 'ascending' ? 'descending' : 'ascending',
    };
  }
  return { columnId: key, direction: INITIAL_DIRECTIONS[key] ?? 'ascending' };
};
