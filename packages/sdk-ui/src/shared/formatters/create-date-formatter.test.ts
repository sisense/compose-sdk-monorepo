import { defaultDateConfig } from '@/domains/query-execution/core/date-formats';

import { createDateFormatter } from './create-date-formatter.js';

describe('createDateFormatter', () => {
  const utcMidnight = new Date('2024-01-05T00:00:00Z');
  const newYorkConfig = { ...defaultDateConfig, timeZone: 'America/New_York' };

  it('formats in the configured timezone when no timezone is given', () => {
    const formatter = createDateFormatter(undefined, newYorkConfig);

    expect(formatter(utcMidnight, 'yyyy-MM-dd')).toBe('2024-01-04');
  });

  it('formats in the given timezone instead of the configured one', () => {
    const formatter = createDateFormatter(undefined, newYorkConfig);

    expect(formatter(utcMidnight, 'yyyy-MM-dd', 'UTC')).toBe('2024-01-05');
  });

  it('formats with the default config when none is passed', () => {
    const formatter = createDateFormatter();

    expect(formatter(utcMidnight, 'yyyy-MM-dd')).toBe('2024-01-05');
  });
});
