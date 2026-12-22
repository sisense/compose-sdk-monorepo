import type { ReactNode } from 'react';

import type { BrowserListColumn } from '../../browser/types';
import { WidgetBrowserQueryCell } from '../components/widget-browser-query-cell';
import {
  formatWidgetBrowserDate,
  getItemAuthor,
  getItemDashboardTitle,
  getItemDataSourceTitle,
  getItemLastModifiedTime,
} from '../metadata/widget-browser-item-metadata';
import type { WidgetBrowserItemProps } from '../types';
import {
  WIDGET_BROWSER_LIST_COLUMN_IDS,
  type WidgetBrowserListColumnId,
} from './widget-browser-list-column-ids';

/** Columns after the built-in name column, in display order. */
type WidgetBrowserExtraColumnId = Exclude<WidgetBrowserListColumnId, 'name'>;

/** Translated headers of the columns after Name. */
export type WidgetBrowserListHeaders = Readonly<Record<WidgetBrowserExtraColumnId, string>>;

const { dimensions, measures, dashboard, dataSource, author, lastModified } =
  WIDGET_BROWSER_LIST_COLUMN_IDS;

const COLUMN_ORDER: readonly WidgetBrowserExtraColumnId[] = [
  dimensions,
  measures,
  dashboard,
  dataSource,
  author,
  lastModified,
];

/** How each column is laid out; the others share the width left equally. */
const COLUMN_LAYOUT: Readonly<
  Partial<Record<WidgetBrowserExtraColumnId, Partial<BrowserListColumn>>>
> = {
  // Wide enough for a pill or two and the "+N" count.
  dimensions: { width: 'minmax(0, 1.5fr)', minWidth: 120 },
  measures: { width: 'minmax(0, 1.5fr)', minWidth: 120 },
  lastModified: { width: '120px', initialSortDirection: 'descending' },
};

/**
 * Builds the list columns after Name: Dimensions, Measures, Dashboard, Data Source, Author and
 * Modified. Every one sorts the list from its header; Modified starts with the newest.
 *
 * @param headers - Translated column headers.
 * @returns The columns in display order.
 */
export const buildWidgetBrowserListColumns = (
  headers: WidgetBrowserListHeaders,
): readonly BrowserListColumn[] =>
  COLUMN_ORDER.map((id) => ({
    id,
    header: headers[id],
    label: headers[id],
    isSortable: true,
    ...COLUMN_LAYOUT[id],
  }));

/**
 * Builds a widget's cells for the columns after Name. A value the widget lacks is left out, so its
 * cell shows empty.
 *
 * @param item - Browser item.
 * @param locale - Locale to write the modified date in; defaults to the runtime locale.
 * @returns Cell content for `BrowserItemProps.listCells`, keyed by column id.
 */
export const buildWidgetBrowserListCells = (
  item: WidgetBrowserItemProps,
  locale?: string,
): Readonly<Record<string, ReactNode>> => {
  const time = getItemLastModifiedTime(item);
  const cells: Readonly<Record<WidgetBrowserExtraColumnId, ReactNode>> = {
    dimensions: <WidgetBrowserQueryCell item={item} part="dimensions" />,
    measures: <WidgetBrowserQueryCell item={item} part="measures" />,
    dashboard: getItemDashboardTitle(item),
    dataSource: getItemDataSourceTitle(item),
    author: getItemAuthor(item),
    lastModified: time === undefined ? undefined : formatWidgetBrowserDate(time, locale),
  };
  return Object.fromEntries(Object.entries(cells).filter(([, value]) => value !== undefined));
};
