/**
 * The token model: what a `[Name]` in a formula actually is.
 *
 * A column dropped into a formula is not text — it is a token that carries a source column, an
 * aggregation, an optional date level, an optional filter and a display name.
 *
 * Two families (design board "Columns in the formula — tokens, aggregation, renaming"): every
 * **column** reads the same, aggregated or not, so the line stays quiet and a column is
 * recognisable as a column; a **shared formula** is set apart with `fx`, the one distinction that
 * earns its ink, because editing that definition reaches every dashboard using it. Whether a column
 * is aggregated is carried by its NAME — *Total Cost* is a value, *Cost* is the raw column.
 *
 * The aggregation is a property of the token, NOT a function written around it: changing it swaps
 * the token's bound element and its generated label, and never touches the surrounding formula.
 */
import { type Attribute, type Measure, measureFactory } from '@sisense/sdk-data';

import type { FormulaColumn } from '../types';
import {
  type AggregationOption,
  type DateLevel,
  optionByKey,
  optionKey,
} from './column-aggregations';
import { fieldTokens } from './formula-highlight';

/**
 * Which family a token reference belongs to.
 */
export type FormulaTokenKind = 'column' | 'shared';

/**
 * The word Fusion puts in front of a column name for each aggregation, transcribed from the legacy
 * `base.agg` translation bundle so a token generated here reads exactly like one generated there.
 */
const AGGREGATION_PREFIX: Readonly<Record<string, string>> = {
  SUM: 'Total',
  AVG: 'Average',
  MIN: 'Min',
  MAX: 'Max',
  COUNTALL: '# of',
  COUNTDISTINCT: '# of unique',
  MEDIAN: 'Median of',
  STDEV: 'Standard Deviation of',
  VAR: 'Variance of',
};

/**
 * Maps the `sdk-data` aggregation string (as carried on a `BaseMeasure`) to the JAQL function we
 * menu it under.
 */
const AGGREGATION_FROM_MEASURE: Readonly<Record<string, string>> = {
  sum: 'SUM',
  avg: 'AVG',
  min: 'MIN',
  max: 'MAX',
  count: 'COUNTALL',
  countDistinct: 'COUNTDISTINCT',
  median: 'MEDIAN',
  var: 'VAR',
  stdev: 'STDEV',
};

/** Builds the measure for an aggregation, keyed by the option's JAQL function name. */
const MEASURE_FACTORY: Readonly<Record<string, (attribute: Attribute, name: string) => Measure>> = {
  SUM: measureFactory.sum,
  AVG: measureFactory.average,
  MIN: measureFactory.min,
  MAX: measureFactory.max,
  COUNTALL: measureFactory.count,
  COUNTDISTINCT: measureFactory.countDistinct,
  MEDIAN: measureFactory.median,
  VAR: measureFactory.variance,
  STDEV: measureFactory.stdev,
};

/**
 * The label a token carries when the user has not renamed it — the contract between an aggregation
 * and the text read in the formula. `Sum` on `Cost` reads *Total Cost*; no aggregation reads the
 * column name; a date level reads *Years in Date*.
 *
 * @param columnName - Name of the source column, as it reads before any aggregation or level.
 * @param option - The aggregation and/or date level the token is bound under.
 * @returns The generated label, without the surrounding brackets.
 */
export function generatedTokenName(columnName: string, option: AggregationOption): string {
  const level = option.tokenLabel ?? option.level;
  if (level) {
    return option.fn === null
      ? `${level} in ${columnName}`
      : `# of ${String(level).toLowerCase()} in ${columnName}`;
  }
  if (option.fn === null) return columnName;
  const prefix = AGGREGATION_PREFIX[option.fn];
  return prefix ? `${prefix} ${columnName}` : `${option.fn} ${columnName}`;
}

/**
 * A name with its square brackets read as parentheses — `Sales [EU]` as `Sales (EU)`: a token key
 * that nothing outside the editor misreads, since the server and the hosts end a token at its first
 * `]`.
 *
 * @param name - The name.
 * @returns The name without square brackets.
 */
export const withoutBrackets = (name: string): string =>
  name.replace(/\[/g, '(').replace(/\]/g, ')');

