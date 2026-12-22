import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { Filter, FilterRelations } from '@sisense/sdk-data';

import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import { type WidgetProps } from '@/domains/widgets/components/widget/types.js';
import {
  FILTER_WIDGET_LOCK_MENU_ITEM_ID,
  withHeaderMenuItem,
} from '@/domains/widgets/helpers/header-menu-utils.js';

import { getFilterWidgetLockState, withFiltersLocked } from './filter-widget-lock.js';

/** Options of {@link useFilterWidgetLockMenuItem}. */
export type UseFilterWidgetLockMenuItemParams = {
  /** The widgets, filter widgets connected to the dashboard filters. */
  widgets: WidgetProps[];
  /** The dashboard filters as the user sees them. */
  filters: Filter[] | FilterRelations;
  /** Writes the dashboard filters, as the filters panel does. */
  setFilters: (filters: Filter[] | FilterRelations) => void;
  /** When false, the widgets are returned unchanged. */
  enabled: boolean;
};

/**
 * Adds "Lock filter" — or "Unlock filter" once all its filters are locked — to the menu of each
 * filter widget that shows a filter. A click sets the lock of every filter the widget shows in one
 * filters update, keeping their clauses and on/off state.
 *
 * @param params - The widgets, the filters and their setter, and whether the item is offered.
 * @returns The widgets, filter widgets with the item.
 */
export function useFilterWidgetLockMenuItem(params: UseFilterWidgetLockMenuItemParams): {
  widgets: WidgetProps[];
} {
  const { widgets, filters, setFilters, enabled } = params;
  const { t } = useTranslation();

  const widgetsWithLockItem = useMemo(
    () =>
      enabled
        ? widgets.map((widget) => {
            const lockState = isFilterWidgetProps(widget) ? getFilterWidgetLockState(widget) : null;
            if (!lockState) return widget;
            const { guids, isLocked } = lockState;
            return withHeaderMenuItem({
              type: 'action',
              id: FILTER_WIDGET_LOCK_MENU_ITEM_ID,
              caption: t(isLocked ? 'filterWidget.lock.unlock' : 'filterWidget.lock.lock'),
              onClick: () => setFilters(withFiltersLocked(filters, guids, !isLocked)),
            })(widget);
          })
        : widgets,
    [enabled, widgets, filters, setFilters, t],
  );

  return { widgets: widgetsWithLockItem };
}
