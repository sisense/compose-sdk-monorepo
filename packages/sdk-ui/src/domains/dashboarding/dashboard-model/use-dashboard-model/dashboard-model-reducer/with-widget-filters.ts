import type { Filter } from '@sisense/sdk-data';

import type { WidgetModel } from '@/domains/widgets/widget-model';

/**
 * Sets a widget model's own filters, for example the ones a pivot's header filters edit. A filter
 * widget, whose filters follow its dimensions, and an absent update return the widget as it is.
 *
 * @param filters - The widget's new filters, or `undefined` to leave the widget untouched.
 * @returns A transformer over a widget model.
 */
export const withWidgetFilters =
  (filters: readonly Filter[] | undefined) =>
  (widget: WidgetModel): WidgetModel =>
    !filters || widget.widgetType === 'filter' ? widget : { ...widget, filters: [...filters] };
