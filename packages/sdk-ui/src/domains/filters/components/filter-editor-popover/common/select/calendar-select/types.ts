/** Whether a calendar select picks one date or several. */
export enum CalendarSelectTypes {
  SINGLE_SELECT = 'single-select',
  MULTI_SELECT = 'multi-select',
}

/** Date range of a calendar range select; each end is UTC midnight of the day it names. */
export type CalendarRangeValue = {
  from?: Date;
  to?: Date;
};

/** Earliest and latest selectable dates of a calendar select, as UTC midnight. */
export type CalendarSelectLimits = {
  minDate?: Date;
  maxDate?: Date;
};
