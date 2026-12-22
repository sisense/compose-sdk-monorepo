import flow from 'lodash-es/flow';

import type { WidgetProps } from '@/domains/widgets/components/widget/types';

/**
 * Hides the widget's own header so that the browser card owns the title/description layout.
 *
 * @param widget - Widget props to transform.
 * @returns The widget props with `styleOptions.header.hidden` set.
 */
export const withHiddenWidgetHeader = (widget: Readonly<WidgetProps>): WidgetProps => {
  // Style options differ by widget type; only the `header` entry is touched, so they are read as a
  // plain record and every other entry is carried over unchanged.
  const existingStyleOptions = (widget.styleOptions ?? {}) as Record<string, unknown>;
  const existingHeader = (existingStyleOptions.header as Record<string, unknown> | undefined) ?? {};
  const nextStyleOptions = {
    ...existingStyleOptions,
    header: {
      ...existingHeader,
      hidden: true,
    },
  };
  const next = { ...widget, styleOptions: nextStyleOptions };
  // Not every `WidgetProps` variant declares `styleOptions.header` (text widgets don't); the widget ignores it there.
  return next as WidgetProps;
};

/**
 * Disables the chart legend for `'chart'` widgets. Other widget types are returned unchanged.
 *
 * @param widget - Widget props to transform.
 * @returns The widget props, with the legend disabled for charts.
 */
export const withoutLegend = (widget: Readonly<WidgetProps>): WidgetProps => {
  if (widget.widgetType !== 'chart') return widget;
  const existingStyleOptions = (widget.styleOptions ?? {}) as Record<string, unknown>;
  const existingLegend = (existingStyleOptions.legend as Record<string, unknown> | undefined) ?? {};
  const nextStyleOptions = {
    ...existingStyleOptions,
    legend: {
      ...existingLegend,
      enabled: false,
    },
  };
  return { ...widget, styleOptions: nextStyleOptions };
};

const INTERACTION_HANDLER_KEYS = [
  'onDataPointClick',
  'onDataPointContextMenu',
  'onDataPointsSelected',
  'onBeforeRender',
] as const;

/**
 * Strips interaction callbacks so widgets rendered inside the browser don't trigger the developer's
 * click / context-menu handlers while being previewed.
 *
 * @param widget - Widget props to transform.
 * @returns The widget props without data-point and render callbacks.
 */
export const withoutInteractions = (widget: Readonly<WidgetProps>): WidgetProps => {
  const next: Record<string, unknown> = { ...widget };
  for (const key of INTERACTION_HANDLER_KEYS) {
    if (key in next) delete next[key];
  }
  return next as unknown as WidgetProps;
};

/**
 * Hides axes and series labels for `'chart'` widgets so thumbnails show only the plot.
 *
 * @param widget - Widget props to transform.
 * @returns The widget props, with axes and series labels disabled for charts.
 */
export const withoutChartAxesOrLabels = (widget: Readonly<WidgetProps>): WidgetProps => {
  if (widget.widgetType !== 'chart') return widget;
  const existingStyleOptions = (widget.styleOptions ?? {}) as Record<string, unknown>;
  const nextStyleOptions = {
    ...existingStyleOptions,
    xAxis: { enabled: false },
    yAxis: { enabled: false },
    x2Axis: { enabled: false },
    y2Axis: { enabled: false },
    seriesLabels: { enabled: false },
  };
  return { ...widget, styleOptions: nextStyleOptions };
};

/**
 * Composes the MVP preview overrides: hidden widget header, disabled legend, stripped interaction
 * handlers, hidden chart axes and labels. Pure — safe to use as a simple `map(...)` transform.
 *
 * @param widget - Widget props to transform.
 * @returns The widget props prepared for a browser preview.
 */
export const getWidgetDisplayOverrides = (widget: Readonly<WidgetProps>): WidgetProps =>
  flow(
    withHiddenWidgetHeader,
    withoutLegend,
    withoutInteractions,
    withoutChartAxesOrLabels,
  )(widget);
