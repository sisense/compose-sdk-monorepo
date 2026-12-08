import type { CalendarHeatmapViewType } from '@/types.js';

import type { MonthData, MonthInfo } from '../helpers/view-helpers.js';
import { getDisplayMonths } from '../helpers/view-helpers.js';

/**
 * Formats the title of the calendar heatmap pagination bar for the months in view.
 *
 * @param availableMonths - Available months in chronological order.
 * @param currentMonth - Month in view (see `getDisplayMonths` for how it picks the months).
 * @param viewType - View type, which sets how many months are in view.
 * @returns The full month name and year in the single-month view (e.g. `January 2024`), the year
 *   or the `startYear - endYear` range in multi-month views, or an empty string when no month is
 *   in view.
 */
export function formatViewTitle(
  availableMonths: MonthInfo[],
  currentMonth: MonthData,
  viewType: CalendarHeatmapViewType,
): string {
  const monthsToDisplay = getDisplayMonths(availableMonths, currentMonth, viewType);

  if (monthsToDisplay.length === 0) return '';

  if (viewType === 'month') {
    // For month view - show "Month Year" format
    const month = monthsToDisplay[0];
    return month ? `${month.monthName} ${month.year}` : '';
  }

  // For other views: determine year range
  const startYear = monthsToDisplay[0].year;
  const endYear = monthsToDisplay[monthsToDisplay.length - 1].year;

  if (startYear === endYear) {
    return `${startYear}`;
  } else {
    return `${startYear} - ${endYear}`;
  }
}
