/**
 * @internal
 */
export type DateFilterRange = {
  type: 'date-range';
  filter: DateRange;
};

/** Date range with optional ISO date strings. */
export type DateRange = {
  from?: string; // example string format '2023-05-02'
  to?: string;
};
