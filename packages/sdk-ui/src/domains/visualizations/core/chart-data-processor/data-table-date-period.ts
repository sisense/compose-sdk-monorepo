/* eslint-disable @typescript-eslint/no-use-before-define */
import format from 'date-fns/format';
import { de, enGB, enUS, es, fr, it, ja, ko, nl, pt, ru, tr, uk, zhCN } from 'date-fns/locale';
import startOfDay from 'date-fns/startOfDay';
import startOfMonth from 'date-fns/startOfMonth';
import startOfQuarter from 'date-fns/startOfQuarter';
import startOfWeek from 'date-fns/startOfWeek';
import startOfYear from 'date-fns/startOfYear';
import range from 'lodash-es/range';

import { parseISOWithTimezoneCheck } from '@/shared/utils/parseISOWithTimezoneCheck';

/**
 * Maps language code (BCP 47 or short form) to date-fns Locale.
 * Supports the SDK translation locale code system: de-DE, en-US, es-AR, es-ES, etc.
 *
 * @param language - The language code, for example `de` or `de-DE`.
 * @returns The matching `date-fns` locale, or `enUS` for a missing or unsupported code.
 */
export const getBaseDateFnsLocale = (language?: string): Locale => {
  switch (language) {
    case 'de':
    case 'de-DE':
      return de;
    case 'en':
    case 'en-US':
      return enUS;
    case 'gb':
    case 'en-GB':
      return enGB;
    case 'es':
    case 'es-ES':
    case 'es-AR':
      return es;
    case 'fr':
    case 'fr-FR':
      return fr;
    case 'it':
    case 'it-IT':
      return it;
    case 'ja':
    case 'ja-JP':
      return ja;
    case 'ko':
    case 'ko-KR':
      return ko;
    case 'nl':
    case 'nl-NL':
      return nl;
    case 'pt':
    case 'pt-BR':
      return pt;
    case 'ru':
    case 'ru-RU':
      return ru;
    case 'tr':
    case 'tr-TR':
      return tr;
    case 'zh':
    case 'zh-CN':
      return zhCN;
    case 'uk':
      return uk;
    default:
      return enUS;
  }
};

/** A calendar period that a date can be truncated to. */
export enum DatePeriod {
  YEAR = 'years',
  QUARTER = 'quarters',
  MONTH = 'months',
  WEEK = 'weeks',
  DATE = 'dates',
}

/** A date as `date-fns` accepts it: a `Date` object or epoch milliseconds. */
export type DateFnsDate = Date | number;

type DatePeriodConfig<T> = { [key in DatePeriod]: T };

const START_OF_PERIOD_FN: DatePeriodConfig<(d: DateFnsDate, locale: Locale) => Date> = {
  [DatePeriod.DATE]: (d) => startOfDay(d),
  [DatePeriod.MONTH]: (d) => startOfMonth(d),
  [DatePeriod.QUARTER]: (d) => startOfQuarter(d),
  [DatePeriod.WEEK]: (d, locale) => startOfWeek(d, { locale }),
  [DatePeriod.YEAR]: (d) => startOfYear(d),
};
/**
 * Truncates a date to the start of its calendar period.
 *
 * @param period - The period to truncate to.
 * @param date - The date to truncate.
 * @param locale - The `date-fns` locale, which decides the first day of a week.
 * @returns The first moment of the period that contains the date, in local time.
 */
export const startOfPeriod = (period: DatePeriod, date: DateFnsDate, locale: Locale) =>
  START_OF_PERIOD_FN[period](date, locale);

const FORMAT_PERIOD_FN: DatePeriodConfig<(d: DateFnsDate, locale: Locale) => string> = {
  [DatePeriod.DATE]: (d, locale) => format(d, 'P', { locale }),
  [DatePeriod.MONTH]: (d, locale) => format(d, 'MMMM, y', { locale }),
  [DatePeriod.QUARTER]: (d, locale) => format(d, 'QQQ, y', { locale }),
  [DatePeriod.WEEK]: (d, locale) => format(d, 'w, Y', { locale }),
  [DatePeriod.YEAR]: (d, locale) => format(d, 'y', { locale }),
};
/**
 * Formats a period value as display text, for example `March, 2024` for a month or `Q1, 2024`
 * for a quarter.
 *
 * @param period - The calendar or pseudo period the value belongs to.
 * @param date - Epoch milliseconds for a calendar period, or the zero-based index for a pseudo
 *   period (see {@link formatPseudoPeriod}).
 * @param locale - The `date-fns` locale used for names and number formats.
 * @returns The localized text of the period.
 */