/**
 * Whether a name's square brackets nest — each `]` closes a `[` opened before it in the name, and
 * all are closed — so that `[name]` reads back as one token holding exactly the name.
 *
 * @param name - The name.
 * @returns Whether the name can stand between a token's brackets as it is.
 */
function nestsProperly(name: string): boolean {
  let depth = 0;
  for (const ch of name) {
    if (ch === '[') depth += 1;
    else if (ch === ']') depth -= 1;
    if (depth < 0) return false;
  }
  return depth === 0;
}

/**
 * The name a token reads by for a formula or column called `name`: the name itself, square brackets
 * included, when they nest, as in `Sales [EU]`, as Fusion's own editor shows it; otherwise with them
 * read as parentheses (`Sales [EU` as `Sales (EU`), since such a name cannot stand between a token's
 * brackets.
 *
 * @param name - The formula's or column's name.
 * @returns The name the token holds.
 */
export const asTokenName = (name: string): string =>
  nestsProperly(name) ? name : withoutBrackets(name);

/**
 * A token name no other token holds yet: the name itself, or else the first of `Name 1`, `Name 2`
 * and so on that is free.
 *
 * @param base - The name the token would read by.
 * @param used - The names other tokens already hold.
 * @returns `base`, or `base` with the lowest number that makes it unique.
 */
export function uniqueName(base: string, used: ReadonlySet<string>): string {
  if (!used.has(base)) return base;
  let index = 1;
  while (used.has(`${base} ${index}`)) index += 1;
  return `${base} ${index}`;
}

/**
 * Whether an element is a formula defined outside this editor — a calculated measure, which carries
 * its own expression and context. That is what makes a token read as shared, whether it was picked
 * from the Shared Formulas list or arrived with a formula loaded for editing.
 *
 * @param element - The element behind a token; any value is accepted and checked structurally.
 * @returns Whether the element carries a string `expression` and a non-null `context` object.
 */
export function isSharedFormulaElement(element: unknown): boolean {
  const candidate = element as { context?: unknown; expression?: unknown } | undefined;
  return (
    typeof candidate?.expression === 'string' &&
    typeof candidate.context === 'object' &&
    candidate.context !== null
  );
}

/**
 * Which family a token belongs to — what decides its fill.
 *
 * @param column - The column registered for the token, or `undefined` when there is none.
 * @returns The `shared` kind for a shared-formula token, and `column` for any other token.
 */
export function tokenKindOf(column: FormulaColumn | undefined): FormulaTokenKind {
  return column?.sharedFormula ? 'shared' : 'column';
}

/**
 * Whether a token can carry a filter. Only a column on *All items* can: once it is aggregated there
 * is nothing left to filter, and a shared formula filters inside its own definition.
 *
 * @param column - The column registered for the token, or `undefined` when there is none.
 * @returns Whether the token is a registered column, neither a measure nor a shared formula, that
 * carries no aggregation function (a date level alone still counts as *All items*).
 */
export function canFilterToken(column: FormulaColumn | undefined): boolean {
  return (
    column !== undefined &&
    !column.sharedFormula &&
    column.type !== 'measure' &&
    (column.aggregation?.fn ?? null) === null
  );
}

/**
 * The definition behind a shared-formula token — the expression it stands for.
 *
 * @param column - The column registered for the token, or `undefined` when there is none.
 * @returns The shared formula's expression, or `undefined` when the token is not a shared formula
 * or its element carries no string expression.
 */
export function definitionOf(column: FormulaColumn | undefined): string | undefined {
  const expression = (column?.element as { expression?: unknown } | undefined)?.expression;
  return column?.sharedFormula && typeof expression === 'string' ? expression : undefined;
}

/**
 * Whether a definition needs brackets around it before it can stand where a single token stood.
 * `SUM([a]) / COUNT([b])` does — dropped bare next to a `*` it would re-associate — while a lone
 * token or a single call does not.
 *
 * @param definition - The trimmed expression about to replace the token.
 * @returns Whether an operator or a comma appears outside every parenthesis and square bracket.
 */
