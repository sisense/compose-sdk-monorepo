import { useCallback } from 'react';

import { formatDateValue } from '@/domains/query-execution/core/date-formats';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { formatDatetimeString } from '@/shared/formatters/format-datetime-string';

/** Formats a date, or a date string, with a date format mask. */
export type DatetimeFormatter = (value: Date | string, format: string) => string;

/**
 * Returns a date formatter that uses the locale and date config of the current Sisense app.
 *
 * @returns The date formatter.
 */
export const useDatetimeFormatter = (): DatetimeFormatter => {
  const { app } = useSisenseContext();

  return useCallback(
    (value: Date | string, format: string) => {
      const dateFormatter = (date: Date, format: string) =>
        formatDateValue(date, format, app?.settings.locale, app?.settings.dateConfig);

      return formatDatetimeString(value, dateFormatter, format);
    },
    [app],
  );
};
