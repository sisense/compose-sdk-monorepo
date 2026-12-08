import { DateLevels } from '@sisense/sdk-data';

import {
  MAX_ZERO_FILLED_BUCKETS,
  withMissingDateBucketsAsZeros,
  withNullValuesAsZeros,
} from './sparkline-zero-fill.js';

const DAY = 24 * 60 * 60 * 1000;

describe('kpi - sparkline zero-fill', () => {
  describe('withNullValuesAsZeros', () => {
    it('replaces null values with zero and keeps every other field', () => {
      expect(
        withNullValuesAsZeros([
          { x: 0, y: null, categoryDisplayValue: 'A' },
          { x: 1, y: 5 },
        ]),
      ).toEqual([
        { x: 0, y: 0, categoryDisplayValue: 'A' },
        { x: 1, y: 5 },
      ]);
    });
  });

  describe('withMissingDateBucketsAsZeros', () => {
    it('adds a zero point for each missing month, on calendar month boundaries', () => {
      const points = [
        { x: Date.UTC(2026, 0, 1), y: 1 },
        { x: Date.UTC(2026, 3, 1), y: 4 },
      ];

      expect(withMissingDateBucketsAsZeros(DateLevels.Months)(points)).toEqual([
        { x: Date.UTC(2026, 0, 1), y: 1 },
        { x: Date.UTC(2026, 1, 1), y: 0 },
        { x: Date.UTC(2026, 2, 1), y: 0 },
        { x: Date.UTC(2026, 3, 1), y: 4 },
      ]);
    });

    it('adds a zero point for each missing day', () => {
      const start = Date.UTC(2026, 0, 1);
      const points = [
        { x: start, y: 1 },
        { x: start + DAY, y: 2 },
        { x: start + 3 * DAY, y: 4 },
      ];

      expect(withMissingDateBucketsAsZeros(DateLevels.Days)(points)).toEqual([
        { x: start, y: 1 },
        { x: start + DAY, y: 2 },
        { x: start + 2 * DAY, y: 0 },
        { x: start + 3 * DAY, y: 4 },
      ]);
    });

    it('adds nothing between consecutive buckets', () => {
      const points = [
        { x: Date.UTC(2026, 0, 1), y: 1 },
        { x: Date.UTC(2027, 0, 1), y: 2 },
      ];

      expect(withMissingDateBucketsAsZeros(DateLevels.Years)(points)).toEqual(points);
    });

    it('adds nothing for a granularity whose next bucket cannot be computed', () => {
      const points = [
        { x: 0, y: 1 },
        { x: 10_000, y: 2 },
      ];

      expect(withMissingDateBucketsAsZeros(DateLevels.Seconds)(points)).toEqual(points);
    });

    it('adds nothing for points out of order', () => {
      const points = [
        { x: Date.UTC(2026, 5, 1), y: 1 },
        { x: Date.UTC(2026, 0, 1), y: 2 },
      ];

      expect(withMissingDateBucketsAsZeros(DateLevels.Months)(points)).toEqual(points);
    });

    it('adds nothing anywhere when only some points are out of order', () => {
      // Without the check, January → April would gain February and March zeros, and the real
      // February that follows would then be drawn twice.
      const points = [
        { x: Date.UTC(2026, 0, 1), y: 1 },
        { x: Date.UTC(2026, 3, 1), y: 4 },
        { x: Date.UTC(2026, 1, 1), y: 2 },
      ];

      expect(withMissingDateBucketsAsZeros(DateLevels.Months)(points)).toEqual(points);
    });

    it('adds nothing for two points in the same bucket', () => {
      const points = [
        { x: Date.UTC(2026, 0, 1), y: 1 },
        { x: Date.UTC(2026, 0, 1), y: 2 },
        { x: Date.UTC(2026, 3, 1), y: 4 },
      ];

      expect(withMissingDateBucketsAsZeros(DateLevels.Months)(points)).toEqual(points);
    });

    it('adds nothing when the gaps would add more points than the cap', () => {
      const start = Date.UTC(2020, 0, 1);
      const points = [
        { x: start, y: 1 },
        { x: start + (MAX_ZERO_FILLED_BUCKETS + 2) * DAY, y: 2 },
      ];

      expect(withMissingDateBucketsAsZeros(DateLevels.Days)(points)).toEqual(points);
    });

    it('adds nothing when several gaps, each under the cap, add more points than it together', () => {
      const start = Date.UTC(2020, 0, 1);
      const halfCapGap = (MAX_ZERO_FILLED_BUCKETS / 2 + 1) * DAY;
      const points = [
        { x: start, y: 1 },
        { x: start + halfCapGap, y: 2 },
        { x: start + 2 * halfCapGap, y: 3 },
        { x: start + 3 * halfCapGap, y: 4 },
      ];

      expect(withMissingDateBucketsAsZeros(DateLevels.Days)(points)).toEqual(points);
    });

    it('fills a gap of exactly the cap', () => {
      const start = Date.UTC(2020, 0, 1);
      const points = [
        { x: start, y: 1 },
        { x: start + (MAX_ZERO_FILLED_BUCKETS + 1) * DAY, y: 2 },
      ];

      expect(withMissingDateBucketsAsZeros(DateLevels.Days)(points)).toHaveLength(
        MAX_ZERO_FILLED_BUCKETS + 2,
      );
    });
  });

  describe("withMissingDateBucketsAsZeros: an added bucket's category value", () => {
    const JAN = Date.UTC(2026, 0, 1);
    const FEB = Date.UTC(2026, 1, 1);
    const MAR = Date.UTC(2026, 2, 1);
    const APR = Date.UTC(2026, 3, 1);

    it('takes the form a query returns a date in: no fraction, no offset', () => {
      const points = [
        { x: JAN, y: 1, categoryValue: '2026-01-01T00:00:00' },
        { x: APR, y: 4, categoryValue: '2026-04-01T00:00:00' },
      ];

      expect(withMissingDateBucketsAsZeros(DateLevels.Months)(points)).toEqual([
        points[0],
        { x: FEB, y: 0, categoryValue: '2026-02-01T00:00:00' },
        { x: MAR, y: 0, categoryValue: '2026-03-01T00:00:00' },
        points[1],
      ]);
    });

    it('takes the form a date gets in explicitly passed data: milliseconds and a Z offset', () => {
      const points = [
        { x: JAN, y: 1, categoryValue: '2026-01-01T00:00:00.000Z' },
        { x: MAR, y: 3, categoryValue: '2026-03-01T00:00:00.000Z' },
      ];

      expect(withMissingDateBucketsAsZeros(DateLevels.Months)(points)[1]).toEqual({
        x: FEB,
        y: 0,
        categoryValue: '2026-02-01T00:00:00.000Z',
      });
    });

    it('takes the form with a Z offset and no fraction', () => {
      const points = [
        { x: JAN, y: 1, categoryValue: '2026-01-01T00:00:00Z' },
        { x: MAR, y: 3, categoryValue: '2026-03-01T00:00:00Z' },
      ];

      expect(withMissingDateBucketsAsZeros(DateLevels.Months)(points)[1]).toEqual({
        x: FEB,
        y: 0,
        categoryValue: '2026-02-01T00:00:00Z',
      });
    });

    it('keeps the placeholder date of a time-of-day aggregate', () => {
      // A time-of-day aggregate's cells carry the placeholder date 1111-11-11, which the data
      // table places on 1970-01-01.
      const hour = (h: number) => Date.UTC(1970, 0, 1, h);
      const points = [
        { x: hour(5), y: 1, categoryValue: '1111-11-11T05:00:00' },
        { x: hour(7), y: 3, categoryValue: '1111-11-11T07:00:00' },
      ];

      expect(withMissingDateBucketsAsZeros(DateLevels.AggHours)(points)[1]).toEqual({
        x: hour(6),
        y: 0,
        categoryValue: '1111-11-11T06:00:00',
      });
    });

    it('gives the added bucket no category value when its neighbors use a form it cannot reproduce', () => {
      const points = [
        { x: Date.UTC(2025, 11, 31, 22), y: 1, categoryValue: '2026-01-01T00:00:00+02:00' },
        { x: Date.UTC(2026, 1, 28, 22), y: 3, categoryValue: '2026-03-01T00:00:00+02:00' },
      ];

      const added = withMissingDateBucketsAsZeros(DateLevels.Months)(points)[1];

      expect(added.y).toBe(0);
      expect(added).not.toHaveProperty('categoryValue');
    });

    it('gives the added bucket no category value when its two neighbors disagree on the form', () => {
      const points = [
        { x: JAN, y: 1, categoryValue: '2026-01-01T00:00:00' },
        { x: MAR, y: 3, categoryValue: '2026-03-01T00:00:00.000Z' },
      ];

      expect(withMissingDateBucketsAsZeros(DateLevels.Months)(points)[1]).toEqual({
        x: FEB,
        y: 0,
      });
    });

    it('gives the added bucket no category value when a neighbor has none', () => {
      const points = [
        { x: JAN, y: 1, categoryValue: '2026-01-01T00:00:00' },
        { x: MAR, y: 3 },
      ];

      expect(withMissingDateBucketsAsZeros(DateLevels.Months)(points)[1]).toEqual({
        x: FEB,
        y: 0,
      });
    });
  });
});