function needsParentheses(definition: string): boolean {
  let depth = 0;
  for (let i = 0; i < definition.length; i += 1) {
    const ch = definition[i];
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth -= 1;
    else if (depth === 0 && '+-*/,'.includes(ch)) return true;
  }
  return false;
}

/**
 * Replaces the token at `from` with the definition it stands for — *use flattened form*. Only that
 * token is replaced, in place, and the definition is bracketed when it would otherwise re-associate
 * against the arithmetic around it, so the formula keeps meaning exactly what it meant.
 *
 * @param expression - The whole formula the token sits in.
 * @param from - Offset of the token's opening bracket within `expression`.
 * @param name - The token's name, without the surrounding brackets.
 * @param definition - The expression the token stands for; it is trimmed before it is inserted.
 * @returns The formula with that one token replaced, or `expression` unchanged when the token is
 * not found at `from`.
 */
export function flattenToken(
  expression: string,
  from: number,
  name: string,
  definition: string,
): string {
  const tokenText = `[${name}]`;
  if (expression.slice(from, from + tokenText.length) !== tokenText) return expression;
  const trimmed = definition.trim();
  const replacement = needsParentheses(trimmed) ? `(${trimmed})` : trimmed;
  return expression.slice(0, from) + replacement + expression.slice(from + tokenText.length);
}

/**
 * Renames field tokens — `[Total]` to `[Total 1]` — and nothing else. The formula is read as the
 * editor reads it, so a bracket inside a text value stays the text's own.
 *
 * @param text - A formula.
 * @param renames - New names by old name.
 * @returns The formula with those tokens renamed.
 */
export function renameTokens(text: string, renames: ReadonlyMap<string, string>): string {
  if (renames.size === 0) return text;
  let renamedText = '';
  let at = 0;
  for (const { name, closed, from, to } of fieldTokens(text)) {
    const renamed = closed ? renames.get(name) : undefined;
    if (renamed === undefined) continue;
    renamedText += `${text.slice(at, from)}[${renamed}]`;
    at = to;
  }
  return renamedText + text.slice(at);
}

/** What {@link detachToken} needs beyond the formula and the definition. */
export interface DetachOptions<T> {
  /**
   * Whether two entries read the same thing, so the definition can share the formula's own entry of
   * that name. Defaults to `Object.is`.
   */
  same?: (a: T, b: T) => boolean;
  /** Every name a token of the formula holds, beyond `context`, so a new name never repeats one. */
  taken?: Iterable<string>;
  /**
   * What a name the formula reads stands for when `context` has no entry of it — a column of the
   * data source, or one the user inserted. Undefined when the formula does not read the name.
   */
  resolve?: (name: string) => T | undefined;
}

/**
 * Detach: the token at `from` replaced by its definition, and the definition's context merged into
 * the formula's, so its inner tokens still resolve. An entry the formula already holds is never
 * replaced, so Undo, which brings back the formula's text alone, finds the token as it was. An inner
 * name the formula already reads as something else — through its context or a column, and the
 * detached token's own name too, when the definition reuses it (`Total Cost = SUM([Total Cost])`) —
 * reads under a free name in the inlined definition instead; one that reads the same thing shares
 * the formula's entry.
 *
 * @param expression - The whole formula the token sits in.
 * @param from - Offset of the token's opening bracket within `expression`.
 * @param name - The token's name, without the surrounding brackets.
 * @param definition - The expression the token stands for.
 * @param context - The formula's tokens, by name.
 * @param inner - The definition's tokens, by name.
 * @param options - How to compare two entries, and the names already in use.
 * @returns The formula and its context once the token is detached.
 */
export function detachToken<T>(
  expression: string,
  from: number,
  name: string,
  definition: string,
  context: Readonly<Record<string, T>>,
  inner: Readonly<Record<string, T>>,
  options: DetachOptions<T> = {},
): { expression: string; context: Record<string, T> } {
  const { same = Object.is, taken = [], resolve = () => undefined } = options;
  const used = new Set([...taken, ...Object.keys(context), ...Object.keys(inner)]);
  const renames = new Map<string, string>();
  Object.entries(inner).forEach(([innerName, entry]) => {
    const current = innerName in context ? context[innerName] : resolve(innerName);
    if (current === undefined || same(current, entry)) return;
    const alias = uniqueName(innerName, used);
    used.add(alias);
    renames.set(innerName, alias);
  });
  const next: Record<string, T> = { ...context };
  Object.entries(inner).forEach(([innerName, entry]) => {
    const key = renames.get(innerName) ?? innerName;
    if (!(key in next)) next[key] = entry;
  });
  const innerText = renameTokens(definition, renames);
  return { expression: flattenToken(expression, from, name, innerText), context: next };
}

