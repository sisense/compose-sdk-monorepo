import { isValidIsoDateString, RELATIVE_DATE_LEVELS } from './datetime-validation-utils.js';

const MAX_RELATIVE_OFFSET = 10_000;

/**
 * Validates the arguments of a relative date filter.
 *
 * @param granularity - The date level of the filtered attribute.
 * @param offset - The number of periods to shift from the anchor.
 * @param count - The number of periods the filter covers.
 * @param anchor - Optional anchor date, as a `Date` or an ISO string.
 * @param pathPrefix - Prefix of the error messages.
 * @throws Error if the level does not support relative filters, `offset` or `count` is not
 *   finite, `count` is not positive, `offset` is out of range, or the anchor is not a valid date.
 */
export function validateDatetimeRelativeFilter(
  granularity: string,
  offset: number,
  count: number,
  anchor: Date | string | undefined,
  pathPrefix: string,
): void {
  if (!RELATIVE_DATE_LEVELS.includes(granularity)) {
    throw new Error(
      `${pathPrefix}args[0]: relative date filters do not support ${granularity}. Supported levels: ${RELATIVE_DATE_LEVELS.join(
        ', ',
      )}.`,
    );
  }

  if (!Number.isFinite(offset) || !Number.isFinite(count)) {
    throw new Error(`${pathPrefix}: offset and count must be finite numbers.`);
  }

  if (count <= 0) {
    throw new Error(`${pathPrefix}args[2]: count must be greater than zero.`);
  }

  if (Math.abs(offset) > MAX_RELATIVE_OFFSET) {
    throw new Error(
      `${pathPrefix}args[1]: offset magnitude must be at most ${MAX_RELATIVE_OFFSET}.`,
    );
  }

  if (anchor !== undefined) {
    const anchorStr = anchor instanceof Date ? anchor.toISOString() : anchor;
    if (!isValidIsoDateString(anchorStr)) {
      throw new Error(`${pathPrefix}args[3]: anchor must be a valid ISO date or datetime.`);
    }
  }
}
