import { useEffect, useState } from 'react';

import { usePrevious } from '@/shared/hooks/use-previous.js';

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
  const prevStartMonth = usePrevious(startMonth);

  // Convert start month or first data date to MonthData
  const initialMonth = startMonth
    ? convertDateToMonthData(startMonth)
    : chartData.values.length > 0
    ? convertDateToMonthData(chartData.values[0].date)
    : { year: new Date().getFullYear(), month: new Date().getMonth() };

  const [currentMonth, setCurrentMonth] = useState<MonthData>(initialMonth);

  // Update current view date when start month changes
  useEffect(() => {
    if (!startMonth) return;

    if (!prevStartMonth || startMonth.getTime() !== prevStartMonth.getTime()) {
      setCurrentMonth(convertDateToMonthData(startMonth));
    }
  }, [startMonth, prevStartMonth, setCurrentMonth]);

  return {
    currentMonth,
    setCurrentMonth,
  };
};