/**
 * Reads the aggregation back off an element, for tokens the editor did not itself insert — an
 * existing formula loaded for editing arrives as `[Total Cost]` plus a context entry, and the card
 * has to show what that entry aggregates.
 *
 * @param element - A loaded token's element, typically a `BaseMeasure` or a date level attribute;
 * any value is accepted and read structurally.
 * @returns The menu option the element is bound under, or `undefined` for a plain attribute or for
 * an aggregation and level combination the menus do not offer.
 */
export function optionFromElement(element: unknown): AggregationOption | undefined {
  // `BaseMeasure` carries its aggregation as a plain string and `LevelAttribute` its granularity;
  // both are narrowed structurally rather than by class, so a host-built equivalent resolves too.
  const source = element as
    | { aggregation?: unknown; granularity?: unknown; attribute?: { granularity?: unknown } }
    | undefined;
  const level = asLevel(source?.granularity ?? source?.attribute?.granularity);
  if (typeof source?.aggregation !== 'string') {
    // Raw data — *All items*, at a level when the element is a levelled date attribute.
    return level ? optionByKey(optionKey(null, level)) : undefined;
  }
  const fn = AGGREGATION_FROM_MEASURE[source.aggregation];
  return fn ? optionByKey(optionKey(fn, level)) : undefined;
}

/**
 * Narrows a `granularity` to a level the menus know, ignoring the ones they do not offer.
 *
 * @param granularity - The `granularity` read off an element, of unknown type.
 * @returns The granularity as a `DateLevel` when it is a string, otherwise `undefined`. A string
 * the menus do not offer then matches no option when it is looked up.
 */
function asLevel(granularity: unknown): DateLevel | undefined {
  return typeof granularity === 'string' ? (granularity as DateLevel) : undefined;
}

/**
 * The element a token binds to for the chosen aggregation: the level attribute for a date level,
 * a measure for an aggregation, the attribute itself for *All items*.
 *
 * Returns `undefined` when the source cannot carry the option — a date level asked of a dimension
 * that does not expose it — so the caller can leave the formula alone rather than bind to nothing.
 *
 * @param source - The column the token reads; its `sourceElement`, when set, is what gets rebound.
 * @param option - The aggregation and/or date level to bind.
 * @param name - Name given to the measure when the option aggregates; unused otherwise.
 * @returns The attribute or measure to bind, or `undefined` when the source cannot carry the
 * option.
 */
export function elementForOption(
  source: FormulaColumn,
  option: AggregationOption,
  name: string,
): Attribute | Measure | undefined {
  const base = attributeForLevel(source, option.level);
  if (!base) return undefined;
  if (option.fn === null) return base;
  const build = MEASURE_FACTORY[option.fn];
  return build ? build(base, name) : undefined;
}

/**
 * The attribute a token reads from: a `DateDimension`'s level attribute when the option carries a
 * level, the column's own element otherwise.
 *
 * @param source - The column the token reads; its `sourceElement` is preferred over `element`.
 * @param level - The date level to read the column at, if any.
 * @returns The attribute to bind, or `undefined` when the element is a measure (with no level) or
 * cannot be moved to the requested level.
 */
function attributeForLevel(
  source: FormulaColumn,
  level: DateLevel | undefined,
): Attribute | undefined {
  // Rebind from what the column was BEFORE an aggregation or a level was applied, so switching a
  // date token from Years to Months reads the dimension again rather than the years attribute.
  const element = source.sourceElement ?? source.element;
  if (!level) return isAttribute(element) ? element : undefined;
  const fromDimension = (element as unknown as Partial<Record<DateLevel, Attribute>>)[level];
  if (fromDimension) return fromDimension;
  // A token loaded from an existing formula holds the level attribute itself, not the dimension it
  // came from; that attribute can still be moved to another level.
  const levelled = element as { setGranularity?: (level: DateLevel) => Attribute };
  return typeof levelled.setGranularity === 'function' ? levelled.setGranularity(level) : undefined;
}

