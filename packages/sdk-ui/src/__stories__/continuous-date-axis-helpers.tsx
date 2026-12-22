import type { ReactNode } from 'react';
import { useMemo } from 'react';

import { defaultDateConfig } from '../domains/query-execution/core/date-formats';
import {
  SisenseContext,
  useSisenseContext,
} from '../infra/contexts/sisense-context/sisense-context';

export const MS_PER_MINUTE = 60 * 1000;
export const MS_PER_HOUR = 60 * MS_PER_MINUTE;
export const MS_PER_DAY = 24 * MS_PER_HOUR;

/**
 * Builds `[date, group, quantity, units]` rows of `count` UTC timestamps `step` apart from
 * `start`, skipping the given indexes.
 *
 * @param start - First timestamp, in milliseconds.
 * @param step - Distance between rows, in milliseconds.
 * @param count - Number of rows before gaps are removed.
 * @param gaps - Indexes of rows to leave out.
 * @returns The rows, with dates as ISO strings without a timezone.
 */
export const timelineRows = (start: number, step: number, count: number, gaps: number[] = []) =>
  Array.from({ length: count }, (_, index) => index)
    .filter((index) => !gaps.includes(index))
    .map((index) => [
      new Date(start + index * step).toISOString().slice(0, 19),
      index % 2 ? 'A' : 'B',
      1000 + ((index * 3779) % 5000),
      10 + ((index * 37) % 90),
    ]);

/**
 * Sets the app's date config timezone for its children, keeping the rest of the Sisense context.
 * Without a Sisense app there is no date config to set, and the context is passed on as it is.
 *
 * @param props - The IANA timezone and the children.
 * @returns The children inside the adjusted Sisense context.
 */
export const WithDateConfigTimeZone = ({
  timeZone,
  children,
}: {
  timeZone: string;
  children: ReactNode;
}) => {
  const context = useSisenseContext();
  const value = useMemo(
    () =>
      context.app
        ? {
            ...context,
            app: {
              ...context.app,
              settings: {
                ...context.app.settings,
                dateConfig: { ...defaultDateConfig, timeZone },
              },
            },
          }
        : context,
    [context, timeZone],
  );
  return <SisenseContext.Provider value={value}>{children}</SisenseContext.Provider>;
};
