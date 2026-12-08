/**
 * Rewrites of filter JSON (typically an LLM's output) into shapes the filter factories accept and
 * Fusion can query. Each rewrite turns a shape that fails, or that a dashboard cannot hold, into
 * its working equivalent; anything else passes through unchanged.
 */
import { DateLevels, type MembersFilterConfig, simplifyFilterConfig } from '@sisense/sdk-data';

import type { Arg, FunctionCall } from '../../types.js';
import { DIMENSIONAL_NAME_PREFIX, isFunctionCall } from '../../types.js';

const UNION = 'filterFactory.union';
const INTERSECTION = 'filterFactory.intersection';
const LOGIC_AND = 'filterFactory.logic.and';
const LOGIC_OR = 'filterFactory.logic.or';
const MEMBERS = 'filterFactory.members';
const EXCLUDE = 'filterFactory.exclude';

const FILTER_LIST_FACTORIES = new Set([UNION, INTERSECTION]);

const RELATIVE_DATE_FACTORIES = new Set([
  'filterFactory.dateRelative',
  'filterFactory.dateRelativeFrom',
  'filterFactory.dateRelativeTo',
]);

const NEGATED_CONDITIONS: ReadonlyMap<string, string> = new Map([
  ['filterFactory.equals', 'filterFactory.doesntEqual'],
  ['filterFactory.contains', 'filterFactory.doesntContain'],
  ['filterFactory.startsWith', 'filterFactory.doesntStartWith'],
  ['filterFactory.endsWith', 'filterFactory.doesntEndWith'],
]);

/** `logic.and` / `logic.or` of conditions on one column, as the one-filter factory Fusion holds. */
const COMBINED_ON_ONE_COLUMN: ReadonlyMap<string, string> = new Map([
  [LOGIC_AND, INTERSECTION],
  [LOGIC_OR, UNION],
]);

/** Conditions Fusion holds together in one filter ("Add Condition"). */
const CONDITION_FACTORIES = new Set(
  [
    'equals',
    'doesntEqual',
    'contains',
    'doesntContain',
    'startsWith',
    'doesntStartWith',
    'endsWith',
    'doesntEndWith',
    'greaterThan',
    'greaterThanOrEqual',
    'lessThan',
    'lessThanOrEqual',
    'between',
    'betweenNotEqual',
  ].map((name) => `filterFactory.${name}`),
);

const call = (fn: string, args: Arg[]): FunctionCall => ({ function: fn, args });

const DATE_LEVELS_IGNORING_CASE = new Set(DateLevels.all.map((level) => level.toLowerCase()));

/**
 * A filter's column reference, compared as the schema lookup compares it: table and column without
 * case, a date level suffix with case (`Date.years` is not a level), and the `DM.` prefix with case.
 * A reference that fails on its own therefore never shares a key with a valid one, so it is never
 * combined into a valid entry.
 *
 * @param node - A filter call whose first argument may be a column reference.
 * @returns The normalized reference, or `undefined` when the first argument is not one.
 */
function columnRef(node: FunctionCall): string | undefined {
  const [first] = node.args;
  if (typeof first !== 'string' || !first.startsWith(DIMENSIONAL_NAME_PREFIX)) return undefined;
  const lastDot = first.lastIndexOf('.');
  const suffix = first.slice(lastDot + 1);
  return DATE_LEVELS_IGNORING_CASE.has(suffix.toLowerCase())
    ? `${first.slice(0, lastDot).toLowerCase()}.${suffix}`
    : first.toLowerCase();
}

/**
 * Whether an argument is a filter, or a list holding only filters.
 *
 * @param arg - Any argument.
 * @returns True for a call or a non-empty list of calls.
 */
function isFilterOrFilterList(arg: Arg): boolean {
  return isFunctionCall(arg) || (Array.isArray(arg) && arg.length > 0 && arg.every(isFunctionCall));
}

/**
 * `union(a, b)` for `union([a, b])`: the factory would read `a` as the list. A list among the
 * spread arguments (`union(a, [b])`) joins the list too, instead of landing in the config slot.
 *
 * @param node - Any filter call.
 * @returns The call with its filters gathered into one list argument.
 */
function gatherFilterList(node: FunctionCall): FunctionCall {
  if (!FILTER_LIST_FACTORIES.has(node.function) || Array.isArray(node.args[0])) {
    return node;
  }
  const filters = node.args.filter(isFilterOrFilterList).flat() as FunctionCall[];
  const rest = node.args.filter((arg) => !isFilterOrFilterList(arg));
  return call(node.function, [filters, ...rest]);
}

/**
 * Fusion cannot query `exclude` around `equals`, `contains`, `startsWith` or `endsWith`: the
 * negated condition instead, kept to the input filter's items with an intersection.
 *
 * @param node - Any filter call.
 * @returns The negated condition, or the call unchanged.
 */
