import { DEFAULT_WIDGET_HEADER_HEIGHT } from '@/domains/widgets/constants';
import { abilitiesOfAnyKey } from '@/domains/widgets/widget-identity';

import type { TableType } from '../../../domains/visualizations/core/chart-options-processor/translations/types';
import type { ChartType } from '../../../types';
import { DEFAULT_PIVOT_TABLE_SIZE } from './default-sizes';

export { DEFAULT_PIVOT_TABLE_SIZE };

/**
 * Returns the default body size of a chart type: the `layout.defaultSize` its widget abilities
 * declare.
 *
 * @param chartType - The chart type.
 * @returns The default size, without the widget header.
 */
export const getChartDefaultSize = (chartType: ChartType | TableType) =>
  abilitiesOfAnyKey(chartType).layout.defaultSize;

/** A width and height in pixels. */
type WidgetBodySize = { readonly width: number; readonly height: number };

/**
 * Adds the widget header height to a widget body size.
 *
 * @param size - The size of the widget body.
 * @returns The size of the widget with its header.
 */
export const withWidgetHeaderHeight = (size: WidgetBodySize): WidgetBodySize => ({
  width: size.width,
  height: size.height + DEFAULT_WIDGET_HEADER_HEIGHT,
});

type WidgetSizeOptions = {
  hasHeader?: boolean;
};

/**
 * Returns the default size of a chart or pivot widget: the `layout.defaultSize` its widget abilities
 * declare, plus the header height when the widget has a header.
 *
 * @param type - The chart type, or `'pivot'`.
 * @param sizeOptions - Sizing options: `hasHeader` adds the widget header height.
 * @returns The default size.
 */
export const getWidgetDefaultSize = (
  type: ChartType | TableType | 'pivot',
  sizeOptions: WidgetSizeOptions = {},
) => {
  const { hasHeader } = sizeOptions;
  const size = abilitiesOfAnyKey(type).layout.defaultSize;

  return hasHeader ? withWidgetHeaderHeight(size) : size;
};
