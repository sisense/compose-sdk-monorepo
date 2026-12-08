import type { Filter } from '@sisense/sdk-data';

import type { WidgetsOptions } from '@/domains/dashboarding/dashboard-model/types.js';
import {
  getFilterWidgetDimensions,
  isMultiDimensionFilterWidget,
  withFilterWidgetDimension,
} from '@/domains/widgets/components/filter-widget/filter-widget-dimensions.js';
import type { FilterWidgetProps } from '@/domains/widgets/components/filter-widget/types';
import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import { followFilterWidgetFilters } from './filter-widget-connector.js';

/** A change to one filter widget's props. */
export type FilterWidgetUpdate = { widgetId: string; delta: Partial<WidgetProps> };

/**
 * The changes that make every filter widget dimension take the type that shows its filter, once
 * something other than the widget — a selection in a chart, a restored default — changed that
 * filter into one its type cannot show. The type is the widget's own from then on, so it stays when
 * the filter is cleared to include-all, which carries no type. Only the type changes, and the
 * ranking measure for a Rank: the settings of the previous type stay, for a designer who switches
 * back.
 *
 * @param widgets - The dashboard's widgets.
 * @param widgetsOptions - The dashboard's widget options, which hold the filter widgets' links.
 * @param filters - The dashboard's filters after the change.
 * @returns One change per filter widget that takes another type; none when nothing follows.
 */
export function followedFilterWidgetUpdates(
  widgets: readonly WidgetProps[],
  widgetsOptions: WidgetsOptions,
  filters: readonly Filter[],
): FilterWidgetUpdate[] {
  const filterWidgets = widgets.filter(isFilterWidgetProps);
  const follows = followFilterWidgetFilters(
    filters,
    filterWidgets.map((widget) => ({
      widgetId: widget.id,
      dimensions: getFilterWidgetDimensions(widget),
      links: widgetsOptions[widget.id]?.filterWidgetOptions,
    })),
  );

  return filterWidgets.flatMap((widget) => {
    const own = follows.filter((follow) => follow.widgetId === widget.id);
    if (!own.length) return [];
    const next = own.reduce<FilterWidgetProps & { id: string }>(
      (props, { index, followedType }) =>
        withFilterWidgetDimension(props, index, {
          filterType: followedType.filterType,
          ...(followedType.rankBy ? { rankBy: followedType.rankBy } : {}),
        }),
      widget,
    );
    const delta: Partial<FilterWidgetProps> = isMultiDimensionFilterWidget(next)
      ? { dimensions: next.dimensions }
      : { filterType: next.filterType, ...(next.rankBy ? { rankBy: next.rankBy } : {}) };
    return [{ widgetId: widget.id, delta }];
  });
}
