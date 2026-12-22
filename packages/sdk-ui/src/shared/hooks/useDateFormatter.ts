import { useCallback } from 'react';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

import type { DateFormatter } from '../formatters/create-date-formatter.js';
import { createDateFormatter } from '../formatters/create-date-formatter.js';

/**
 * A hook that returns a date formatter function.
 *
 * @returns A function that formats dates, in the app's configured timezone unless a timezone is
 *   passed to it.
 */
export function useDateFormatter() {
  const { app } = useSisenseContext();

  return useCallback<DateFormatter>(
    (date: Date, format: string, timeZone?: string) =>
      createDateFormatter(app?.settings.locale, app?.settings.dateConfig)(date, format, timeZone),
    [app?.settings.locale, app?.settings.dateConfig],
  );
}
