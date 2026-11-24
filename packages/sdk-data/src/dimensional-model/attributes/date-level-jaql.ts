/* eslint-disable sonarjs/no-nested-switch */
import type { DateLevelJaql } from '../interfaces.js';
import { DateLevels } from '../types.js';

const MINUTES_LEVEL = 'minutes';
const SECONDS_LEVEL = 'seconds';

/**
 * Translates a granularity (see {@link DateLevels}) to its JAQL level fields.
 *
 * @param granularity - Date granularity.
 * @returns The JAQL level fields.
 */
export const translateGranularityToJaql = (granularity: string): DateLevelJaql => {
  switch (granularity) {
    case DateLevels.Years:
    case DateLevels.Quarters:
    case DateLevels.Months:
    case DateLevels.Weeks:
    case DateLevels.Days:
      return { level: granularity.toLowerCase() };
    case DateLevels.Hours:
      return { dateTimeLevel: MINUTES_LEVEL, bucket: '60' };
    case DateLevels.MinutesRoundTo30:
      return { dateTimeLevel: MINUTES_LEVEL, bucket: '30' };
    case DateLevels.MinutesRoundTo15:
      return { dateTimeLevel: MINUTES_LEVEL, bucket: '15' };
    case DateLevels.Minutes:
      return { dateTimeLevel: MINUTES_LEVEL, bucket: '1' };
    case DateLevels.Seconds:
      return { dateTimeLevel: SECONDS_LEVEL, bucket: '0' };
    case DateLevels.AggHours:
      return { level: MINUTES_LEVEL, bucket: '60' };
    case DateLevels.AggMinutesRoundTo30:
      return { level: MINUTES_LEVEL, bucket: '30' };
    case DateLevels.AggMinutesRoundTo15:
      return { level: MINUTES_LEVEL, bucket: '15' };
    case DateLevels.AggMinutesRoundTo1:
      return { level: MINUTES_LEVEL, bucket: '1' };
    // Date-PART extraction → JAQL `dateTimePart` (engine DateTimeLevelPartFunction).
    // Value is the lowercase Level token; e.g. week-of-year = 'weeks'. Live-verified
    // against AE (dateTimePart:'weeks' → ordinals 1..53).
    case DateLevels.WeekOfYear:
      return { dateTimePart: 'weeks' };
    default:
      console.warn('Unsupported level');
      return { level: granularity };
  }
};

const returnUnsupported = (lvl: string | undefined): string => {
  console.warn('Unsupported granularity', lvl);
  // An absent level is handed back as is (undefined), as callers have always received it.
  return lvl as string;
};

/**
 * Translates JAQL level fields back to a granularity (see {@link DateLevels}).
 *
 * @param json - JAQL carrying `level`, `dateTimeLevel` or `dateTimePart`, with an optional `bucket`.
 * @returns The granularity.
 */
export const translateJaqlToGranularity = (json: DateLevelJaql): string => {
  if (json.dateTimePart) {
    return json.dateTimePart === 'weeks'
      ? DateLevels.WeekOfYear
      : returnUnsupported(json.dateTimePart);
  }

  if (json.dateTimeLevel) {
    if (json.dateTimeLevel !== 'minutes' && json.dateTimeLevel !== 'seconds') {
      return returnUnsupported(json.dateTimeLevel);
    }

    // Fusion stores the seconds level with no bucket; seconds has only one bucket ('0').
    if (json.dateTimeLevel === 'seconds' && json.bucket === undefined) {
      return DateLevels.Seconds;
    }

    switch (json.bucket) {
      case '60':
        return DateLevels.Hours;
      case '30':
        return DateLevels.MinutesRoundTo30;
      case '15':
        return DateLevels.MinutesRoundTo15;
      case '1':
        return DateLevels.Minutes;
      case '0':
        return DateLevels.Seconds;
      default:
        return returnUnsupported(json.dateTimeLevel);
    }
  }

  switch (json.level) {
    case 'years':
      return DateLevels.Years;
    case 'quarters':
      return DateLevels.Quarters;
    case 'months':
      return DateLevels.Months;
    case 'weeks':
      return DateLevels.Weeks;
    case 'days':
      return DateLevels.Days;
    case 'minutes':
      switch (json.bucket) {
        case '60':
          return DateLevels.AggHours;
        case '30':
          return DateLevels.AggMinutesRoundTo30;
        case '15':
          return DateLevels.AggMinutesRoundTo15;
        case '1':
          return DateLevels.AggMinutesRoundTo1;
        default:
          return returnUnsupported(json.level);
      }
    default:
      return returnUnsupported(json.level);
  }
};

