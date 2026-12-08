import type { ChartWidgetProps } from '@/domains/widgets/components/chart-widget/types';
import type { CustomWidgetProps } from '@/domains/widgets/components/custom-widget/types';

/**
 * Resolves the `widgetName` tracking field for a chart widget — the visualization subtype
 * (e.g. `'line'`, `'column'`, `'pie'`, `'streamgraph'`).
 *
 * @param props - The chart widget props; only `chartType` is read.
 * @returns The chart type.
 */
export const getChartWidgetName = (props: Pick<ChartWidgetProps, 'chartType'>): string =>
  props.chartType;

/**
 * Resolves the `widgetName` tracking field for a pivot table widget.
 *
 * @returns Always `'pivot'`.
 */
export const getPivotWidgetName = (): string => 'pivot';

/**
 * Resolves the `widgetName` tracking field for a text widget.
 *
 * @returns Always `'text'`.
 */
export const getTextWidgetName = (): string => 'text';

/**
 * Resolves the `widgetName` tracking field for the dashboard narrative widget.
 *
 * @returns Always `'narrative'`.
 */
export const getNarrativeWidgetName = (): string => 'narrative';

/**
 * Resolves the `widgetName` tracking field for a custom widget — the registered plugin name
 * (e.g. `'my-org-bullet-chart'`).
 *
 * @param props - The custom widget props; only `customWidgetType` is read.
 * @returns The custom widget type.
 */
export const getCustomWidgetName = (props: Pick<CustomWidgetProps, 'customWidgetType'>): string =>
  props.customWidgetType;

/**
 * Resolves the `widgetName` tracking field for a filter widget — always `'filter'`.
 *
 * @returns Always `'filter'`.
 */
export const getFilterWidgetName = (): string => 'filter';

/**
 * Reads the widget's user-facing title from props if present, otherwise `null`.
 *
 * Typed with a generic + intersection so callers preserve their concrete widget prop type
 * (`ChartWidgetProps`, `PivotTableWidgetProps`, …) while making the contract — "I read an
 * optional `title`" — explicit. The intersection sidesteps the weak-type heuristic that
 * would otherwise reject `TextWidgetProps`, which declares no `title`.
 *
 * @param props - The widget's props.
 * @returns The title, or `null` when it is unset.
 */
export const getWidgetTitle = <P extends object>(props: P & { title?: string }): string | null =>
  props.title ?? null;
