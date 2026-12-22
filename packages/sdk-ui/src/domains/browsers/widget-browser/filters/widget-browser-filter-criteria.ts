import type { ChartType } from '@/types';

import {
  getItemAuthor,
  getItemDashboardTitle,
  getItemDataSourceTitle,
} from '../metadata/widget-browser-item-metadata';
import type {
  WidgetBrowserFilterOptions,
  WidgetBrowserItemProps,
  WidgetBrowserWidgetType,
} from '../types';

/** The widget browser's filters, by the name the host sets each one up by. */
export type WidgetBrowserFilterKey = keyof WidgetBrowserFilterOptions;

/** Every filter, in the order the toolbar shows them. */
export const WIDGET_BROWSER_FILTER_KEYS: readonly WidgetBrowserFilterKey[] = [
  'dataSource',
  'dashboard',
  'widgetType',
  'chartType',
  'owner',
];

/**
 * Values picked in each filter. An empty list picks nothing and lets every widget through; within a
 * filter a widget needs any one of the values, and it needs every filter.
 */
export type WidgetBrowserFilterCriteria = {
  /** Dashboard oids; a widget without one is matched by its dashboard title. */
  readonly dashboard: readonly string[];
  /** Data source titles. */
  readonly dataSource: readonly string[];
  readonly widgetType: readonly WidgetBrowserWidgetType[];
  readonly chartType: readonly ChartType[];
  /** Author display names. */
  readonly owner: readonly string[];
};

/** Nothing picked in any filter. */
export const NO_FILTER_CRITERIA: WidgetBrowserFilterCriteria = {
  dashboard: [],
  dataSource: [],
  widgetType: [],
  chartType: [],
  owner: [],
};

/**
 * @param item - Widget.
 * @returns What the Dashboard filter knows the widget's dashboard by: its oid, else its title.
 */
export const getItemDashboardKey = (item: WidgetBrowserItemProps): string | undefined =>
  item.dashboardOid || getItemDashboardTitle(item);

/**
 * @param item - Widget.
 * @returns The widget's chart type, for a chart widget.
 */
export const getItemChartType = (item: WidgetBrowserItemProps): ChartType | undefined =>
  item.widgetType === 'chart' ? item.chartType : undefined;

/** Reads, for each filter, the value a widget is matched by. */
const READ_VALUE: {
  readonly [Key in WidgetBrowserFilterKey]: (
    item: WidgetBrowserItemProps,
  ) => WidgetBrowserFilterCriteria[Key][number] | undefined;
} = {
  dashboard: getItemDashboardKey,
  dataSource: getItemDataSourceTitle,
  widgetType: (item) => item.widgetType,
  chartType: getItemChartType,
  owner: getItemAuthor,
};

/**
 * @param item - Widget.
 * @param key - A filter.
 * @returns The value the filter matches the widget by, if the widget has one.
 */
export const readWidgetBrowserFilterValue = (
  item: WidgetBrowserItemProps,
  key: WidgetBrowserFilterKey,
): string | undefined => READ_VALUE[key](item);

/**
 * @param item - Widget.
 * @param criteria - Values picked in each filter.
 * @returns Whether the widget passes every filter: a filter with nothing picked passes all of
 *   them, and one with values picked passes a widget that has one of them.
 */
export const itemMatchesWidgetBrowserFilters = (
  item: WidgetBrowserItemProps,
  criteria: WidgetBrowserFilterCriteria,
): boolean =>
  WIDGET_BROWSER_FILTER_KEYS.every((key) => {
    // Every filter's values are strings; the widening lets one check read them all.
    const picked: readonly string[] = criteria[key];
    if (picked.length === 0) return true;
    const value = readWidgetBrowserFilterValue(item, key);
    return value !== undefined && picked.includes(value);
  });

/**
 * @param items - Widgets.
 * @param criteria - Values picked in each filter.
 * @returns The widgets that pass every filter, in the order given.
 */
export const filterWidgetBrowserItems = (
  items: readonly WidgetBrowserItemProps[],
  criteria: WidgetBrowserFilterCriteria,
): readonly WidgetBrowserItemProps[] =>
  WIDGET_BROWSER_FILTER_KEYS.some((key) => criteria[key].length > 0)
    ? items.filter((item) => itemMatchesWidgetBrowserFilters(item, criteria))
    : items;