function negateExcludedCondition(node: FunctionCall): FunctionCall {
  if (node.function !== EXCLUDE || node.args.length > 3) return node;
  const [inner, input, config] = node.args;
  const negated = isFunctionCall(inner) ? NEGATED_CONDITIONS.get(inner.function) : undefined;
  if (!negated || !isFunctionCall(inner)) return node;
  const [column, value, innerConfig] = inner.args;
  const ownConfig = config ?? innerConfig;
  if (input == null) {
    return call(negated, ownConfig == null ? [column, value] : [column, value, ownConfig]);
  }
  const intersected: Arg[] = [[input, call(negated, [column, value])]];
  return call(INTERSECTION, ownConfig == null ? intersected : [...intersected, ownConfig]);
}

/**
 * `(level, offset, count, anchor?, config?)` given a config in the anchor slot: move it.
 *
 * @param node - Any filter call.
 * @returns The call with the config in its own slot, or unchanged.
 */
function moveConfigOutOfAnchor(node: FunctionCall): FunctionCall {
  const anchor = node.args[3];
  if (
    !RELATIVE_DATE_FACTORIES.has(node.function) ||
    typeof anchor !== 'object' ||
    anchor === null ||
    Array.isArray(anchor) ||
    isFunctionCall(anchor) ||
    (node.args.length > 4 && node.args[4] != null)
  ) {
    return node;
  }
  return call(node.function, [...node.args.slice(0, 3), null, anchor]);
}

/**
 * The operands one argument of a `logic.and` / `logic.or` tree contributes.
 *
 * @param arg - One argument of the tree.
 * @param operator - The tree's operator.
 * @returns The operands, or `undefined` when the argument is not a call or a list of calls.
 */
function operandsOfArg(arg: Arg, operator: string): FunctionCall[] | undefined {
  if (Array.isArray(arg)) {
    // A list inside `logic.and` / `logic.or` is an AND of its items. `logic.and` flattens it;
    // `logic.or` keeps it as one `intersection` operand, which has no condition column, so the
    // one-column combine leaves that `logic.or` a relation.
    if (!arg.every(isFunctionCall)) return undefined;
    return operator === LOGIC_AND ? arg : [call(INTERSECTION, [arg])];
  }
  if (!isFunctionCall(arg)) return undefined;
  return arg.function === operator ? operandsOf(arg, operator) : [arg];
}

/**
 * The operands of a tree of one logical operator.
 *
 * @param node - A `logic.and` / `logic.or` call.
 * @param operator - The tree's operator.
 * @returns The flattened operands, or `undefined` if any is not a call.
 */
function operandsOf(node: FunctionCall, operator: string): FunctionCall[] | undefined {
  const result: FunctionCall[] = [];
  for (const arg of node.args) {
    const operands = operandsOfArg(arg, operator);
    if (!operands) return undefined;
    result.push(...operands);
  }
  return result;
}

/**
 * The single column of a condition, or of an `intersection` / `union` of conditions on one column
 * (a list inside `logic.or`, an `exclude` with an input, a tree already combined).
 *
 * @param node - Any filter call.
 * @returns The column, or `undefined` for anything else.
 */
function conditionColumn(node: FunctionCall): string | undefined {
  if (CONDITION_FACTORIES.has(node.function)) return columnRef(node);
  const [items] = node.args;
  if (!FILTER_LIST_FACTORIES.has(node.function) || !Array.isArray(items) || items.length === 0) {
    return undefined;
  }
  if (!items.every(isFunctionCall)) return undefined;
  const columns = items.map(conditionColumn);
  return columns.every((column) => column !== undefined && column === columns[0])
    ? columns[0]
    : undefined;
}

/**
 * `logic.and` / `logic.or` of conditions on one column builds several filters on that column, and a
 * dashboard holds one per column: Fusion keeps them in one `intersection` / `union` filter.
 *
 * @param node - Any filter call.
 * @returns One `intersection` / `union` filter, or the call unchanged.
 */
function combineConditionsOnOneColumn(node: FunctionCall): FunctionCall {
  const combined = COMBINED_ON_ONE_COLUMN.get(node.function);
  if (!combined) return node;
  const operands = operandsOf(node, node.function);
  if (!operands || operands.length < 2) return node;
  const column = conditionColumn(operands[0]);
  if (column === undefined || operands.some((operand) => conditionColumn(operand) !== column)) {
    return node;
  }
  return call(combined, [operands]);
}

/**
 * Applies every rewrite to a node and, depth first, to the calls in its arguments.
 *
 * @param node - A filter call as JSON.
 * @returns The rewritten call.
 */
export function normalizeFilterNode(node: FunctionCall): FunctionCall {
  const args = node.args.map((arg): Arg => {
    if (isFunctionCall(arg)) return normalizeFilterNode(arg);
    if (Array.isArray(arg)) {
      return arg.map((item: Arg) => (isFunctionCall(item) ? normalizeFilterNode(item) : item));
    }
    return arg;
  });
  return combineConditionsOnOneColumn(
    moveConfigOutOfAnchor(negateExcludedCondition(gatherFilterList(call(node.function, args)))),
  );
}

