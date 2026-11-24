import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { parseISOWithTimezoneCheck } from '@/shared/utils/parseISOWithTimezoneCheck';

import { parseCalculatedDimensionDateText } from './parse-calculated-dimension-date-text';

describe('parseCalculatedDimensionDateText', () => {
  const ORIGINAL_TZ = process.env.TZ;

  afterAll(() => {
    process.env.TZ = ORIGINAL_TZ;
  });

  // The result must not depend on the browser zone: it is read as UTC, like a zone-less ISO value
  describe.each(['UTC', 'Asia/Jerusalem', 'America/New_York'])('in a %s browser', (tz) => {
    beforeEach(() => {
      process.env.TZ = tz;
    });

    it('reads the engine text day first, with a 24-hour clock and a meridiem that adds nothing', () => {
      expect(parseCalculatedDimensionDateText('15/7/2011 03:00:00 AM')?.toISOString()).toBe(
        '2011-07-15T03:00:00.000Z',
      );
      expect(parseCalculatedDimensionDateText('21/7/2011 15:00:00 PM')?.toISOString()).toBe(
        '2011-07-21T15:00:00.000Z',
      );
      // day and month both up to 12: still day first
      expect(parseCalculatedDimensionDateText('1/8/2011 00:00:00 AM')?.toISOString()).toBe(
        '2011-08-01T00:00:00.000Z',
      );
    });

    it('gives the same date as the ISO value of the same moment', () => {
      expect(parseCalculatedDimensionDateText('1/1/2011 00:00:00 AM')).toEqual(
        parseISOWithTimezoneCheck('2011-01-01T00:00:00'),
      );
      expect(parseCalculatedDimensionDateText('15/7/2011 03:00:00 AM')).toEqual(
        parseISOWithTimezoneCheck('2011-07-15T03:00:00'),
      );
    });
  });

  it('reads the shorter forms', () => {
    expect(parseCalculatedDimensionDateText('4/1/2012')?.toISOString()).toBe(
      '2012-01-04T00:00:00.000Z',
    );
    expect(parseCalculatedDimensionDateText('4/1/2012 10:30')?.toISOString()).toBe(
      '2012-01-04T10:30:00.000Z',
    );
  });

  it('leaves anything else alone', () => {
    expect(parseCalculatedDimensionDateText('2011-01-01T00:00:00')).toBeUndefined();
    expect(parseCalculatedDimensionDateText('31/4/2011')).toBeUndefined();
    expect(parseCalculatedDimensionDateText('1/13/2011')).toBeUndefined();
    expect(parseCalculatedDimensionDateText('1/1/2011 24:00:00')).toBeUndefined();
    // a minute out of range, an unknown meridiem and an extra word are each refused on their own
    expect(parseCalculatedDimensionDateText('1/1/2011 10:60')).toBeUndefined();
    expect(parseCalculatedDimensionDateText('1/1/2011 10:00 XX')).toBeUndefined();
    expect(parseCalculatedDimensionDateText('1/1/2011 10:00 AM x')).toBeUndefined();
    expect(parseCalculatedDimensionDateText('N\\A')).toBeUndefined();
    expect(parseCalculatedDimensionDateText(undefined)).toBeUndefined();
  });
});
