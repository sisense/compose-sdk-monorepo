// The text the query engine sends for a datetime calculated dimension when no ISO mask reaches it
// (as in a pivot): day first, with an optional time and an optional meridiem, for example
// `15/7/2011 03:00:00 AM`. The hour is already on a 24-hour clock (`21/7/2011 15:00:00 PM`), so the
// meridiem adds nothing and is ignored.
const DATE_PART = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const TIME_WITH_SECONDS = /^(\d{1,2}):(\d{2}):(\d{2})$/;
const TIME_WITHOUT_SECONDS = /^(\d{1,2}):(\d{2})$/;
const MERIDIEM = /^[AaPp][Mm]$/;

/**
 * Parses the day-first text the query engine sends for a datetime calculated dimension.
 *
 * A date column comes back as an ISO timestamp, but a date calculated dimension may come back as
 * the engine's fallback text. The same slashed shape is month first for other items (such as a
 * date measure), so call this for calculated dimensions only.
 *
 * @param value - The value received for the item.
 * @returns The date, read as UTC like an ISO timestamp with no zone (see
 *   `parseISOWithTimezoneCheck`), or `undefined` when the value is not that text or not a real date.
 */
export function parseCalculatedDimensionDateText(value: unknown): Date | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  // date, optional time, optional meridiem: each part is checked on its own
  const [datePart = '', timePart, meridiem, ...rest] = value.trim().split(' ');
  const dateMatch = DATE_PART.exec(datePart);
  const timeMatch =
    timePart === undefined
      ? []
      : TIME_WITH_SECONDS.exec(timePart) ?? TIME_WITHOUT_SECONDS.exec(timePart);
  const isMeridiemValid = meridiem === undefined || MERIDIEM.test(meridiem);
  if (!dateMatch || !timeMatch || !isMeridiemValid || rest.length > 0) {
    return undefined;
  }
  const [day, month, year] = dateMatch.slice(1).map(Number);
  const [hours, minutes, seconds] = [1, 2, 3].map((i) => Number(timeMatch[i] ?? 0));
  if (hours > 23 || minutes > 59 || seconds > 59) {
    return undefined;
  }
  // UTC, as a zone-less ISO value is read, so both forms of one value give the same date
  const date = new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds));
  // A day or month out of range rolls over (31/4 becomes 1/5): reject it instead
  const isSameDay =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return isSameDay ? date : undefined;
}
