import { getDataSourceTitle } from '@/shared/utils/data-sources-utils';

import type { WidgetBrowserItemProps } from '../types';

/**
 * @param value - Text to check.
 * @returns The text, or `undefined` when it is missing or blank.
 */
const nonBlank = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim().length > 0 ? value : undefined;

/**
 * @param item - Browser item.
 * @returns The widget's title, if it has one that is not blank.
 */
export const getItemTitle = (item: WidgetBrowserItemProps): string | undefined =>
  nonBlank((item as { title?: unknown }).title);

/**
 * @param item - Browser item.
 * @returns The title of the widget's data source, if it has one.
 */
export const getItemDataSourceTitle = (item: WidgetBrowserItemProps): string | undefined =>
  'dataSource' in item && item.dataSource
    ? nonBlank(getDataSourceTitle(item.dataSource))
    : undefined;

/**
 * @param item - Browser item.
 * @returns The title of the widget's dashboard, if it is set and not blank.
 */
export const getItemDashboardTitle = (item: WidgetBrowserItemProps): string | undefined =>
  nonBlank(item.dashboardTitle);

/**
 * @param item - Browser item.
 * @returns The widget author's display name, if it is set and not blank.
 */
export const getItemAuthor = (item: WidgetBrowserItemProps): string | undefined =>
  nonBlank(item.author);

/**
 * @param item - Browser item.
 * @returns When the widget was last modified, in epoch milliseconds, or `undefined` when the date
 *   is missing or invalid.
 */
export const getItemLastModifiedTime = (item: WidgetBrowserItemProps): number | undefined => {
  if (item.lastModified === undefined) return undefined;
  const time = new Date(item.lastModified).getTime();
  return Number.isNaN(time) ? undefined : time;
};

/**
 * @param time - Epoch milliseconds.
 * @param locale - BCP 47 locale; defaults to the runtime locale.
 * @returns A short date in the locale, for example "Mar 14, 2025".
 */
export const formatWidgetBrowserDate = (time: number, locale?: string): string =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(time));
