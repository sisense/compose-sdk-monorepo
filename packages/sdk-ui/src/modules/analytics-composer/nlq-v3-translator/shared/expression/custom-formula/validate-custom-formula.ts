/**
 * Custom Formula Validation Utilities.
 *
 * This module provides validation functions specifically for measureFactory.customFormula
 * to ensure that bracket references in formulas match the provided context keys.
 */
import { findMatchingCloseParen, isDatetime, splitAtDepthZero } from '@sisense/sdk-data';

import { DIMENSIONAL_NAME_PREFIX, isFunctionCall, isRecordStringUnknown } from '../../../types.js';
import type { SchemaIndex } from '../../utils/schema-index.js';
import { parseDimensionalName } from '../../utils/schema-index.js';
import {
  formatFormulaFunctionArityMessage,
  FORMULA_FUNCTION_SCHEMAS,
  getFormulaFunctionsByCategory,
  getRequiredDateLevel,
  getXDiffFormulaFunctions,
  UNSUPPORTED_FORMULA_FUNCTIONS,
} from '../formula-function-schemas.js';

/** Outcome of validating a custom formula against its context. */
export interface FormulaValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  references: string[];
  unusedContextKeys: string[];
}

/** Options that control how strictly a custom formula is validated. */
export interface FormulaValidationOptions {
  /** Whether to warn about unused context keys (default: true). */
  warnUnusedContext?: boolean;
  /** Whether to treat unused context keys as errors instead of warnings (default: true). */
  errorOnUnusedContext?: boolean;
  /** Whether to allow empty formulas (default: false). */
  allowEmptyFormula?: boolean;
  /** Custom error message prefix for better context. */
  errorPrefix?: string;
  /** When provided, xdiff args are validated as datetime dimensions and level-matched. */
  schemaIndex?: SchemaIndex;
  /**
   * Whether a formula referencing raw attributes must wrap them in an aggregative function
   * (default: true). A calculated dimension is a grouping key, not an aggregation — `Concat`,
   * `Substring` and `CASE WHEN` over raw attributes are exactly its purpose — so it sets this
   * to false.
   */
  requireAggregative?: boolean;
}

/**
 * Regular expression pattern for matching bracket references in formulas.
 * Matches [identifier] where identifier can contain letters, numbers, underscores, dots, dashes.
 * Allows identifiers starting with numbers (e.g. [124E5-B6F]) for Fusion/generated IDs.
 */
const BRACKET_REFERENCE_PATTERN = /\[(\w[\w.-]*)\]/g;

/**
 * Sisense formula function names that create aggregations (per functions.md).
 * Only these satisfy the "every measure must be aggregative" rule when formulas
 * contain bracket references to raw attributes.
 */
const AGGREGATIVE_FORMULA_FUNCTIONS = new Set([
  // Universal – Aggregative (reduce a raw column to a single value)
  'AVG',
  'COUNT',
  'DUPCOUNT',
  'MAX',
  'MEDIAN',
  'MIN',
  'MODE',
  'SUM',
  // Statistical aggregations – these reduce a raw column to one value and are aggregative in JAQL
  // (e.g. Percentile([x], 0.9), Quartile([x], 1), Mode([x])).
  'PERCENTILE',
  'QUARTILE',
  // Statistical – Aggregative (per AE Aggregation enum and formula-function-schemas)
  'STDEV',
  'STDEVP',
  'VAR',
  'VARP',
  // Universal – Time-to-date (WTD/MTD/QTD/YTD)
  'WTDAVG',
  'WTDSUM',
  'MTDAVG',
  'MTDSUM',
  'QTDAVG',
  'QTDSUM',
  'YTDAVG',
  'YTDSUM',
  // RAVG, RSUM are non-aggregative per Sisense doc (Other Functions, not (A))
  // CONTRIBUTION is non-aggregative (scalar).
  // CORREL, COVAR*, SKEW*, SLOPE, LARGEST are unsupported in custom formulas (see UNSUPPORTED_FORMULA_FUNCTIONS).
  // Every function the schema registry classifies as aggregative (ANYVALUE, whisker/outlier functions, ...),
  // except NOAGGFUNCTION, whose engine semantics are unverified and may pass a raw column through
  ...getFormulaFunctionsByCategory('aggregative').filter((name) => name !== 'NOAGGFUNCTION'),
]);

