import type { DateConfig } from '@/domains/query-execution/core/date-formats';
import { defaultDateConfig, formatDateValue } from '@/domains/query-execution/core/date-formats';
import { getBaseDateFnsLocale } from '@/domains/visualizations/core/chart-data-processor/data-table-date-period';

/**
 * Formats a date with a date format string. When `timeZone` (an IANA name) is given, the date is
 * formatted in that timezone instead of the configured one.
 */
export type DateFormatter = (date: Date, format: string, timeZone?: string) => string;

/**
 * Creates a date formatter function.
 *
 * @param locale - The locale to use for formatting.
 * @param cfg - The date configuration to use for formatting.
 * @returns A function that formats dates, in `cfg.timeZone` unless a timezone is passed to it.
 */
export function createDateFormatter(
  locale: Locale = getBaseDateFnsLocale(),
  cfg: DateConfig = defaultDateConfig,
): DateFormatter {
  return (date: Date, format: string, timeZone?: string) =>
    formatDateValue(date, format, locale, timeZone ? { ...cfg, timeZone } : cfg);
}
