import type { DatetimeMask, PanelItem } from '../types.js';

/*
 * Days & Time panel items in the shape the Fusion widget editor saves them. The jaql fields,
 * levels and masks are copied from widgets built in the Fusion UI (the default Format Date
 * dialog, and a custom format typed in its Days & Time tab); only the table and column names
 * are swapped for the sample model.
 */

const dateJaql = {
  table: 'Commerce',
  column: 'Date',
  dim: '[Commerce.Date (Calendar)]',
  datatype: 'datetime',
  columnTitle: 'Date',
  tableTitle: 'Commerce',
  merged: true,
};

const calendarMask = {
  years: 'yyyy',
  quarters: 'yyyy Q',
  months: 'MM/yyyy',
  weeks: 'ww yyyy',
  days: 'shortDate',
};

/** The mask the dialog saves untouched on Hours, 30 / 15 minutes, Minutes and hour of day. */
export const defaultDaysAndTimeMask = {
  ...calendarMask,
  minutes: 'HH:mm',
  seconds: 'MM/dd/yyyy HH:mm:ss',
  dateAndTime: 'MM/dd/yyyy HH:mm',
  isdefault: true,
};

/** The mask the dialog saves untouched on Seconds. */
const defaultSecondsMask = { ...defaultDaysAndTimeMask, dateAndTime: 'MM/dd/yyyy HH:mm:ss' };

/** A custom format typed in the Days & Time tab: Fusion drops `seconds` and `isdefault`. */
export const userDaysAndTimeMask = (dateAndTime: string) => ({
  ...calendarMask,
  minutes: 'HH:mm',
  dateAndTime,
});

const panelItem = (jaql: object, mask: object): PanelItem => ({
  // the panel item types list neither the date level fields nor a partial mask
  jaql: jaql as PanelItem['jaql'],
  format: { mask: mask as DatetimeMask },
});

const calculatedDimensionJaql = {
  type: 'calculated_dimension',
  formula: 'AddHours([A1], 5)',
  context: { '[A1]': { ...dateJaql, title: 'Date' } },
  datatype: 'datetime',
  columnTitle: 'AddHours([Date], 5)',
};

export const daysAndTimeItems = {
  hoursDefault: panelItem(
    { ...dateJaql, title: 'Hours in Date', dateTimeLevel: 'minutes', bucket: '60' },
    defaultDaysAndTimeMask,
  ),
  fifteenMinutesUserMask: panelItem(
    { ...dateJaql, title: '15 Minutes in Date', dateTimeLevel: 'minutes', bucket: '15' },
    userDaysAndTimeMask('dd.MM.yyyy HH:mm'),
  ),
  secondsDefault: panelItem(
    { ...dateJaql, title: 'Seconds in Date', dateTimeLevel: 'seconds', bucket: '0' },
    defaultSecondsMask,
  ),
  secondsUserMask: panelItem(
    { ...dateJaql, title: 'Seconds in Date', dateTimeLevel: 'seconds', bucket: '0' },
    userDaysAndTimeMask('dd.MM.yyyy HH:mm:ss'),
  ),
  hourOfDayDefault: panelItem(
    { ...dateJaql, level: 'minutes', title: 'Hours Of Day in Date', bucket: '60' },
    defaultDaysAndTimeMask,
  ),
  calculatedHoursDefault: panelItem(
    {
      ...calculatedDimensionJaql,
      title: 'Hours in AddHours([Date], 5)',
      dateTimeLevel: 'minutes',
      bucket: '60',
    },
    defaultDaysAndTimeMask,
  ),
  calculatedFifteenMinutesUserMask: panelItem(
    {
      ...calculatedDimensionJaql,
      title: '15 Minutes in AddHours([Date], 5)',
      dateTimeLevel: 'minutes',
      bucket: '15',
    },
    userDaysAndTimeMask('dd.MM.yyyy HH:mm'),
  ),
};

/**
 * A plain Hours item with the given mask, for masks the Fusion UI does not save but older SDK
 * saves left behind (a `minutes` entry and no `dateAndTime`).
 *
 * @param mask - The saved mask.
 * @returns The panel item.
 */
export const hoursItemWithMask = (mask: object): PanelItem =>
  panelItem({ ...dateJaql, title: 'Hours in Date', dateTimeLevel: 'minutes', bucket: '60' }, mask);
