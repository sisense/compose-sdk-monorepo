import { filterFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { simpleDashboardProps } from '@/domains/dashboarding/__test-helpers__/dashboard-fixtures.js';
import type { WidgetsPanelLayout } from '@/domains/dashboarding/dashboard-model';
import type { DashboardProps } from '@/domains/dashboarding/types';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import { initialStateFromProps } from '../initial-state.js';
import type { DashboardStoreState } from '../types.js';

/** A single-column layout with one full-width row per widget id. */
export const singleColumnLayout = (ids: readonly string[]): WidgetsPanelLayout => ({
  columns: [
    {
      widthPercentage: 100,
      rows: ids.map((widgetId) => ({ cells: [{ widthPercentage: 100, widgetId }] })),
    },
  ],
});

/** A chart widget that is not in any fixture. */
export const newPieWidget = (id: string): WidgetProps => ({
  id,
  widgetType: 'chart',
  chartType: 'pie',
  dataOptions: { category: [DM.Commerce.Gender], value: [] },
});

/**
 * Store state built from {@link simpleDashboardProps} (`w-indicator`, `w-pie`, `w-line`), with
 * props overrides.
 *
 * @param overrides - Dashboard props to override.
 * @returns The state.
 */
export const createTestState = (overrides: Partial<DashboardProps> = {}): DashboardStoreState =>
  initialStateFromProps({ ...simpleDashboardProps(), ...overrides });

/**
 * Store state with a FilterWidget (`w-filter`) linked to the members filter on Gender, a chart
 * (`w-chart`), and an unrelated AgeRange filter.
 *
 * @returns The state and both filters.
 */
export const createFilterWidgetState = () => {
  const linkedFilter = filterFactory.members(DM.Commerce.Gender, ['Female']);
  const otherFilter = filterFactory.members(DM.Commerce.AgeRange, ['35-44']);
  const state = initialStateFromProps({
    widgets: [
      newPieWidget('w-chart'),
      {
        id: 'w-filter',
        widgetType: 'filter',
        attribute: DM.Commerce.Gender,
        filterType: 'members',
      },
    ],
    filters: [linkedFilter, otherFilter],
    widgetsOptions: { 'w-filter': { filterWidgetOptions: { filterId: linkedFilter.config.guid } } },
    layoutOptions: { widgetsPanel: singleColumnLayout(['w-filter', 'w-chart']) },
  });
  return { state, linkedFilter, otherFilter };
};
