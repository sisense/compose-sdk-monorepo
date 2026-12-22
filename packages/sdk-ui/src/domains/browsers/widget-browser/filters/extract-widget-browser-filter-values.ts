import type { BrowserFilterOption } from '../../browser/browser-filter-select';
import { getItemDashboardTitle } from '../metadata/widget-browser-item-metadata';
import type { WidgetBrowserItemProps } from '../types';
import {
  readWidgetBrowserFilterValue,
  WIDGET_BROWSER_FILTER_KEYS,
  type WidgetBrowserFilterKey,
} from './widget-browser-filter-criteria';

/** The values each filter offers, in list order. */
export type WidgetBrowserFilterValues = {
  readonly [Key in WidgetBrowserFilterKey]: readonly BrowserFilterOption<string>[];
};

/**
 * What a filter's values read as. Dashboards read as their titles, read from the widgets; data
 * sources and authors read as themselves.
 */
export type WidgetBrowserFilterValueLabels = {
  /** The label of a widget type. */
  readonly widgetType: (widgetType: string) => string;
  /** The label of a chart type. */
  readonly chartType: (chartType: string) => string;
};

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

/**
 * Collects the values each filter offers: those the widgets have, each once, sorted by label in the
 * locale's order. A widget without a value adds none to that filter.
 *
 * @param items - Widgets the filters choose among.
 * @param labels - What widget types and chart types read as.
 * @returns The values of every filter.
 */
export const extractWidgetBrowserFilterValues = (
  items: readonly WidgetBrowserItemProps[],
  labels: WidgetBrowserFilterValueLabels,
): WidgetBrowserFilterValues => {
  const found = new Map<WidgetBrowserFilterKey, Map<string, string>>(
    WIDGET_BROWSER_FILTER_KEYS.map((key) => [key, new Map()]),
  );
  for (const item of items) {
    for (const key of WIDGET_BROWSER_FILTER_KEYS) {
      const value = readWidgetBrowserFilterValue(item, key);
      const values = found.get(key);
      if (value === undefined || !values || values.has(value)) continue;
      const label =
        key === 'dashboard'
          ? getItemDashboardTitle(item) ?? value
          : key === 'widgetType'
          ? labels.widgetType(value)
          : key === 'chartType'
          ? labels.chartType(value)
          : value;
      values.set(value, label);
    }
  }
  const toOptions = (key: WidgetBrowserFilterKey): readonly BrowserFilterOption<string>[] =>
    [...(found.get(key) ?? new Map<string, string>())]
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => collator.compare(a.label, b.label));
  return {
    dashboard: toOptions('dashboard'),
    dataSource: toOptions('dataSource'),
    widgetType: toOptions('widgetType'),
    chartType: toOptions('chartType'),
    owner: toOptions('owner'),
  };
};
