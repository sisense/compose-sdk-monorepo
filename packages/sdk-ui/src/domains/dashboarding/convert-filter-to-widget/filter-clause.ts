import type { DashboardFilterJaql } from './types';

/**
 * A raw filter clause as a dashboard stores it on a filter's JAQL.
 */
export type FilterClause = Record<string, unknown>;

/**
 * Narrows an unknown value to a plain object.
 *
 * @param value - The value to narrow.
 * @returns The value as an object, or `undefined` for anything that is not a plain object.
 */
export const asRecord = (value: unknown): FilterClause | undefined =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as FilterClause)
    : undefined;

type SplitClause = {
  /** The filter's own selection, without anything nested under it. */
  foreground: FilterClause;
  /** The nested clause that narrows the selectable values, with its turned-off members kept. */
  background?: FilterClause;
};

const isTurnedOffClause = (clause: FilterClause | undefined): boolean => clause?.turnedOff === true;

// Turned-off members stay in their member list and are named in a nested `turnedOff` clause.
const withoutTurnedOffClause = (clause: FilterClause): FilterClause => {
  const { filter: nested, ...rest } = clause;
  return isTurnedOffClause(asRecord(nested)) ? rest : clause;
};

/**
 * Splits a filter's clause into its own selection and its background clause. A nested clause
 * marked `turnedOff` is dropped, and so is one nested in the background: the member lists stay
 * whole, so the turned-off members become applied.
 *
 * @param jaql - The JAQL of the dashboard filter.
 * @returns The foreground clause and, when present, the background clause.
 */
export const splitClause = (jaql: DashboardFilterJaql): SplitClause => {
  const { filter: nested, ...foreground } = jaql.filter ?? {};
  const nestedClause = asRecord(nested);
  if (!nestedClause || isTurnedOffClause(nestedClause)) return { foreground };
  return { foreground, background: withoutTurnedOffClause(nestedClause) };
};
