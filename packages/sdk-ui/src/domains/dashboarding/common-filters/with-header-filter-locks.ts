import type { Filter } from '@sisense/sdk-data';

import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import { flattenCascadingFilters } from './cascading-utils.js';

/**
 * Lists the locked dashboard filters, a locked cascading filter's levels included.
 *
 * @param filters - The dashboard filters.
 * @returns The locked filters, each on one attribute.
 */
export const getLockedFilters = (filters: Filter[]): Filter[] =>
  flattenCascadingFilters(filters).flatFilters.filter((filter) => filter.config.locked);

/**
 * Keeps a viewer from overriding a locked dashboard filter from a pivot's headers: a header filter
 * writes a widget filter, which replaces the dashboard filter on its field. Outside edit mode, a
 * pivot that allows header filters and sets no `lockedFilters` gets the locked dashboard filters;
 * in edit mode, and for any other widget, the props are returned as they are.
 *
 * @param lockedFilters - The locked dashboard filters, from {@link getLockedFilters}.
 * @param isEditing - Whether the dashboard is in edit mode.
 * @returns A transformer of the widget props.
 */
export const withHeaderFilterLocks =
  (lockedFilters: Filter[], isEditing: boolean) =>
  (widget: WidgetProps): WidgetProps =>
    !isEditing &&
    lockedFilters.length > 0 &&
    widget.widgetType === 'pivot' &&
    widget.allowHeaderFilters &&
    widget.lockedFilters === undefined
      ? { ...widget, lockedFilters }
      : widget;
