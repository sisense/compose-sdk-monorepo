/* eslint-disable @typescript-eslint/naming-convention */
// Date instances are never mutated; new Date instances are created if a different Date is needed
// Functions in the `date-fns` library also do not mutate Date instances
// and always return a new Date instance.
import formatInTimeZone from 'date-fns-tz/formatInTimeZone';
import addYears from 'date-fns/addYears';
import setMonth from 'date-fns/setMonth';
import subYears from 'date-fns/subYears';

import type { DateFormat, DateLevel, MonthOfYear } from './apply-date-format.js';
import { DAYS, JAN, MONTHS, QUARTERS, WEEKS, YEARS } from './apply-date-format.js';
import { newDateFormat } from './new-date-format.js';

const EARLIEST_TIMEZONE = 'Etc/GMT-14';

/**
 * Subtracts one year from the date when the fiscal year starts after January, the date level is
 * neither years nor quarters, and the date's month is on or after the fiscal start month.
 *
 * @param date - The date to shift.
 * @param selectedDateLevel - The selected date level for this particular column of data.
 * @param fiscalMonth - First month of the fiscal year.
 * @returns A new date one year earlier, or the same date if no shift applies.
 */
export function subtractYearForFiscal(
  date: Date,
  selectedDateLevel: DateLevel,
  fiscalMonth: MonthOfYear,
): Date {
  if (shouldConvert(date, selectedDateLevel, fiscalMonth)) {
    return subYears(date, 1);
  }
  return date;
}

function isDateShiftedByFiscalMonth(date: Date, fiscalMonth: MonthOfYear): boolean {
  return fiscalMonth <= date.getMonth();
}

function shouldConvert(
  date: Date,
  selectedDateLevel: DateLevel,
  fiscalMonth: MonthOfYear,
): boolean {
  const isConvertibleDateLevel = ![YEARS, QUARTERS].includes(selectedDateLevel);

  const isFiscalMonthNotJanuary = fiscalMonth > JAN;

  return (
    isFiscalMonthNotJanuary &&
    isConvertibleDateLevel &&
    isDateShiftedByFiscalMonth(date, fiscalMonth)
  );
}

function addYearForFiscal(
  date: Date,
  selectedDateLevel: DateLevel,
  fiscalMonth: MonthOfYear,
  isFiscalOn: boolean,
): Date {
  if (!isFiscalOn && shouldConvert(date, selectedDateLevel, fiscalMonth)) {
    return addYears(date, 1);
  }

  return date;
}

/**
 * Shifts the month of the date forward by the fiscal start month, wrapping around the year.
 *
 * @param date - The date to shift.
 * @param fiscalMonth - First month of the fiscal year.
 * @returns A new date with the shifted month, or the same date if the fiscal year starts in
 *   January.
 */
export function shiftMonthForFiscal(date: Date, fiscalMonth: MonthOfYear): Date {
  if (fiscalMonth > 0) {
    const month: number = (date.getMonth() + fiscalMonth) % 12;
    return setMonth(date, month);
  }
  return date;
}

/**
 * Substitutes any y, yy, yyyy, yyyp, yp masks with their numeric text and
 * returns a new date format string.
 *
 * Takes into consideration:
 * - the configured start month of the customer's fiscal year.
 * - the currently selected date level for this particular column of data.
 *
 * @param oldFormat - The date format to expand.
 * @param date - The date whose year is substituted.
 * @param timeZone - The IANA time zone; replaced by the earliest time zone when the format has
 *   years masks, to avoid shifting the year.
 * @param selectedDateLevel - The selected date level for this particular column of data.
 * @param isFiscalOn - Whether fiscal year is enabled.
 * @param fiscalMonth - First month of the fiscal year.
 * @returns The date format with the years masks replaced by their numeric text, or `oldFormat`
 *   if it has no `y`.
 */
