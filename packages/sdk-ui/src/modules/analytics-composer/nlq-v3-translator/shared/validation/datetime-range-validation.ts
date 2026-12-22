import {
  hasExclusiveEndOfDayAntiPattern,
  isValidIsoDateString,
  PERIOD_DATE_LEVELS,
  stripClockFromIsoDateTime,
  toDateBoundString,
} from './datetime-validation-utils.js';

/**
 * Validates the bounds of a date range filter for the given date level.
 *
 * @param granularity - The date level of the filtered attribute.
 * @param from - Optional lower bound, as a `Date` or an ISO string.
 * @param to - Optional upper bound, as a `Date` or an ISO string.
 * @param pathPrefix - Prefix of the error messages.
 * @throws Error if both bounds are missing, a bound is not a valid ISO date (or lacks a time
 *   component on a non-period level), `to` ends with `T23:59:59` on a non-period level, `from`
 *   is after `to`, or identical datetime bounds would make an empty range.
 */
export function validateDatetimeRange(
  granularity: string,
  from: Date | string | undefined,
  to: Date | string | undefined,
  pathPrefix: string,
): void {
  if (from === undefined && to === undefined) {
    throw new Error(
      `${pathPrefix}: date range filter requires at least one of 'from' or 'to' bounds.`,
    );
  }

  const fromStr = from !== undefined ? toDateBoundString(from) : undefined;
  const toStr = to !== undefined ? toDateBoundString(to) : undefined;

  if (fromStr !== undefined) {
    validateRangeBound(fromStr, granularity, `${pathPrefix}args[1] (from)`);
  }
  if (toStr !== undefined) {
    const toPath = `${pathPrefix}args[2] (to)`;
    validateRangeBound(toStr, granularity, toPath);
    if (!PERIOD_DATE_LEVELS.includes(granularity) && hasExclusiveEndOfDayAntiPattern(toStr)) {
      throw new Error(
        `${toPath}: 'T23:59:59' is treated as an exclusive upper bound by the query engine and often excludes intended rows. Use the start of the next period instead (e.g. '2026-05-06' or '2026-05-06T00:00:00').`,
      );
    }
  }

  if (fromStr !== undefined && toStr !== undefined) {
    // Period levels are compared as the dates the backend receives, after the clock is dropped.
    const isPeriodLevel = PERIOD_DATE_LEVELS.includes(granularity);
    const fromMs = Date.parse(isPeriodLevel ? stripClockFromIsoDateTime(fromStr) : fromStr);
    const toMs = Date.parse(isPeriodLevel ? stripClockFromIsoDateTime(toStr) : toStr);
    if (Number.isNaN(fromMs) || Number.isNaN(toMs)) {
      throw new Error(`${pathPrefix}: unable to compare from/to bounds.`);
    }
    if (fromMs > toMs) {
      throw new Error(`${pathPrefix}: 'from' must be less than or equal to 'to'.`);
    }
    // Period levels drop the clock (normalizeDatetimeRangeBound) and both ends are inclusive,
    // so identical bounds select exactly one day/week/month/quarter/year.
    if (fromMs === toMs && !isPeriodLevel && fromStr.includes('T') && toStr.includes('T')) {
      throw new Error(
        `${pathPrefix}: identical from/to datetimes produce an empty half-open range on the backend. Use the start of the next ${granularity} bucket as exclusive 'to' (e.g. 11:00 → 12:00 for Hours).`,
      );
    }
  }
}

function validateRangeBound(bound: string, granularity: string, path: string): void {
  if (!isValidIsoDateString(bound)) {
    throw new Error(`${path}: invalid date bound '${bound}'. Expected ISO date or datetime.`);
  }
  if (!PERIOD_DATE_LEVELS.includes(granularity) && bound.indexOf('T') === -1) {
    throw new Error(`${path}: ${granularity} range bounds must include a time component.`);
  }
}

/**
 * Normalizes a date range bound to the string the backend expects for the given date level.
 *
 * @param bound - The bound, as a `Date` or a string.
 * @param granularity - The date level of the filtered attribute.
 * @returns The calendar date only for period levels (`Years` to `Days`); otherwise the bound's
 *   string form unchanged. A bound that is not a valid ISO date is returned as a string unchanged.
 */
export function normalizeDatetimeRangeBound(bound: Date | string, granularity: string): string {
  const boundStr = toDateBoundString(bound);
  if (!isValidIsoDateString(boundStr)) {
    return boundStr;
  }
  if (PERIOD_DATE_LEVELS.includes(granularity)) {
    return stripClockFromIsoDateTime(boundStr);
  }
  return boundStr;
}
