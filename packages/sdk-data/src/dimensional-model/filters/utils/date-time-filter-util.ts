import { DatetimeLevel } from './types.js';

/**
 * Normalizes a datetime level for the filter editor.
 *
 * @param level - The datetime level, in any letter case.
 * @param bucket - The time bucket size, in minutes, for a minutes level.
 * @returns The lower-cased level, `years` when no level is given, or `hours` for a minutes level
 *   with a 60-minute bucket.
 */
export const getCorrectTimeLevel = (level?: DatetimeLevel, bucket?: string): DatetimeLevel => {
  let newLevel = level ? (level.toLocaleLowerCase() as DatetimeLevel) : DatetimeLevel.YEARS;

  if (newLevel === DatetimeLevel.MINUTES && bucket === '60') {
    newLevel = DatetimeLevel.HOURS;
  }

  return newLevel;
};
