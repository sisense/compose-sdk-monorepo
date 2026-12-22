import { BROWSER_LIST_NAME_COLUMN_ID } from '../../browser/browser-list';

/** Ids of the widget browser's list columns, the built-in name column included. */
export const WIDGET_BROWSER_LIST_COLUMN_IDS = {
  name: BROWSER_LIST_NAME_COLUMN_ID,
  dimensions: 'dimensions',
  measures: 'measures',
  dashboard: 'dashboard',
  dataSource: 'dataSource',
  author: 'author',
  lastModified: 'lastModified',
} as const;

/** Id of one of the widget browser's list columns. */
export type WidgetBrowserListColumnId =
  (typeof WIDGET_BROWSER_LIST_COLUMN_IDS)[keyof typeof WIDGET_BROWSER_LIST_COLUMN_IDS];