export function newDateFormatWithExpandedYearsMasks(
  oldFormat: DateFormat,
  date: Date,
  timeZone: string,
  selectedDateLevel: DateLevel,
  isFiscalOn: boolean,
  fiscalMonth: MonthOfYear,
): DateFormat {
  if (!oldFormat.includes('y')) {
    return oldFormat;
  }

  const dateWithMaybeOneYearAddedForFiscal: Date = addYearForFiscal(
    date,
    selectedDateLevel,
    fiscalMonth,
    isFiscalOn,
  );

  let formatWithoutPrevYearMasks: DateFormat = oldFormat;

  // date was converted to the local browser timezone
  // and its year could be shifted to the previous year
  // for example, original date of 2009-01-01T00:00:00 could be treated as
  // 2009-01-01T00:00:0+07:00 (Indochina Timezone)
  // or UTC value of 2008-12-31T17:00:00Z
  // compensate for this potential shift by converting the date to the earliest timezone
  // for any format that includes year masks
  if (['yyyy', 'yy', 'y', 'yp', 'yyyp'].some((format) => oldFormat.includes(format))) {
    timeZone = EARLIEST_TIMEZONE;
  }
  if (oldFormat.includes('yp')) {
    const prevYearDate: Date = subYears(dateWithMaybeOneYearAddedForFiscal, 1);

    formatWithoutPrevYearMasks = newDateFormat(
      oldFormat,
      'yp|yyyp',
      function expand_yp_yyyp(match: string) {
        const yearFormat = 'y'.repeat(match.length);
        return formatInTimeZone(prevYearDate, timeZone, yearFormat);
      },
    );
  }

  const newFormatWithoutAnyYearsMasks: DateFormat = newDateFormat(
    formatWithoutPrevYearMasks,
    'yyyy|yy|y',
    function expand_yyyy_yy_y(match: string) {
      return formatInTimeZone(dateWithMaybeOneYearAddedForFiscal, timeZone, match);
    },
  );

  return newFormatWithoutAnyYearsMasks;
}

/**
 * Substitutes any QQ or Q with their escaped text describing the quarter number and
 * returns a new date format string.
 *
 * Takes into consideration:
 * - the configured start month of the customer's fiscal year.
 * - the currently selected date level for this particular column of data.
 * - avoid timezone shifts.
 *
 * @param oldFormat - The date format to expand.
 * @param date - The date whose quarter is substituted.
 * @param selectedDateLevel - The selected date level for this particular column of data.
 * @param fiscalMonth - First month of the fiscal year.
 * @returns The date format with the quarter masks replaced by escaped quarter text, or
 *   `oldFormat` if it has no `Q`.
 */
export function newDateFormatWithExpandedQuartersMasks(
  oldFormat: DateFormat,
  date: Date,
  selectedDateLevel: DateLevel,
  fiscalMonth: MonthOfYear,
): DateFormat {
  if (!oldFormat.includes('Q')) {
    return oldFormat;
  }

  // Avoid timezone shifts by using the earliest timezone - same approach as for years in newDateFormatWithExpandedYearsMasks
  const monthInTimezone: string = formatInTimeZone(date, EARLIEST_TIMEZONE, 'M');
  let month: number = parseInt(monthInTimezone, 10) - 1; // Convert to zero-based format (from 1-12 to 0-11)

  if (fiscalMonth && [QUARTERS, MONTHS, WEEKS, DAYS].includes(selectedDateLevel)) {
    month -= fiscalMonth > month ? fiscalMonth - 12 : fiscalMonth;
  }

  const quarterNum: number = parseInt(String(month / 3)) + 1;

  const newFormat: DateFormat = newDateFormat(
    oldFormat,
    'QQ|Q',
    function insertQuarterPrefixAndNumber(match: string) {
      const isReplacingQQ = match.length === 2;

      // Relevant quote from https://date-fns.org/v2.29.3/docs/format
      // > The characters wrapped between two single quotes characters (') are escaped.
      const escapedPrefix = isReplacingQQ ? "'Quarter '" : "'Q'";

      return `${escapedPrefix}${quarterNum}`;
    },
  );

  return newFormat;
}