/**
 * A members filter's config without its default values, its guid and its key order, so
 * `undefined`, `null`, `{}`, `{ excludeMembers: false }` and `{ enableMultiSelection: true }`
 * compare equal.
 *
 * @param config - The config argument as JSON.
 * @returns A key that is equal for equivalent configs.
 */
function membersConfigKey(config: Arg): string {
  const own = typeof config === 'object' && config !== null && !Array.isArray(config) ? config : {};
  const simplified = simplifyFilterConfig({
    excludeMembers: false,
    ...(own as MembersFilterConfig),
  });
  // The guid only names the filter; the combined filter keeps the first entry's config.
  return JSON.stringify(
    Object.entries(simplified)
      .filter(([key]) => key !== 'guid')
      .sort(([a], [b]) => a.localeCompare(b)),
  );
}

/**
 * Whether a call is a members filter with a literal list of values.
 *
 * @param node - Any filter call.
 * @returns True for `members(column, [values], config?)`.
 */
function isPlainMembers(node: FunctionCall): boolean {
  return node.function === MEMBERS && Array.isArray(node.args[1]);
}

/**
 * Whether a members filter allows one value only. Two of them can't become one filter that the
 * filter editor shows, so they are left as they were.
 *
 * @param node - Any filter call.
 * @returns True when the config sets `enableMultiSelection: false`.
 */
function isSingleSelectMembers(node: FunctionCall): boolean {
  const config = node.args[2];
  return (
    node.function === MEMBERS &&
    typeof config === 'object' &&
    config !== null &&
    (config as { enableMultiSelection?: unknown }).enableMultiSelection === false
  );
}

/**
 * The column a filter that may share a dashboard filter with others is on: a condition, a members
 * filter, or a `union` / `intersection` whose items are all on one such column. Rankings, date
 * filters, measure filters and relations have none, so they are never combined.
 *
 * @param node - Any filter call.
 * @returns The column, or `undefined` when the filter is not combinable.
 */
function combinableColumn(node: FunctionCall): string | undefined {
  if (isSingleSelectMembers(node)) return undefined;
  if (isPlainMembers(node)) return columnRef(node);
  if (CONDITION_FACTORIES.has(node.function)) return columnRef(node);
  const [items] = node.args;
  if (!FILTER_LIST_FACTORIES.has(node.function) || !Array.isArray(items) || items.length === 0) {
    return undefined;
  }
  if (!items.every(isFunctionCall)) return undefined;
  const columns = items.map(combinableColumn);
  return columns.every((column) => column !== undefined && column === columns[0])
    ? columns[0]
    : undefined;
}

/** A top-level filter entry, with where it came from in the caller's data. */
export interface FilterEntry {
  /** Index of the (first) caller entry it came from. */
  readonly index: number;
  /** The caller's JSON: one entry, or the list of entries combined into this one. */
  readonly original: unknown;
  /** The JSON to translate. */
  readonly node: unknown;
}

/**
 * A dashboard or widget holds one filter per column (date levels count as distinct columns), and
 * the query engine ANDs two filters on one column. Top-level entries on one column are therefore
 * combined: `members` entries with the same config become one `members` filter listing every value;
 * other combinable repeats (conditions, members, one-column unions) become one `intersection`.
 * Anything else is left as it was.
 *
 * @param entries - Top-level filter entries, already normalized.
 * @returns The entries with each column's repeats combined into its first entry, which keeps the
 *   first index and lists every original.
 */
export function combineEntriesOnOneColumn(entries: readonly FilterEntry[]): FilterEntry[] {
  const groups = new Map<string, { entry: FilterEntry; node: FunctionCall }[]>();
  entries.forEach((entry) => {
    const { node } = entry;
    if (!isFunctionCall(node)) return;
    const column = combinableColumn(node);
    if (column === undefined) return;
    groups.set(column, [...(groups.get(column) ?? []), { entry, node }]);
  });

  const replaced = new Map<FilterEntry, FilterEntry>();
  const dropped = new Set<FilterEntry>();
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const [first] = group;
    const config = first.node.args[2];
    const configKey = membersConfigKey(config);
    const sameMembersConfig = group.every(
      ({ node }) => isPlainMembers(node) && membersConfigKey(node.args[2]) === configKey,
    );
    const values = sameMembersConfig
      ? [...new Set(group.flatMap(({ node }) => (Array.isArray(node.args[1]) ? node.args[1] : [])))]
      : undefined;
    const column = first.node.args[0];
    replaced.set(first.entry, {
      index: first.entry.index,
      original: group.map(({ entry }) => entry.original),
      node: values
        ? call(MEMBERS, config === undefined ? [column, values] : [column, values, config])
        : call(INTERSECTION, [group.map(({ node }) => node)]),
    });
    group.slice(1).forEach(({ entry }) => dropped.add(entry));
  }
  return entries.flatMap((entry) => (dropped.has(entry) ? [] : [replaced.get(entry) ?? entry]));
}
