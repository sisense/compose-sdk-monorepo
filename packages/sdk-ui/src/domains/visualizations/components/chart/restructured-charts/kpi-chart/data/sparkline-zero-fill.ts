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
 * of a missing bucket, nor for a granularity whose next bucket cannot be computed. When the gaps would add more than
 * {@link MAX_ZERO_FILLED_BUCKETS} points, none is added.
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
      let cursor = getNextContinuousDate(from.x, granularity);
      while (cursor < to.x - halfInterval) {
        if (added.length === budget) return undefined;
        added.push({ x: cursor, y: 0 });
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