export const formatPeriod = (period: ExtendedDatePeriod, date: number, locale: Locale) =>
  isPseudoDatePeriod(period)
    ? formatPseudoPeriod(period, date, locale)
    : FORMAT_PERIOD_FN[period](date, locale);

/**
 * Parses a date cell value of a data table.
 *
 * @param value - The ISO date text of the cell.
 * @returns The parsed date; an `Invalid Date` when the text is not a parsable ISO date.
 */
export const parseDataTableDateValue = (value: string) => parseISOWithTimezoneCheck(value);

/**
 * A recurring part of a date, as opposed to a calendar period: the quarter number, month name,
 * weekday or hour of day. Used in some lists as extended options within the same dropdown as
 * {@link DatePeriod}.
 */
export enum PseudoDatePeriod {
  QUARTER_NUM = 'quarterNumber',
  MONTH_NAME = 'monthName',
  DAY_OF_WEEK = 'dayOfWeek',
  TIME_OF_DAY = 'timeOfDay',
}
/** Either a calendar period or a pseudo period. */
export type ExtendedDatePeriod = DatePeriod | PseudoDatePeriod;
/**
 * Checks whether a period is a calendar period.
 *
 * @param period - The period to check.
 * @returns `true` for a {@link DatePeriod}, `false` for a {@link PseudoDatePeriod}.
 */
export const isDatePeriod = (period: ExtendedDatePeriod): period is DatePeriod => {
  return (
    period === DatePeriod.DATE ||
    period === DatePeriod.MONTH ||
    period === DatePeriod.QUARTER ||
    period === DatePeriod.WEEK ||
    period === DatePeriod.YEAR
  );
};
/**
 * Checks whether a period is a pseudo period.
 *
 * @param period - The period to check.
 * @returns `true` for a {@link PseudoDatePeriod}, `false` for a {@link DatePeriod}.
 */
export const isPseudoDatePeriod = (period: ExtendedDatePeriod): period is PseudoDatePeriod => {
  return !isDatePeriod(period);
};
/**
 * A record with one entry per pseudo period.
 *
 * @typeParam T - The type of each entry.
 */
export type PseudoDatePeriodConfig<T> = { [key in PseudoDatePeriod]: T };

const quarterByIdx = (idx: number, locale: Locale) => {
  const date = new Date();
  date.setMonth(idx * 3, 1);
  return format(date, 'qqq', { locale });
};

const monthByIdx = (idx: number, locale: Locale) => {
  const date = new Date();
  date.setMonth(idx, 1);
  return format(date, 'LLLL', { locale });
};

const dayOfWeekByIdx = (idx: number, locale: Locale) => {
  const date = new Date(2022, 0, 2 + idx);
  return format(date, 'cccc', { locale });
};

const hourOfDayByIdx = (idx: number, locale: Locale) => {
  const date = new Date();
  date.setHours(idx, 0, 0);
  return format(date, 'HH:mm:ss', { locale });
};

const FORMAT_PSEUDO_PERIOD_FN: PseudoDatePeriodConfig<(d: number, locale: Locale) => string> = {
  [PseudoDatePeriod.QUARTER_NUM]: (i, locale) => quarterByIdx(i, locale),
  [PseudoDatePeriod.MONTH_NAME]: (i, locale) => monthByIdx(i, locale),
  [PseudoDatePeriod.DAY_OF_WEEK]: (i, locale) => dayOfWeekByIdx(i, locale),
  [PseudoDatePeriod.TIME_OF_DAY]: (i, locale) => hourOfDayByIdx(i, locale),
};

/**
 * Formats a pseudo period index as localized text: a quarter (`Q1`), a month name, a weekday
 * name or an hour (`13:00:00`).
 *
 * @param period - The pseudo period the index belongs to.
 * @param date - The zero-based index: quarter 0-3, month 0-11, weekday 0-6 starting on Sunday,
 *   or hour 0-23.
 * @param locale - The `date-fns` locale used for names.
 * @returns The localized text of the index.
 */
export const formatPseudoPeriod = (period: PseudoDatePeriod, date: number, locale: Locale) =>
  FORMAT_PSEUDO_PERIOD_FN[period](date, locale);

/** Every possible zero-based index of each pseudo period, in order. */
export const PSEUDO_PERIOD_VALUES: PseudoDatePeriodConfig<number[]> = {
  [PseudoDatePeriod.QUARTER_NUM]: range(4),
  [PseudoDatePeriod.MONTH_NAME]: range(12),
  [PseudoDatePeriod.DAY_OF_WEEK]: range(7),
  [PseudoDatePeriod.TIME_OF_DAY]: range(24),
};

/**
 * Returns the start of the current day.
 *
 * @returns Midnight of today, in local time.
 */
export const today = () => startOfDay(Date.now());
