import type dayjs from 'dayjs';

import type { RangeSelectorMode } from './calendar-date-selector.js';

type DayjsDateRange = {
  from: dayjs.Dayjs;
  to: dayjs.Dayjs;
};

/**
 * Sets one end of a date range to a newly selected date, moving the other end along when the
 * range would otherwise end before it starts.
 *
 * @param existingDateRange - Current date range.
 * @param newSelectedDate - Newly selected date.
 * @param selectorMode - End of the range to set.
 * @returns The new date range.
 */
export function calculateNewDateRange(
  existingDateRange: Partial<DayjsDateRange>,
  newSelectedDate: dayjs.Dayjs,
  selectorMode: RangeSelectorMode,
): Partial<DayjsDateRange> {
  const { from, to } = existingDateRange;

  if (selectorMode === 'fromSelector') {
    return {
      from: newSelectedDate,
      to: to !== undefined && newSelectedDate.isAfter(to) ? newSelectedDate : to,
    };
  }

  return {
    from: from !== undefined && newSelectedDate.isBefore(from) ? newSelectedDate : from,
    to: newSelectedDate,
  };
}
