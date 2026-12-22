import type { TFunction } from '@sisense/sdk-common';

import type { ChartType } from '@/types';

import type { WidgetBrowserWidgetType } from '../types';

/** The translation key of each widget type's label, under `browser.widgetBrowser.widgetTypes`. */
const WIDGET_TYPE_KEYS: Readonly<Record<WidgetBrowserWidgetType, string>> = {
  chart: 'chart',
  pivot: 'pivot',
  text: 'text',
  filter: 'filter',
  narrative: 'narrative',
  custom: 'custom',
};

/** The translation key of each chart type's label, under `browser.widgetBrowser.chartTypes`. */
const CHART_TYPE_KEYS: Readonly<Record<ChartType, string>> = {
  area: 'area',
  areamap: 'areamap',
  arearange: 'arearange',
  bar: 'bar',
  boxplot: 'boxplot',
  'calendar-heatmap': 'calendarHeatmap',
  column: 'column',
  funnel: 'funnel',
  indicator: 'indicator',
  kpi: 'kpi',
  line: 'line',
  pie: 'pie',
  polar: 'polar',
  sankey: 'sankey',
  scatter: 'scatter',
  scattermap: 'scattermap',
  streamgraph: 'streamgraph',
  sunburst: 'sunburst',
  table: 'table',
  treemap: 'treemap',
};

const hasKey = <Key extends string>(
  keys: Readonly<Record<Key, string>>,
  value: string,
): value is Key => Object.prototype.hasOwnProperty.call(keys, value);

/**
 * @param t - Translation function.
 * @param widgetType - A widget type.
 * @returns What the widget type reads as; a type the browser does not know reads as itself.
 */
export const getWidgetTypeLabel = (t: TFunction, widgetType: string): string =>
  hasKey(WIDGET_TYPE_KEYS, widgetType)
    ? t(`browser.widgetBrowser.widgetTypes.${WIDGET_TYPE_KEYS[widgetType]}`)
    : widgetType;

/**
 * @param t - Translation function.
 * @param chartType - A chart type.
 * @returns What the chart type reads as; a type the browser does not know reads as itself.
 */
export const getChartTypeLabel = (t: TFunction, chartType: string): string =>
  hasKey(CHART_TYPE_KEYS, chartType)
    ? t(`browser.widgetBrowser.chartTypes.${CHART_TYPE_KEYS[chartType]}`)
    : chartType;