/**
 * Measured-value modifiers: their arguments are filter dimensions, not values to aggregate.
 */
const MEASURED_VALUE_MODIFIER_FUNCTIONS = new Set(['ALL', 'PREV', 'NEXT']);

function isContextValueMeasure(value: unknown): boolean {
  if (isFunctionCall(value)) return true;
  if (typeof value === 'string' && value.startsWith(DIMENSIONAL_NAME_PREFIX)) return false;
  if (isRecordStringUnknown(value) && 'kind' in value) {
    return value.kind === 'measure';
  }
  return true; // unknown: treat as measure (lenient)
}

function getNonAggregativeFunctionNames(formula: string): string[] {
  const re = /\b(\w+)\s*\(/g;
  const names = new Set<string>();
  let match;
  while ((match = re.exec(formula)) !== null) {
    const name = match[1];
    if (!AGGREGATIVE_FORMULA_FUNCTIONS.has(name.toUpperCase())) {
      names.add(name);
    }
  }
  return Array.from(names);
}

function formatBracketRefList(refs: string[]): string {
  return refs.length === 1 ? `[${refs[0]}]` : refs.map((r) => `[${r}]`).join(', ');
}

function formatNonAggregativePhrase(names: string[]): string {
  if (names.length === 0) return '';
  return names.length === 1
    ? `${names[0]} is not an aggregative function. `
    : `${names.join(', ')} are not aggregative functions. `;
}

/** Index of the first RANK groupBy (partition attribute) argument. */
const RANK_FIRST_PARTITION_ARG_INDEX = 3;

/**
 * Normalizes key to bracket format, consistent with measureFactory.customFormula.
 *
 * @param k - The context key, with or without brackets.
 * @returns The key wrapped in brackets.
 */
const toBracketKey = (k: string) => (k.startsWith('[') ? k : `[${k}]`);

/**
 * Strips brackets for display to avoid [[key]] in error messages.
 *
 * @param k - The context key, with or without brackets.
 * @returns The key without surrounding brackets.
 */
const toDisplayKey = (k: string) => (k.startsWith('[') && k.endsWith(']') ? k.slice(1, -1) : k);

/** A two-reference call such as `DDIFF([a], [b])` found in a formula. */
export interface TimeDiffCall {
  functionName: string;
  ref1: string;
  ref2: string;
}

/**
 * Extracts xdiff (or other two-arg bracket) calls from a formula string.
 * Matches FUNC([ref1], [ref2]) for each function name in the set (case-insensitive).
 *
 * @param formula - The custom formula text.
 * @param functionNames - Names of the functions to match.
 * @returns The matched calls, with upper-cased function names and trimmed reference names.
 */
export function parseXDiffCalls(formula: string, functionNames: readonly string[]): TimeDiffCall[] {
  if (functionNames.length === 0) return [];
  const escaped = functionNames.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  // eslint-disable-next-line security/detect-non-literal-regexp -- the function names are escaped on the line above.
  const pattern = new RegExp(
    `\\b(${escaped})\\s*\\(\\s*\\[([^\\]]+)\\]\\s*,\\s*\\[([^\\]]+)\\]\\s*\\)`,
    'gi',
  );
  return [...formula.matchAll(pattern)].map((match) => ({
    functionName: match[1].toUpperCase(),
    ref1: match[2].trim(),
    ref2: match[3].trim(),
  }));
}

// ── Internal validation context shared across validator functions ──

interface ValidatorCtx {
  formula: string;
  context: Record<string, unknown>;
  contextKeys: string[];
  canonicalContextKeys: Set<string>;
  errorPrefix: string;
  warnUnusedContext: boolean;
  errorOnUnusedContext: boolean;
  schemaIndex?: SchemaIndex;
  requireAggregative: boolean;
  result: FormulaValidationResult;
}

function buildValidatorCtx(
  formula: string,
  context: Record<string, unknown>,
  options: FormulaValidationOptions,
): ValidatorCtx {
  const contextKeys = Object.keys(context);
  // Normalize: trim and ensure trailing space when non-empty so "args[1]" is separated
  const raw = (options.errorPrefix ?? 'customFormula validation').trim();
  const errorPrefix = raw === '' ? '' : raw.endsWith(' ') ? raw : `${raw} `;
  return {
    formula,
    context,
    contextKeys,
    canonicalContextKeys: new Set(contextKeys.map(toBracketKey)),
    errorPrefix,
    warnUnusedContext: options.warnUnusedContext ?? true,
    errorOnUnusedContext: options.errorOnUnusedContext ?? true,
    schemaIndex: options.schemaIndex,
    requireAggregative: options.requireAggregative ?? true,
    result: { isValid: true, errors: [], warnings: [], references: [], unusedContextKeys: [] },
  };
}

function addError(ctx: ValidatorCtx, message: string): void {
  ctx.result.errors.push(message);
  ctx.result.isValid = false;
}

// ── Individual validator functions ──

const CASE_EXPRESSION_KEYWORDS = new Set(['CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'AND', 'OR']);

function validateOperatorSyntax(ctx: ValidatorCtx): void {
  const operatorPattern = /\b(\w+)\s*\[/gi;
  const invalidMatch = [...ctx.formula.matchAll(operatorPattern)].find(
    (m) => !CASE_EXPRESSION_KEYWORDS.has(m[1].toUpperCase()),
  );
  if (invalidMatch) {
    addError(
      ctx,
      `${ctx.errorPrefix}args[1]: Invalid syntax: '${invalidMatch[1]}' - operator cannot be used before bracket reference without parentheses`,
    );
  }
}

/**
 * Advances past a single- or double-quoted string starting at `start` (index of opening quote).
 *
 * @param formula - The formula text.
 * @param start - Index of the opening quote.
 * @returns The index just after the closing quote, or the formula length if it is unterminated.
 */
function skipQuotedString(formula: string, start: number): number {
  const q = formula[start];
  let i = start + 1;
  while (i < formula.length) {
    const char = formula[i];
    const next = formula[i + 1];
    if (char !== q) {
      i++;
      continue;
    }
    if (next === q) {
      i += 2;
      continue;
    }
    return i + 1;
  }
  return formula.length;
}

/** A function call found in a formula, with its upper-cased name and argument count. */
export interface FormulaParenCall {
  readonly name: string;
  readonly argCount: number;
}

function countCommaSeparatedArgs(argsStr: string): number {
  return splitAtDepthZero(argsStr, ',').filter((s) => s.trim().length > 0).length;
}

/**
 * After an identifier ending at `i`, skips whitespace; if the next char is `(`, records the call
 * and recurses into the argument list. Returns the index to resume scanning from.
 *
 * @param formula - The formula text.
 * @param i - Index just after the identifier.
 * @param rawName - The identifier as written in the formula.
 * @param calls - The list the found calls are appended to (mutated).
 * @returns The index to resume scanning from.
 */
function consumeParenCallsAfterIdent(
  formula: string,
  i: number,
  rawName: string,
  calls: FormulaParenCall[],
): number {
  while (i < formula.length && /\s/.test(formula[i])) {
    i++;
  }
  if (formula[i] !== '(') {
    return i;
  }
  const open = i;
  const close = findMatchingCloseParen(formula, open);
  if (close === -1) {
    return open + 1;
  }
  const argsStr = formula.slice(open + 1, close);
  calls.push({ name: rawName.toUpperCase(), argCount: countCommaSeparatedArgs(argsStr) });
  calls.push(...extractParenFunctionCalls(argsStr));
  return close + 1;
}

/**
 * Finds all `IDENT(` calls in a formula, outside quoted strings, with comma-separated arg counts
 * (nesting-aware, same rules as {@link splitAtDepthZero}). Recurses into argument lists so nested
 * calls (e.g. `SUM(MAX([a]))`) are included.
 *
 * Exported for unit tests.
 *
 * @param formula - The formula text.
 * @returns The calls in scan order, outer calls before the calls nested in their arguments.
 */
export function extractParenFunctionCalls(formula: string): FormulaParenCall[] {
  const calls: FormulaParenCall[] = [];
  let i = 0;
  while (i < formula.length) {
    const char = formula[i];
    if (char === "'" || char === '"') {
      i = skipQuotedString(formula, i);
      continue;
    }
    if (/[A-Za-z_]/.test(char)) {
      const nameStart = i;
      i++;
      while (i < formula.length && /[A-Za-z0-9_]/.test(formula[i])) {
        i++;
      }
      const rawName = formula.slice(nameStart, i);
      i = consumeParenCallsAfterIdent(formula, i, rawName, calls);
      continue;
    }
    i++;
  }
  return calls;
}

/**
 * Rejects unsupported engine functions and validates arity for registered formula functions.
 * Runs before aggregative checks so unsupported statistical functions do not suggest wrapping in SUM/AVG.
 *
 * @param ctx - The validation context; errors are added to its result.
 */
function validateUnsupportedAndFormulaArity(ctx: ValidatorCtx): void {
  const calls = extractParenFunctionCalls(ctx.formula);
  const unsupportedReported = new Set<string>();
  const arityReported = new Set<string>();

  for (const { name, argCount } of calls) {
    if (UNSUPPORTED_FORMULA_FUNCTIONS.has(name)) {
      if (!unsupportedReported.has(name)) {
        unsupportedReported.add(name);
        addError(
          ctx,
          `${ctx.errorPrefix}args[1]: Function ${name} is not supported in custom formulas`,
        );
      }
      continue;
    }

    const meta = FORMULA_FUNCTION_SCHEMAS[name];
    if (!meta) continue;

    if ((argCount < meta.minArgs || argCount > meta.maxArgs) && !arityReported.has(name)) {
      arityReported.add(name);
      const range = formatFormulaFunctionArityMessage(meta.minArgs, meta.maxArgs);
      addError(ctx, `${ctx.errorPrefix}args[1]: Function ${name} accepts ${range}`);
    }
  }
}

function extractBracketReferences(formula: string): string[] {
  return [...new Set([...formula.matchAll(BRACKET_REFERENCE_PATTERN)].map((m) => m[1]))];
}

function validateMissingReferences(ctx: ValidatorCtx): void {
  const missing = ctx.result.references.filter(
    (ref) => !ctx.canonicalContextKeys.has(toBracketKey(ref)),
  );
  if (missing.length === 0) return;

  const available = ctx.contextKeys.map((k) => `[${toDisplayKey(k)}]`).join(', ');
  const refDisplay =
    missing.length === 1 ? `Reference [${missing[0]}]` : `References [${missing.join('], [')}]`;
  addError(
    ctx,
    `${ctx.errorPrefix}args[1]: ${refDisplay} not found in context. Available keys: ${available}`,
  );
}

/**
 * Returns bracket references with at least one occurrence outside any aggregative call.
 * Nesting-aware and skips quoted strings. Refs that are filter dimensions rather than values are
 * exempt per occurrence: arguments of a measured-value modifier (ALL, PREV, NEXT), the filter
 * arguments of a measured-value tuple `(measure, filter, ...)`, and whole RANK groupBy arguments.
 * Exported for unit tests.
 *
 * @param formula - The formula string to scan.
 * @returns Names of references with an occurrence outside every aggregative call.
 */
export function findUnaggregatedReferences(formula: string): Set<string> {
  const unaggregated = new Set<string>();
  // One frame per open paren: the call it belongs to and which top-level argument the scan is in
  const frames: FormulaScanFrame[] = [];
  // Open aggregative and filter-context frames, kept so each reference is an O(1) check
  let aggregativeDepth = 0;
  let filterDepth = 0;
  let i = 0;
  while (i < formula.length) {
    const char = formula[i];
    if (char === "'" || char === '"') {
      i = skipQuotedString(formula, i);
      continue;
    }
    const refMatch = char === '[' ? /^\[(\w[\w.-]*)\]/.exec(formula.slice(i)) : null;
    if (refMatch) {
      const end = i + refMatch[0].length;
      const frame = frames[frames.length - 1];
      const isRankPartition =
        frame?.kind === 'rank' &&
        frame.argIndex >= RANK_FIRST_PARTITION_ARG_INDEX &&
        isWholeArgument(formula, i, end);
      if (aggregativeDepth === 0 && filterDepth === 0 && !isRankPartition) {
        unaggregated.add(refMatch[1]);
      }
      i = end;
      continue;
    }
    if (/[A-Za-z_]/.test(char)) {
      const nameStart = i;
      while (i < formula.length && /[A-Za-z0-9_]/.test(formula[i])) i++;
      const name = formula.slice(nameStart, i).toUpperCase();
      let j = i;
      while (j < formula.length && /\s/.test(formula[j])) j++;
      if (formula[j] === '(') {
        const aggregative = AGGREGATIVE_FORMULA_FUNCTIONS.has(name);
        const isModifier = MEASURED_VALUE_MODIFIER_FUNCTIONS.has(name);
        const kind = name === 'RANK' ? 'rank' : 'call';
        frames.push({ aggregative, kind, argIndex: 0, filterContext: isModifier });
        aggregativeDepth += aggregative ? 1 : 0;
        filterDepth += isModifier ? 1 : 0;
        i = j + 1;
      }
      continue;
    }
    if (char === '(') {
      frames.push({ aggregative: false, kind: 'tuple', argIndex: 0, filterContext: false });
    } else if (char === ')') {
      const closed = frames.pop();
      aggregativeDepth -= closed?.aggregative ? 1 : 0;
      filterDepth -= closed?.filterContext ? 1 : 0;
    } else if (char === ',' && frames.length > 0) {
      const frame = frames[frames.length - 1];
      frame.argIndex++;
      // In a measured-value tuple (measure, filter, ...), everything after the measure is a filter
      if (frame.kind === 'tuple' && !frame.filterContext) {
        frame.filterContext = true;
        filterDepth++;
      }
    }
    i++;
  }
  return unaggregated;
}

interface FormulaScanFrame {
  aggregative: boolean;
  kind: 'rank' | 'call' | 'tuple';
  argIndex: number;
  /** Whether refs inside this frame are filter dimensions rather than values. */
  filterContext: boolean;
}

/**
 * Checks whether the text at [start, end) is a whole call argument, bounded by `(`/`,` and `,`/`)`.
 *
 * @param formula - The formula being scanned.
 * @param start - Start offset of the ref.
 * @param end - End offset of the ref (exclusive).
 * @returns True when nothing but whitespace separates the ref from its argument delimiters.
 */
function isWholeArgument(formula: string, start: number, end: number): boolean {
  const before = formula.slice(0, start).trimEnd();
  const after = formula.slice(end).trimStart();
  return /[(,]$/.test(before) && /^[,)]/.test(after);
}

function validateAggregativeRequirement(ctx: ValidatorCtx): void {
  if (!ctx.requireAggregative) return;

  const unaggregated = findUnaggregatedReferences(ctx.formula);
  const rawAttrRefs = ctx.result.references.filter((ref) => {
    if (!unaggregated.has(ref)) return false;
    const value = ctx.context[toBracketKey(ref)] ?? ctx.context[ref];
    return value !== undefined && !isContextValueMeasure(value);
  });
  if (rawAttrRefs.length === 0) return;

  // When the formula already aggregates, the problem is the listed refs, not its other functions
  const hasAggregation = extractParenFunctionCalls(ctx.formula).some(({ name }) =>
    AGGREGATIVE_FORMULA_FUNCTIONS.has(name.toUpperCase()),
  );
  const functionPhrase = hasAggregation
    ? ''
    : formatNonAggregativePhrase(getNonAggregativeFunctionNames(ctx.formula));
  addError(
    ctx,
    `${ctx.errorPrefix}args[1]: ${functionPhrase}Bracket reference(s) ${formatBracketRefList(
      rawAttrRefs,
    )} point to raw attributes and must be wrapped in an aggregative function (e.g. SUM, AVG)`,
  );
}

function validateUnusedContextKeys(ctx: ValidatorCtx): void {
  if (!ctx.warnUnusedContext && !ctx.errorOnUnusedContext) return;
  if (ctx.contextKeys.length === 0) return;

  const canonicalRefs = new Set(ctx.result.references.map(toBracketKey));
  const unusedKeys = ctx.contextKeys.filter((key) => !canonicalRefs.has(toBracketKey(key)));
  ctx.result.unusedContextKeys = unusedKeys;
  if (unusedKeys.length === 0) return;

  const display = unusedKeys.map((k) => `[${toDisplayKey(k)}]`).join(', ');
  const message = `${ctx.errorPrefix}args[2]: Context keys ${display} are defined but not used in formula`;
  if (ctx.errorOnUnusedContext) {
    addError(ctx, message);
  } else if (ctx.warnUnusedContext) {
    ctx.result.warnings.push(message);
  }
}

function validateTimeDiffRef(
  ref: string,
  call: TimeDiffCall,
  requiredLevel: string | undefined,
  ctx: ValidatorCtx,
): void {
  const value = ctx.context[toBracketKey(ref)] ?? ctx.context[ref];
  if (value === undefined) return; // already reported as missing ref

  const isAttributeString = typeof value === 'string' && value.startsWith(DIMENSIONAL_NAME_PREFIX);

  if (!isAttributeString) {
    if (isContextValueMeasure(value)) {
      addError(
        ctx,
        `${ctx.errorPrefix}args[1]: ${call.functionName} requires datetime dimension attributes. Reference [${ref}] points to a measure; use an attribute (e.g. ${DIMENSIONAL_NAME_PREFIX}Table.Column.Level).`,
      );
    }
    return;
  }

  if (!ctx.schemaIndex) return;

  try {
    const parsed = parseDimensionalName(value, ctx.schemaIndex);
    if (!isDatetime(parsed.column.dataType)) {
      addError(
        ctx,
        `${ctx.errorPrefix}args[1]: ${call.functionName} requires datetime dimensions. Reference [${ref}] resolves to non-datetime column '${parsed.column.name}'.`,
      );
    } else if (requiredLevel && parsed.level && parsed.level !== requiredLevel) {
      addError(
        ctx,
        `${ctx.errorPrefix}args[1]: ${call.functionName} expects date level '${requiredLevel}'. Reference [${ref}] has level '${parsed.level}'.`,
      );
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    addError(ctx, `${ctx.errorPrefix}args[1]: ${call.functionName} reference [${ref}]: ${msg}`);
  }
}

function validateTimeDiffCalls(ctx: ValidatorCtx): void {
  const timeDiffNames = getXDiffFormulaFunctions();
  const calls = parseXDiffCalls(ctx.formula, timeDiffNames);
  for (const call of calls) {
    const requiredLevel = getRequiredDateLevel(call.functionName);
    validateTimeDiffRef(call.ref1, call, requiredLevel, ctx);
    validateTimeDiffRef(call.ref2, call, requiredLevel, ctx);
  }
}

// ── PERCENTILE / QUARTILE parameter range validation ──

/**
 * Extracts the raw argument strings from each call to the named function in a formula.
 * Skips calls inside quoted strings; unparseable calls (unbalanced parentheses) are omitted.
 *
 * @param formula - The formula string to scan for function calls.
 * @param funcName - The function name to match (case-insensitive).
 * @returns An array of argument lists, one inner array per matched call, or an empty array when no calls are found.
 */
export function extractFunctionArgs(formula: string, funcName: string): string[][] {
  const escaped = funcName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // eslint-disable-next-line security/detect-non-literal-regexp -- the function name is escaped on the line above.
  const namePattern = new RegExp(`^${escaped}$`, 'i');
  const results: string[][] = [];
  let i = 0;
  while (i < formula.length) {
    const char = formula[i];
    if (char === "'" || char === '"') {
      i = skipQuotedString(formula, i);
      continue;
    }
    if (!/[A-Za-z_]/.test(char)) {
      i++;
      continue;
    }
    const nameStart = i;
    i++;
    while (i < formula.length && /[A-Za-z0-9_]/.test(formula[i])) {
      i++;
    }
    const rawName = formula.slice(nameStart, i);
    while (i < formula.length && /\s/.test(formula[i])) {
      i++;
    }
    if (formula[i] !== '(' || !namePattern.test(rawName)) {
      continue;
    }
    const open = i;
    const close = findMatchingCloseParen(formula, open);
    if (close === -1) {
      continue;
    }
    const argsStr = formula.slice(open + 1, close);
    results.push(splitAtDepthZero(argsStr, ',').map((s) => s.trim()));
    i = close + 1;
  }
  return results;
}

/**
 * Validates that PERCENTILE second arg ∈ [0.0, 1.0] and QUARTILE second arg ∈ `{0,1,2,3,4}`.
 * Only fires when the second argument is a numeric literal — non-literal values (e.g. bracket refs)
 * are skipped (the engine will catch them at runtime).
 *
 * @param ctx - The validation context; errors are added to its result.
 */
function validateBoundedNumericArgs(ctx: ValidatorCtx): void {
  for (const argList of extractFunctionArgs(ctx.formula, 'PERCENTILE')) {
    const second = argList[1];
    if (second === undefined) continue;
    const val = Number(second);
    if (Number.isNaN(val)) continue; // non-literal, skip
    if (val < 0 || val > 1) {
      addError(
        ctx,
        `${ctx.errorPrefix}args[1]: PERCENTILE second argument must be a decimal in [0, 1], got ${second}`,
      );
    }
  }

  for (const argList of extractFunctionArgs(ctx.formula, 'QUARTILE')) {
    const second = argList[1];
    if (second === undefined) continue;
    const val = Number(second);
    if (Number.isNaN(val)) continue; // non-literal, skip
    if (!Number.isInteger(val) || val < 0 || val > 4) {
      addError(
        ctx,
        `${ctx.errorPrefix}args[1]: QUARTILE second argument must be an integer in [0, 4], got ${second}`,
      );
    }
  }
}

// ── Main validation function ──

/**
 * Validates that all bracket references in a custom formula exist in the provided context
 * and provides helpful error messages for debugging.
 *
 * Empty context is allowed when the formula contains no bracket references (e.g., MOD(10, 7)).
 * Context is required only when the formula contains bracket references.
 *
 * @example
 * ```typescript
 * const result = validateFormulaReferences(
 *   '([totalRevenue] - SUM([cost])) / [totalRevenue]',
 *   { totalRevenue: measureFactory.sum(DM.Revenue), cost: DM.Cost }
 * );
 *
 * if (!result.isValid) {
 *   throw new Error(result.errors.join('; '));
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Empty context is allowed when no bracket references exist
 * const result = validateFormulaReferences('MOD(10, 7)', {});
 * // result.isValid === true
 * ```
 *
 * @param formula - The formula string containing bracket references.
 * @param context - The context object mapping keys to attributes/measures/filters.
 * @param options - Additional validation options.
 * @returns Validation result with errors, warnings, and analysis.
 */
export function validateFormulaReferences(
  formula: string,
  context: Record<string, unknown>,
  options: FormulaValidationOptions = {},
): FormulaValidationResult {
  const ctx = buildValidatorCtx(formula, context, options);

  // Early exit: empty/whitespace formula
  if (!formula || formula.trim().length === 0) {
    if (!(options.allowEmptyFormula ?? false)) {
      addError(ctx, `${ctx.errorPrefix}args[1]: Formula cannot be empty`);
    }
    return ctx.result;
  }

  validateOperatorSyntax(ctx);
  validateUnsupportedAndFormulaArity(ctx);
  validateBoundedNumericArgs(ctx);

  ctx.result.references = extractBracketReferences(formula);

  // No references: skip context validation
  if (ctx.result.references.length === 0) {
    ctx.result.warnings.push(
      `${ctx.errorPrefix}args[1]: No bracket references found in formula - ensure this is intentional`,
    );
    return ctx.result;
  }

  // References exist but context is empty
  if (ctx.contextKeys.length === 0) {
    addError(
      ctx,
      `${ctx.errorPrefix}args[2]: Context cannot be empty - custom formulas require context definitions`,
    );
    return ctx.result;
  }

  validateMissingReferences(ctx);
  validateAggregativeRequirement(ctx);
  validateUnusedContextKeys(ctx);
  validateTimeDiffCalls(ctx);

  return ctx.result;
}

/**
 * Wrapper validation function that throws on validation errors.
 * Useful for cases where you want to fail fast with clear error messages.
 *
 * @param formula - The formula string to validate.
 * @param context - The context object to validate against.
 * @param options - Validation options.
 * @throws Error if validation fails.
 */
export function validateCustomFormula(
  formula: string,
  context: Record<string, unknown>,
  options: FormulaValidationOptions = {},
): void {
  const result = validateFormulaReferences(formula, context, options);

  if (!result.isValid) {
    throw new Error(result.errors.join('; '));
  }

  // Also log warnings if any (non-blocking)
  if (result.warnings.length > 0) {
    console.warn('Formula validation warnings:', result.warnings.join('; '));
  }
}
