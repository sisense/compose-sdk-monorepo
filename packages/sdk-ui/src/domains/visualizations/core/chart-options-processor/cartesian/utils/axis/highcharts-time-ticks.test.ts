import Highcharts from '@sisense/sisense-charts';

/**
 * Guards the reason continuous date axes render their ticks with `time.useUTC`: data points sit
 * on UTC boundaries, and only UTC ticks share them in every browser timezone. Unit tests run with
 * TZ=utc, where local and UTC ticks coincide, so these tests switch the process timezone.
 */

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

const DAY = { unitName: 'day', unitRange: MS_PER_DAY, count: 1 };
const WEEK = { unitName: 'week', unitRange: 7 * MS_PER_DAY, count: 1 };
const HOUR = { unitName: 'hour', unitRange: MS_PER_HOUR, count: 1 };
const MS_PER_MINUTE = 60 * 1000;
const HALF_HOUR = { unitName: 'minute', unitRange: MS_PER_MINUTE, count: 30 };

const getTicks = (
  useUTC: boolean,
  interval: typeof DAY,
  min: number,
  max: number,
  startOfWeek?: number,
): number[] =>
  Array.from(
    new Highcharts.Time({ useUTC }).getTimeTicks(
      interval as Highcharts.TimeNormalizedObject,
      min,
      max,
      startOfWeek,
    ),
  );

const withTimezone = (timeZone: string, run: () => void) => {
  const originalTimeZone = process.env.TZ;
  process.env.TZ = timeZone;
  try {
    run();
  } finally {
    process.env.TZ = originalTimeZone;
  }
};

describe('Highcharts time ticks of continuous date axes', () => {
  it('places day ticks on UTC midnight only when useUTC is on (Europe/Kyiv)', () => {
    withTimezone('Europe/Kyiv', () => {
      const min = Date.UTC(2024, 2, 1);
      const max = Date.UTC(2024, 2, 5);

      const utcTicks = getTicks(true, DAY, min, max);
      const localTicks = getTicks(false, DAY, min, max);

      expect(utcTicks).toEqual([0, 1, 2, 3, 4].map((day) => Date.UTC(2024, 2, 1 + day)));
      // Local midnight in Kyiv (UTC+2 in winter) is 2 hours before UTC midnight
      expect(localTicks.length).toBeGreaterThan(0);
      localTicks.forEach((tick) => expect((tick + 2 * MS_PER_HOUR) % MS_PER_DAY).toBe(0));
      expect(localTicks).toContain(Date.UTC(2024, 2, 2) - 2 * MS_PER_HOUR);
    });
  });

  it('places week ticks on Monday UTC midnight with startOfWeek 1 (Europe/Kyiv)', () => {
    withTimezone('Europe/Kyiv', () => {
      const min = Date.UTC(2024, 2, 4); // Monday
      const max = Date.UTC(2024, 3, 1); // Monday

      const ticks = getTicks(true, WEEK, min, max, 1);

      expect(ticks).toEqual([0, 1, 2, 3, 4].map((week) => Date.UTC(2024, 2, 4 + week * 7)));
      ticks.forEach((tick) => expect(new Date(tick).getUTCDay()).toBe(1));
    });
  });

  it('places hour ticks on whole UTC hours only when useUTC is on (Asia/Kolkata)', () => {
    withTimezone('Asia/Kolkata', () => {
      const min = Date.UTC(2024, 2, 1, 0);
      const max = Date.UTC(2024, 2, 1, 4);

      const utcTicks = getTicks(true, HOUR, min, max);
      const localTicks = getTicks(false, HOUR, min, max);

      expect(utcTicks).toEqual([0, 1, 2, 3, 4].map((hour) => Date.UTC(2024, 2, 1, hour)));
      // Kolkata is UTC+5:30, so its whole hours fall at half past the UTC hour
      localTicks.forEach((tick) => expect(new Date(tick).getUTCMinutes()).toBe(30));
    });
  });

  it('places minute ticks on UTC half hours only when useUTC is on (Asia/Kathmandu)', () => {
    withTimezone('Asia/Kathmandu', () => {
      const min = Date.UTC(2024, 2, 1, 0, 0);
      const max = Date.UTC(2024, 2, 1, 2, 0);

      const utcTicks = getTicks(true, HALF_HOUR, min, max);
      const localTicks = getTicks(false, HALF_HOUR, min, max);

      expect(utcTicks).toEqual([0, 30, 60, 90, 120].map((minute) => min + minute * MS_PER_MINUTE));
      // Kathmandu is UTC+5:45, so its half hours fall at a quarter past or to the UTC hour
      expect(localTicks.length).toBeGreaterThan(0);
      localTicks.forEach((tick) => expect([15, 45]).toContain(new Date(tick).getUTCMinutes()));
    });
  });
});