/**
 * Splits a column expression such as `[Commerce.Cost]` into table and column. Date dimensions carry
 * a calendar qualifier to drop.
 */
const COLUMN_EXPRESSION = /^\[([^.\]]+)\.([^\]]+)\]$/;

/**
 * What a loaded element says about the column it reads: the attribute beneath any aggregation, that
 * column's own name, and its table. This is what lets a token from an existing formula behave like
 * one the editor inserted — the card can name its source, and its aggregation can be changed.
 *
 * Returns nothing for an element that is not a column reference (a shared formula's own measure),
 * which is exactly the case where there is no single source column to name.
 *
 * @param element - A loaded token's element: a measure, whose `attribute` is read, or an attribute.
 * @param columns - The columns the editor lists. The one on the element's expression gives the
 * column's display name and table title, as a token inserted from the list carries them.
 * @returns The source attribute, its column name (the listed column's, else the expression's with
 * any calendar qualifier dropped), its table and its `merged` flag, or an empty object when the
 * element is not a table-column reference.
 */
export function describeElement(
  element: unknown,
  columns: readonly FormulaColumn[] = [],
): Pick<FormulaColumn, 'sourceElement' | 'originalName' | 'table' | 'merged'> {
  const holder = element as { attribute?: unknown } | undefined;
  const attribute = (holder?.attribute ?? element) as Attribute | undefined;
  const expression = (attribute as { expression?: unknown } | undefined)?.expression;
  const parsed = typeof expression === 'string' ? COLUMN_EXPRESSION.exec(expression) : null;
  if (!attribute || !parsed) return {};
  // The expression names the source column; the column listed on it carries its display name.
  const listed = columns.find(
    (column) =>
      !column.aggregation &&
      'expression' in column.element &&
      column.element.expression === expression,
  );
  return {
    sourceElement: attribute,
    originalName: listed?.name ?? parsed[2].replace(/\s*\([^)]*\)$/, ''),
    table: listed?.table ?? parsed[1],
    // A token loaded with a formula must offer the same menu as one added here.
    merged: attribute.merged,
  };
}

/**
 * An `Attribute` exposes an expression and no aggregation; a `Measure` carries one.
 *
 * @param element - The element to classify.
 * @returns Whether the element has neither an `aggregation` nor a `context` property.
 */
function isAttribute(element: Attribute | Measure): element is Attribute {
  return !('aggregation' in element) && !('context' in element);
}

/**
 * How `bindToken` names the token it binds.
 */
export interface TokenNameOverrides {
  /** Label to keep instead of the generated one, such as the user's own name. */
  name?: string;
  /** Whether the label is the user's own; defaults to whether `name` is set. */
  renamed?: boolean;
}

/**
 * Binds a token to a source column under an aggregation, producing the `FormulaColumn` the editor
 * registers for it. `overrides.name` keeps a user's own label; without one the generated label is
 * used, so changing the aggregation renames the token with it.
 *
 * @param source - The column to bind: a column from the list, or a bound token to re-aggregate.
 * @param option - The aggregation and/or date level to bind the token under.
 * @param overrides - Naming overrides; omit them to use the generated label.
 * @returns The column to register for the token, or `undefined` when the source cannot carry the
 * option.
 */
export function bindToken(
  source: FormulaColumn,
  option: AggregationOption,
  overrides: TokenNameOverrides = {},
): FormulaColumn | undefined {
  const name = overrides.name ?? generatedTokenName(source.originalName ?? source.name, option);
  const element = elementForOption(source, option, name);
  if (!element) return undefined;
  return {
    ...source,
    name,
    element,
    sourceElement: source.sourceElement ?? source.element,
    aggregation: option,
    renamed: overrides.renamed ?? overrides.name !== undefined,
    originalName: source.originalName ?? source.name,
  };
}
