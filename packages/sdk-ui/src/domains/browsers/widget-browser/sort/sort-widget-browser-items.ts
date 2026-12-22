import type { BrowserListSort } from '../../browser/types';
import type { WidgetBrowserListColumnId } from '../list/widget-browser-list-column-ids';
import {
  getItemAuthor,
  getItemDashboardTitle,
  getItemDataSourceTitle,
  getItemLastModifiedTime,
  getItemTitle,
} from '../metadata/widget-browser-item-metadata';
import { getWidgetQueryDefinitionInput } from '../query/get-widget-query-definition-input';
import type { WidgetBrowserItemProps } from '../types';

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

/**
 * @param names - Names of a widget's dimensions or measures.
 * @returns The names joined, or `undefined` when there are none.
 */
const joinNames = (names: readonly (string | undefined)[] | undefined): string | undefined => {
  const present = (names ?? []).filter((name): name is string => Boolean(name));
  return present.length > 0 ? present.join(', ') : undefined;
};

/** Reads the value each column sorts by; `undefined` when a widget has none. */
const SORT_VALUES: Readonly<
  Record<WidgetBrowserListColumnId, (item: WidgetBrowserItemProps) => string | number | undefined>
> = {
  name: getItemTitle,
  dimensions: (item) =>
    joinNames(getWidgetQueryDefinitionInput(item)?.dimensions?.map(({ name }) => name)),
  measures: (item) =>
    joinNames(getWidgetQueryDefinitionInput(item)?.measures?.map(({ name }) => name)),
  dashboard: getItemDashboardTitle,
  dataSource: getItemDataSourceTitle,
  author: getItemAuthor,
  lastModified: getItemLastModifiedTime,
};

const isSortColumn = (columnId: string): columnId is WidgetBrowserListColumnId =>
  Object.prototype.hasOwnProperty.call(SORT_VALUES, columnId);

/**
 * @param a - First value.
 * @param b - Second value.
 * @returns A negative, zero or positive number, as for `Array.prototype.sort`: text in the
 *   locale's order, numbers by size.
 */
const compareValues = (a: string | number, b: string | number): number =>
  typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a), String(b));

/**
 * Sorts the widgets by a list column without changing the input. The sort is stable, so widgets
 * with equal values keep the order they were given in, and widgets without a value for the column
 * go last in either direction.
 *
 * @param items - Widgets in the order they were given.
 * @param sort - Column and direction; none keeps the given order.
 * @returns The widgets in the order to show.
 */
export const sortWidgetBrowserItems = (
  items: readonly WidgetBrowserItemProps[],
  sort: BrowserListSort | undefined,
): readonly WidgetBrowserItemProps[] => {
  if (!sort || !isSortColumn(sort.columnId)) return items;
  const readValue = SORT_VALUES[sort.columnId];
  const sign = sort.direction === 'descending' ? -1 : 1;
  const entries = items.map((item) => ({ item, value: readValue(item) }));
  entries.sort((a, b) => {
    if (a.value === undefined || b.value === undefined) {
      return a.value === b.value ? 0 : a.value === undefined ? 1 : -1;
    }
    return sign * compareValues(a.value, b.value);
  });
  return entries.map(({ item }) => item);
};