/**
 * Gets the key a level's format is stored under in a JAQL `format.mask`.
 *
 * @param levelJaql - The JAQL level fields.
 * @returns The mask key, for example `years` or `minutes`.
 */
export const getLevelMaskKey = (levelJaql: DateLevelJaql): string | undefined =>
  levelJaql.dateTimeLevel || levelJaql.level || levelJaql.dateTimePart;

/**
 * Builds the suffix a level adds to an element id, for example `_years` or `_minutes_60`.
 *
 * @param levelJaql - The JAQL level fields.
 * @returns The id suffix.
 */
export const getLevelIdSuffix = (levelJaql: DateLevelJaql): string => {
  const { level = '', dateTimeLevel = '', dateTimePart = '', bucket } = levelJaql;
  const levelPart = `_${(level || dateTimeLevel || dateTimePart).toLowerCase()}`;
  return bucket ? `${levelPart}_${bucket}` : levelPart;
};

/** The level and format fields of a serialized or JAQL element. */
type LevelJson = DateLevelJaql & {
  granularity?: unknown;
  format?: unknown;
  [key: string]: unknown;
};

/**
 * Reads the granularity that is stored on a serialized or JAQL element, with no default.
 *
 * The serialized form carries `granularity`; the JAQL form carries `level`, `dateTimeLevel` or
 * `dateTimePart`, with an optional `bucket`.
 *
 * @param json - Serialized or JAQL element.
 * @returns The granularity, or undefined when no level is stored.
 */
export const readStoredGranularity = (json: LevelJson | undefined): string | undefined => {
  if (typeof json?.granularity === 'string') {
    return json.granularity;
  }
  const hasLevel = Boolean(json?.level || json?.dateTimeLevel || json?.dateTimePart);
  return json && hasLevel ? translateJaqlToGranularity(json) : undefined;
};

const KNOWN_GRANULARITIES: ReadonlySet<string> = new Set(
  Object.values(DateLevels).flatMap((level): string[] =>
    typeof level === 'string' ? [level] : [],
  ),
);

/**
 * Reads the date level stored on a calculated dimension, with no default: the serialized
 * `granularity`, or the JAQL level fields of a DATETIME calculated dimension. A level on a
 * calculated dimension of another type is ignored, the same way filter compare ids ignore it.
 * JAQL level fields that map to no known granularity (a date part other than week of year, for
 * one) are ignored too: they could not be written back as they were read.
 *
 * @param json - Serialized or JAQL calculated dimension.
 * @returns The granularity, or undefined when none applies.
 */
export const readCalculatedDimensionGranularity = (
  json: (LevelJson & { datatype?: unknown }) | undefined,
): string | undefined => {
  if (typeof json?.granularity === 'string') {
    return json.granularity;
  }
  const granularity = json?.datatype === 'datetime' ? readStoredGranularity(json) : undefined;
  return granularity !== undefined && KNOWN_GRANULARITIES.has(granularity)
    ? granularity
    : undefined;
};

/**
 * Reads the date format of a level: a serialized format string, or the JAQL `format.mask` entry
 * of the level.
 *
 * @param json - Serialized or JAQL element.
 * @param granularity - The granularity of the element.
 * @returns The format, or undefined when none is stored.
 */
export const readStoredLevelFormat = (json: LevelJson, granularity: string): string | undefined => {
  const { format } = json;
  if (typeof format === 'string') {
    return format;
  }
  const maskKey = getLevelMaskKey(translateGranularityToJaql(granularity));
  const mask: unknown = format && typeof format === 'object' && 'mask' in format && format.mask;
  const levelMask: unknown =
    maskKey && mask && typeof mask === 'object'
      ? (mask as Record<string, unknown>)[maskKey]
      : undefined;
  return typeof levelMask === 'string' ? levelMask : undefined;
};
