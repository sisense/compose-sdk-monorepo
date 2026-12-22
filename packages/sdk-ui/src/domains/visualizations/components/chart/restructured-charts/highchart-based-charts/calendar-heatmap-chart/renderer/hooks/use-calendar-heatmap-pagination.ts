import { useState } from 'react';

import type { CalendarHeatmapChartData } from '../../data.js';
import type { MonthData } from '../helpers/view-helpers.js';
import { convertDateToMonthData } from '../helpers/view-helpers.js';

type UseCalendarHeatmapPaginationParams = {
  chartData: CalendarHeatmapChartData;
  startMonth?: Date;
};

type UseCalendarHeatmapPaginationResult = {
  currentMonth: MonthData;
  setCurrentMonth: (month: MonthData) => void;
};

/**
 * Custom hook for managing calendar pagination state and actions.
 *
 * Provides pagination functionality for calendar views including:
 * - Current month management.
 *
 * @param params - The calendar heatmap chart data, and an optional start month to show first. When
 *   no start month is given, the hook starts at the month of the first data point, or at the
 *   current month when there is no data. A later change of the start month moves the view to it.
 * @returns The month in view, and a setter to move the view to another month.
 */
export const useCalendarHeatmapPagination = (
  params: UseCalendarHeatmapPaginationParams,
): UseCalendarHeatmapPaginationResult => {
  const { chartData, startMonth } = params;
  const startMonthTime = startMonth?.getTime();

  // Convert start month or first data date to MonthData
  const initialMonth = startMonth
    ? convertDateToMonthData(startMonth)
    : chartData.values.length > 0
    ? convertDateToMonthData(chartData.values[0].date)
    : { year: new Date().getFullYear(), month: new Date().getMonth() };

  const [currentMonth, setCurrentMonth] = useState<MonthData>(initialMonth);

  // Move the view to a start month whose time changed since the last render, adjusting state while
  // rendering. Compared by time, so a parent passing a new `Date` of the same time on each render
  // keeps a month the user navigated to (`Object.is`, so an invalid date's `NaN` is no change either);
  // a removed start month leaves the view where it is.
  const [seenStartMonthTime, setSeenStartMonthTime] = useState(startMonthTime);
  if (!Object.is(seenStartMonthTime, startMonthTime)) {
    setSeenStartMonthTime(startMonthTime);
    if (startMonth) {
      setCurrentMonth(convertDateToMonthData(startMonth));
    }
  }

  return {
    currentMonth,
    setCurrentMonth,
  };
};
