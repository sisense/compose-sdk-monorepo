import { DateLevels } from '@sisense/sdk-data';

import {
  getInterval,
  getNextContinuousDate,
} from '@/domains/visualizations/core/chart-options-processor/cartesian/utils/axis/date-utils.js';

import type { KpiChartData } from '../types.js';

/** One point of the KPI sparkline. */
export type SparklinePoint = NonNullable<KpiChartData['sparklinePoints']>[number];

/**
 * Upper bound on the date buckets {@link withMissingDateBucketsAsZeros} adds to one sparkline.
 * A wider gap than this (for example years of 15-minute buckets) is left as it is, so a sparse
 * result can never become a sparkline of hundreds of thousands of points.
 */
export const MAX_ZERO_FILLED_BUCKETS = 1000;

/**
 * Date granularities whose next bucket can be computed (see `getNextContinuousDate`). A
 * sparkline at any other granularity (`Minutes`, `Seconds`, `WeekOfYear`) gets no added
 * buckets.
 */
const FILLABLE_GRANULARITIES = new Set<string>([
  DateLevels.Years,
  DateLevels.Quarters,
  DateLevels.Months,
  DateLevels.Weeks,
  DateLevels.Days,
  DateLevels.Hours,
  DateLevels.MinutesRoundTo30,
  DateLevels.MinutesRoundTo15,
  DateLevels.AggHours,
  DateLevels.AggMinutesRoundTo30,
  DateLevels.AggMinutesRoundTo15,
  DateLevels.AggMinutesRoundTo1,
]);

/**
 * Writes a bucket's epoch back as a raw date string, in one of the forms a date category's cells
 * arrive in. Each keeps at least whole seconds, so no two buckets of any fillable granularity
 * share a string.
 */
type RawDateFormat = (epochMs: number) => string;

/**
 * Writes an epoch as `'2026-01-01T00:00:00.000Z'` (`Date#toISOString`), the form a date gets in
 * explicitly passed data (see `createDataTableFromData`).
 *
 * @param epochMs - The bucket's epoch.
 * @returns The raw date string.
 */
function isoWithMilliseconds(epochMs: number): string {
  return new Date(epochMs).toISOString();
}

/**
 * Writes an epoch as `'2026-01-01T00:00:00'`, with no fraction and no offset: the form a query
 * returns.
 *
 * @param epochMs - The bucket's epoch.
 * @returns The raw date string.
 */
function isoWithoutOffset(epochMs: number): string {
  return isoWithMilliseconds(epochMs).slice(0, 19);
}

/**
 * Writes an epoch as `'2026-01-01T00:00:00Z'`.
 *
 * @param epochMs - The bucket's epoch.
 * @returns The raw date string.
 */
function isoWithZuluOffset(epochMs: number): string {
  return `${isoWithoutOffset(epochMs)}Z`;
}

/**
 * Writes an epoch as `'1111-11-11T05:00:00'`: a time-of-day aggregate, whose cells carry the
 * placeholder date 1111-11-11 that the data table places on 1970-01-01 (see
 * `createDataTableFromData`).
 *
 * @param epochMs - The bucket's epoch, on 1970-01-01.
 * @returns The raw date string.
 */
function timeOfDayAggregate(epochMs: number): string {
  return isoWithoutOffset(epochMs).replace(/^1970-01-01T/, '1111-11-11T');
}

/**
 * The raw date forms {@link withMissingDateBucketsAsZeros} can write an added bucket's category
 * value in. A raw date without an offset is read as UTC (`parseISOWithTimezoneCheck`), which is
 * what makes these the exact inverse of the bucket's `x`.
 */
const RAW_DATE_FORMATS: readonly RawDateFormat[] = [
  isoWithoutOffset,
  isoWithMilliseconds,
  isoWithZuluOffset,
  timeOfDayAggregate,
];

/**
 * Finds the raw date form both ends of a gap are written in, i.e. the one that turns each end's
 * `x` back into exactly its `categoryValue`.
 *
 * @param from - The point before the gap.
 * @param to - The point after the gap.
 * @returns The shared form, or `undefined` when an end has no category value, or no known form
 * reproduces both (for example a raw date with a `+02:00` offset).
 */
function findRawDateFormat(from: SparklinePoint, to: SparklinePoint): RawDateFormat | undefined {
  return RAW_DATE_FORMATS.find(
    (format) => format(from.x) === from.categoryValue && format(to.x) === to.categoryValue,
  );
}

/**
 * Draws the sparkline's `null` values as `0`, so a bucket whose measure is missing is a point
 * on the line instead of a gap in it.
 *
 * @param points - Sparkline points.
 * @returns The points, each `null` `y` replaced by `0`.
 */
export const withNullValuesAsZeros = (points: readonly SparklinePoint[]): SparklinePoint[] =>
  points.map((point) => (point.y === null ? { ...point, y: 0 } : point));

/**
 * Adds a `0` point for every date bucket the query returned no row for, between the first and
 * the last bucket it did return. Without it, the line runs straight across a missing bucket as
 * if the measure had changed steadily.
 *
 * A point is added wherever two consecutive points are more than one bucket (and a half, which
 * absorbs daylight-saving shifts) apart. Nothing is added when any point is out of order (for
 * example after `onDataReady` reorders the rows), since a gap between two of them is no evidence
 * of a missing bucket, nor for a granularity whose next bucket cannot be computed. When the gaps
 * would add more than {@link MAX_ZERO_FILLED_BUCKETS} points, none is added.
 *
 * An added point's `categoryValue` is its date, written exactly as the points on either side of the
 * gap write theirs, so a point event reports it in the same form as a bucket a row backs (and a
 * filter built from it matches the same way). When the two sides share no form this can reproduce,
 * the added point has no `categoryValue`.
 *
 * @param granularity - Date granularity of the category the points' `x` epochs come from.
 * @returns A transformer of sparkline points ordered by `x`.
 */
export const withMissingDateBucketsAsZeros =
  (granularity: string) =>
  (points: readonly SparklinePoint[]): SparklinePoint[] => {
    const ascending = points.every((point, index) => index === 0 || point.x > points[index - 1].x);
    if (!FILLABLE_GRANULARITIES.has(granularity) || points.length < 2 || !ascending) {
      return [...points];
    }
    const halfInterval = getInterval(granularity) / 2;
    // The points one gap needs, or `undefined` as soon as it needs more than `budget`.
    const missingPoints = (
      from: SparklinePoint,
      to: SparklinePoint,
      budget: number,
    ): SparklinePoint[] | undefined => {
      const added: SparklinePoint[] = [];
      const format = findRawDateFormat(from, to);
      let cursor = getNextContinuousDate(from.x, granularity);
      while (cursor < to.x - halfInterval) {
        if (added.length === budget) return undefined;
        added.push({ x: cursor, y: 0, ...(format && { categoryValue: format(cursor) }) });
        cursor = getNextContinuousDate(cursor, granularity);
      }
      return added;
    };

    // One budget across all gaps, so no more than the cap is ever allocated.
    const gaps: SparklinePoint[][] = [];
    let budget = MAX_ZERO_FILLED_BUCKETS;
    for (let index = 1; index < points.length; index++) {
      const gap = missingPoints(points[index - 1], points[index], budget);
      if (!gap) return [...points];
      budget -= gap.length;
      gaps.push(gap);
    }
    return points.flatMap((point, index) => (index === 0 ? [point] : [...gaps[index - 1], point]));
  };