/**
 * @param filterOptions - How the host set the filters up.
 * @param key - A filter.
 * @returns Whether the user cannot change the filter: the host hid it or locked it.
 */
export const isWidgetBrowserFilterFixed = (
  filterOptions: WidgetBrowserFilterOptions | undefined,
  key: WidgetBrowserFilterKey,
): boolean => {
  const option = filterOptions?.[key];
  return option?.hidden === true || option?.disabled === true;
};

/**
 * @param criteria - Values picked in each filter.
 * @returns Whether a chart can pass the widget type filter: nothing picked there, or Chart is.
 */
export const isWidgetBrowserChartTypeRelevant = (criteria: WidgetBrowserFilterCriteria): boolean =>
  criteria.widgetType.length === 0 || criteria.widgetType.includes('chart');

/**
 * Chart types narrow only charts: once the widget types leave no chart, a chart type pick would
 * hide nothing they have not hidden, and the Chart type filter goes away, so its picks go with it,
 * unless the host set them.
 *
 * @param criteria - Values picked in each filter.
 * @param filterOptions - How the host set the filters up.
 * @returns The criteria, without chart type picks that no longer apply.
 */
export const dropIrrelevantWidgetBrowserChartTypes = (
  criteria: WidgetBrowserFilterCriteria,
  filterOptions: WidgetBrowserFilterOptions | undefined,
): WidgetBrowserFilterCriteria =>
  criteria.chartType.length > 0 &&
  !isWidgetBrowserChartTypeRelevant(criteria) &&
  !isWidgetBrowserFilterFixed(filterOptions, 'chartType')
    ? { ...criteria, chartType: [] }
    : criteria;

/**
 * @param filterOptions - How the host set the filters up.
 * @returns The values each filter starts with: its `defaultValue`, else none; chart types the
 *   starting widget types rule out are dropped, as a pick of widget types drops them.
 */
export const getInitialWidgetBrowserFilterCriteria = (
  filterOptions: WidgetBrowserFilterOptions | undefined,
): WidgetBrowserFilterCriteria =>
  dropIrrelevantWidgetBrowserChartTypes(
    {
      dashboard: filterOptions?.dashboard?.defaultValue ?? [],
      dataSource: filterOptions?.dataSource?.defaultValue ?? [],
      widgetType: filterOptions?.widgetType?.defaultValue ?? [],
      chartType: filterOptions?.chartType?.defaultValue ?? [],
      owner: filterOptions?.owner?.defaultValue ?? [],
    },
    filterOptions,
  );

/**
 * @param criteria - Values picked in each filter.
 * @param filterOptions - How the host set the filters up.
 * @returns Whether a filter the user can change has a value picked: what Clear filters clears.
 */
export const hasClearableWidgetBrowserFilters = (
  criteria: WidgetBrowserFilterCriteria,
  filterOptions: WidgetBrowserFilterOptions | undefined,
): boolean =>
  WIDGET_BROWSER_FILTER_KEYS.some(
    (key) => !isWidgetBrowserFilterFixed(filterOptions, key) && criteria[key].length > 0,
  );

/**
 * Clears the filters the user can change. A filter the host hid or locked keeps its values, since
 * the user could not set them back.
 *
 * @param criteria - Values picked in each filter.
 * @param filterOptions - How the host set the filters up.
 * @returns The criteria with only the hidden and locked filters' values left.
 */
export const clearWidgetBrowserFilterCriteria = (
  criteria: WidgetBrowserFilterCriteria,
  filterOptions: WidgetBrowserFilterOptions | undefined,
): WidgetBrowserFilterCriteria => ({
  dashboard: isWidgetBrowserFilterFixed(filterOptions, 'dashboard') ? criteria.dashboard : [],
  dataSource: isWidgetBrowserFilterFixed(filterOptions, 'dataSource') ? criteria.dataSource : [],
  widgetType: isWidgetBrowserFilterFixed(filterOptions, 'widgetType') ? criteria.widgetType : [],
  chartType: isWidgetBrowserFilterFixed(filterOptions, 'chartType') ? criteria.chartType : [],
  owner: isWidgetBrowserFilterFixed(filterOptions, 'owner') ? criteria.owner : [],
});
