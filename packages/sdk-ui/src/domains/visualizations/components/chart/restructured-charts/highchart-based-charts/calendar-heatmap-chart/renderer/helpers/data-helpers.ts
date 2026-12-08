import type { CalendarHeatmapChartData, CalendarHeatmapDataValue } from '../../data.js';
import type { MonthData } from './view-helpers.js';

/**
 * Filters and extends chart data for a specific month.
 *
 * @param chartData - Original chart data (may have missing days).
 * @param targetMonth - Target month: its year and 0-based month.
 * @returns Chart data with all days in the month included.
 */
function filterAndExtendChartForMonth(
  chartData: CalendarHeatmapChartData,
  targetMonth: MonthData,
): CalendarHeatmapChartData {
  // Create a map of existing data for quick lookup
  const existingDataMap = new Map<string, CalendarHeatmapDataValue>();

  // Filter and map existing data for the target month
  chartData.values.forEach((dataValue) => {
    if (
      dataValue.date.getFullYear() === targetMonth.year &&
      dataValue.date.getMonth() === targetMonth.month
    ) {
      // Use date string as key for consistent lookup
      const dateKey = `${targetMonth.year}-${targetMonth.month}-${dataValue.date.getDate()}`;
      existingDataMap.set(dateKey, dataValue);
    }
  });

  // Calculate the number of days in the target month
  const daysInMonth = new Date(targetMonth.year, targetMonth.month + 1, 0).getDate();

  // Generate all days in the month
  const allDaysData: CalendarHeatmapDataValue[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = `${targetMonth.year}-${targetMonth.month}-${day}`;
    const existingData = existingDataMap.get(dateKey);

    if (existingData) {
      // Use existing data if available
      allDaysData.push(existingData);
    } else {
      // Create placeholder data for missing days (local midnight to match real data dates)
      allDaysData.push({
        date: new Date(targetMonth.year, targetMonth.month, day),
        // No value property - represents missing data
      });
    }
  }

  return {
    ...chartData,
    values: allDaysData,
  };
}

/**
 * Prepares the chart data of one month chart: keeps only the data points of `targetMonth` and
 * fills every day of the month that has no data point with a value-less placeholder.
 *
 * @param chartData - Calendar heatmap chart data of all months.
 * @param targetMonth - Month to prepare.
 * @returns New chart data with exactly one entry per day of `targetMonth`, in day order. When
 *   several data points fall on the same day, the last one is kept.
 */
export function prepareChartDataForMonth(
  chartData: CalendarHeatmapChartData,
  targetMonth: MonthData,
): CalendarHeatmapChartData {
  if (!chartData.values || chartData.values.length === 0) {
    // For empty chart data, create chart data with all days in the month
    const emptyChartData: CalendarHeatmapChartData = {
      ...chartData,
      values: [],
    };
    return filterAndExtendChartForMonth(emptyChartData, targetMonth);
  }

  // Extend the chart data to include all days in the target month
  // This will filter existing data for the month and add missing days
  return filterAndExtendChartForMonth(chartData, targetMonth);
}
