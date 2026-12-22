import type { FilterWidgetPropsUpdate } from '@/domains/dashboarding/persistence/update-types.js';
import { withFilterWidgetDimension } from '@/domains/widgets/components/filter-widget/filter-widget-dimensions.js';
import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetModel } from '@/domains/widgets/widget-model';
import {
  fromWidgetProps,
  toWidgetProps,
} from '@/domains/widgets/widget-model/widget-model-translator/widget-model-translator.js';

/**
 * Applies a filter widget update to a widget model: its dimensions, their settings and the widget's
 * dimension filters, read back through the same translation the widget's props go through, so the
 * model holds what a reload of the saved widget would show. Any other widget, and an empty update,
 * is returned as it is.
 *
 * @param update - The filter widget props that changed.
 * @returns A transformer over a widget model.
 */
export const withFilterWidgetUpdate =
  (update: FilterWidgetPropsUpdate | undefined) =>
  (widget: WidgetModel): WidgetModel => {
    if (!update || widget.widgetType !== 'filter') return widget;
    const props = toWidgetProps(widget);
    if (!isFilterWidgetProps(props)) return widget;
    /* The widget's own `attribute`, `filterType` and `rankBy` are its first dimension's: an update
       that carries no `dimensions` changes that dimension, as the widget reads it. */
    const { dimensions, dimensionFilters, ...firstDimension } = update;
    const withLists = {
      ...props,
      ...(dimensions ? { dimensions } : {}),
      ...(dimensionFilters ? { dimensionFilters } : {}),
    };
    const rebuilt = fromWidgetProps(
      dimensions ? withLists : withFilterWidgetDimension(withLists, 0, firstDimension),
    );
    return { ...widget, filterWidgetData: rebuilt.filterWidgetData, filters: rebuilt.filters };
  };
