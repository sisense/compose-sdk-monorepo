import type { FilterWidgetPropsUpdate } from '@/domains/dashboarding/persistence/update-types';

import type { WidgetPersistenceStrategy, WidgetPropsOfFamily } from './types';

type FilterWidgetProps = WidgetPropsOfFamily<'filter'>;

const FILTER_WIDGET_KEYS = [
  'dimensions',
  'filterType',
  'rankBy',
  'dimensionFilters',
] as const satisfies ReadonlyArray<keyof FilterWidgetPropsUpdate>;

/**
 * Persistence of filter widgets: the dimensions and settings the dashboard changes on its own —
 * a dimension a selection added, the type a dimension took to show its filter.
 *
 * `wire` injects nothing: a filter widget's selection lives in the dashboard filters, and what the
 * dashboard changes reaches the store as a widget update, not through a widget callback.
 *
 * `persistable` keeps the filter widget keys of a delta under `filterWidget`, which is saved as the
 * widget's whole dimension panel and style. A delta that moves a dimension's attribute is a date
 * level the user picked in the widget: the host saves that one (`widget/dateLevelChanged`), so it is
 * not saved here as well.
 *
 * `apply` sets them on the widget.
 */
export const filterPersistenceStrategy: WidgetPersistenceStrategy<FilterWidgetProps> = {
  wire: (widget) => widget,
  persistable: (delta) => {
    if (delta.attribute !== undefined) return undefined;
    const filterWidget = Object.fromEntries(
      FILTER_WIDGET_KEYS.filter((key) => delta[key] !== undefined).map((key) => [key, delta[key]]),
    ) as FilterWidgetPropsUpdate;
    return Object.keys(filterWidget).length ? { filterWidget } : undefined;
  },
  apply: (widget, update) => (update.filterWidget ? { ...widget, ...update.filterWidget } : widget),
};
