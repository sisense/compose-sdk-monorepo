import type { TFunction } from '@sisense/sdk-common';
import {
  type Attribute,
  attributeFactory,
  type CalculatedMeasure,
  type Filter,
  isIncludeAllMembersFilter,
  type Measure,
  measureFactory,
  MetadataTypes,
} from '@sisense/sdk-data';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';

import type { FormulaColumn, FormulaDraft } from '../types';
import { FORMULA_KEYWORDS } from './client-validation';
import { fieldTokens } from './formula-highlight';

/**
 * Extracts the distinct bracket-token names referenced by an expression. The formula is read as the
 * editor reads it, so a bracket inside a text value is the text's own and hides no token after it.
 *
 * @param expression - The formula text.
 * @returns The names inside its `[…]` tokens, without the brackets, each once and in order of first
 * appearance.
 */
export function extractTokenNames(expression: string): string[] {
  const names = new Set<string>();
  for (const { name, closed } of fieldTokens(expression)) {
    if (closed && name) names.add(name);
  }
  return [...names];
}

/**
 * Builds the calculated-measure context from the tokens present in the expression,
 * resolving each `[Name]` token against the provided columns.
 *
 * @param expression - The formula text whose tokens need resolving.
 * @param columns - The columns a token can name, matched on their `name`.
 * @param extra - Explicit entries that win over a same-named column, and are kept even when the
 * expression does not reference them.
 * @returns The context, keyed by token name without brackets. A token that resolves to nothing is
 * left out.
 */
export function buildContext(
  expression: string,
  columns: FormulaColumn[],
  extra: Record<string, Attribute | Measure | Filter> = {},
): Record<string, Attribute | Measure | Filter> {
  const byName = new Map(columns.map((c) => [c.name, c.element] as const));
  const context: Record<string, Attribute | Measure | Filter> = {};
  for (const name of extractTokenNames(expression)) {
    const element = extra[name] ?? byName.get(name);
    if (element) context[name] = element;
  }
  for (const [key, value] of Object.entries(extra)) {
    if (!(key in context)) context[key] = value;
  }
  return context;
}

/**
 * The parenthesis that opens the group a position sits in, skipping `[…]` tokens, whose names may
 * hold parentheses of their own: `[Cost (USD)]` opens no group.
 *
 * @param text - The formula text.
 * @param before - The position, exclusive.
 * @returns The offset of the opening parenthesis, or -1 when there is none.
 */
function openingParen(text: string, before: number): number {
  let depth = 0;
  for (let i = before - 1; i >= 0; i -= 1) {
    const ch = text[i];
    if (ch === ']') i = text.lastIndexOf('[', i);
    else if (ch === ')') depth += 1;
    else if (ch === '(') {
      if (depth === 0) return i;
      depth -= 1;
    }
    if (i < 0) return -1;
  }
  return -1;
}

/**
 * The parenthesis that closes the one at `open`, skipping `[…]` tokens as {@link openingParen} does.
 *
 * @param text - The formula text.
 * @param open - The offset of an opening parenthesis.
 * @returns The offset of its closing parenthesis, or -1 when it is never closed.
 */
function closingParen(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '[') i = text.indexOf(']', i);
    else if (ch === '(') depth += 1;
    else if (ch === ')') {
      depth -= 1;
      if (depth === 0) return i;
    }
    if (i < 0) return -1;
  }
  return -1;
}

/**
 * Whether a piece of text is one function call and nothing else — `Sum([Cost])`, not `Sum([Cost]) + 1`.
 *
 * @param text - The trimmed text.
 * @returns Whether the call's closing parenthesis is the text's last character.
 */
function isSingleCall(text: string): boolean {
  const open = /^[A-Za-z_][A-Za-z0-9_]*\s*\(/.exec(text);
  return !!open && closingParen(text, open[0].length - 1) === text.length - 1;
}

/**
 * Finds the innermost function-call span (`FUNC( … )`) that encloses the token at `tokenIndex`.
 *
 * @param expression - The formula text.
 * @param tokenIndex - Offset of the token's opening bracket.
 * @returns The span from the start of the function name to just past its closing parenthesis, or
 * `null` when the token isn't inside a named function call (for example, a bare reference or a
 * plain grouping parenthesis) or that call is never closed.
 */
function findEnclosingCallSpan(
  expression: string,
  tokenIndex: number,
): { start: number; end: number } | null {
  // The '(' that directly encloses the token.
  const open = openingParen(expression, tokenIndex);
  if (open < 0) return null;

  // The function name immediately precedes the '('.
  let j = open - 1;
  while (j >= 0 && /\s/.test(expression[j])) j -= 1;
  const nameEnd = j + 1;
  while (j >= 0 && /[A-Za-z0-9_]/.test(expression[j])) j -= 1;
  const nameStart = j + 1;
  if (nameStart >= nameEnd) return null; // grouping paren, not a call
  // `AND (…)`, `WHEN (…)`: a keyword opens a group too.
  if (FORMULA_KEYWORDS.has(expression.slice(nameStart, nameEnd).toLowerCase())) return null;

  const close = closingParen(expression, open);
  if (close < 0) return null;
  return { start: nameStart, end: close + 1 };
}

/**
 * Wraps every enclosing aggregation of `[fieldName]` as a measured value `(FUNC(…), [filterKey])`,
 * so the filter scopes just that field's term(s). Returns `null` when no occurrence sits inside a
 * function call (the caller then falls back to scoping the whole formula).
 *
 * @param expression - The formula text.
 * @param fieldName - The filtered field's token name, without brackets.
 * @param filterKey - The context key the filter is registered under.
 * @returns The rewritten expression, or `null` when there is no enclosing call to wrap.
 */
function wrapFieldOccurrences(
  expression: string,
  fieldName: string,
  filterKey: string,
): string | null {
  const token = `[${fieldName}]`;
  const spans: { start: number; end: number }[] = [];
  let from = 0;
  for (;;) {
    const idx = expression.indexOf(token, from);
    if (idx < 0) break;
    from = idx + token.length;
    const span = findEnclosingCallSpan(expression, idx);
    if (span && !spans.some((s) => s.start === span.start && s.end === span.end)) {
      spans.push(span);
    }
  }
  if (spans.length === 0) return null;

  // An occurrence inside another occurrence's call is scoped by the outer wrap already, and wrapping
  // it too would shift the outer span's offsets.
  const outermost = spans.filter(
    (span) => !spans.some((o) => o !== span && o.start <= span.start && span.end <= o.end),
  );
  // Wrap right-to-left so earlier indices stay valid.
  outermost.sort((a, b) => b.start - a.start);
  let result = expression;
  for (const span of outermost) {
    result =
      result.slice(0, span.start) +
      '(' +
      result.slice(span.start, span.end) +
      `, [${filterKey}])` +
      result.slice(span.end);
  }
  return result;
}

/**
 * Applies each column filter to the base expression by scoping the filtered field's own
 * aggregation (measured-value syntax `(FUNC([field]), [filter])`), matching how Fusion filters a
 * referenced field rather than the whole formula. Recomputed from the base expression on every
 * build, so toggling filters never accretes or corrupts parentheses. The filter has to scope an
 * aggregation: the query engine ignores a filter kept inside a field that is a plain operand —
 * `SUM([Revenue])` with `[Revenue]` filtered returns the unfiltered sum — and applies one only as a
 * measured value's filter, as Fusion's own formulas use a filtered field.
 *
 * @param expression - The base expression, without any filter scoping.
 * @param columnFilters - The filters to embed, keyed by the token name of the field each scopes. A
 * filter whose token the expression no longer has is left out: it scopes nothing.
 * @returns The scoped expression, plus the filters keyed the way it references them
 * (`csdkFilter0`, `csdkFilter1`, …, skipping any key the expression already holds) for merging into
 * the measure's context.
 */
export function applyFieldScopedFilters(
  expression: string,
  columnFilters: Record<string, Filter>,
): { expression: string; filterContext: Record<string, Filter> } {
  let expr = expression;
  const filterContext: Record<string, Filter> = {};
  // A key already in the formula — a filter kept as written, which reading it back did not lift —
  // stays its own; reusing it would replace that filter in the merged context.
  const tokens = new Set(extractTokenNames(expression));
  let index = 0;
  for (const [fieldName, filter] of Object.entries(columnFilters)) {
    // Include all constrains nothing, so the formula carries no filter for it. Nor does a token
    // deleted with its filter on: the editor keeps the filter so Undo brings it back with the token,
    // and the whole-formula fallback below is only for a token still in the formula.
    if (!filter || isIncludeAllMembersFilter(filter) || !tokens.has(fieldName)) continue;
    while (tokens.has(`csdkFilter${index}`)) index += 1;
    const key = `csdkFilter${index}`;
    index += 1;
    const wrapped = wrapFieldOccurrences(expr, fieldName, key);
    if (wrapped) {
      expr = wrapped;
    } else {
      // No enclosing aggregation to scope — fall back to scoping the whole formula.
      expr = `(${expr}, [${key}])`;
    }
    filterContext[key] = filter;
  }
  return { expression: expr, filterContext };
}

const isFilterElement = (element: unknown): element is Filter => MetadataTypes.isFilter(element);

/**
 * Undoes {@link applyFieldScopedFilters} for a formula read back from the instance, which keeps each
 * token filter as a measured value under a key of its own: `(Sum([Cost]), [Cost filter])` becomes
 * `Sum([Cost])` again, with the filter on the `Cost` token — how the editor holds it. A filter is
 * lifted only when every place it is used has that exact shape — one call around one column,
 * filtered on that same column. Any other measured value is part of the formula as written, and
 * stays.
 *
 * @param expression - The formula text.
 * @param context - The formula's context, keyed by token name without brackets.
 * @returns The text without the lifted measured values, the context without their filters, and the
 *   filters keyed by the token each scopes.
 */
export function liftFieldScopedFilters(
  expression: string,
  context: Record<string, Attribute | Measure | Filter>,
): {
  expression: string;
  context: Record<string, Attribute | Measure | Filter>;
  columnFilters: Record<string, Filter>;
} {
  let text = expression;
  const nextContext = { ...context };
  const columnFilters: Record<string, Filter> = {};
  for (const [key, filter] of Object.entries(context)) {
    if (!isFilterElement(filter)) continue;
    const token = `[${key}]`;
    const spans: { start: number; end: number; inner: string }[] = [];
    let field: string | undefined;
    let liftable = true;
    // Every use of the filter, each of which must close a measured value: `…, [key])`.
    for (let at = text.indexOf(token); at >= 0; at = text.indexOf(token, at + token.length)) {
      const before = text.slice(0, at).trimEnd();
      const after = text.slice(at + token.length).trimStart();
      const start = before.endsWith(',') && after.startsWith(')') ? openingParen(text, at) : -1;
      const inner = start < 0 ? '' : text.slice(start + 1, before.length - 1).trim();
      const names = extractTokenNames(inner);
      const source = names.length === 1 ? context[names[0]] : undefined;
      const scoped =
        isSingleCall(inner) &&
        !!source &&
        'expression' in source &&
        source.expression === filter.attribute.expression &&
        (field === undefined || field === names[0]);
      if (!scoped) {
        liftable = false;
        break;
      }
      field = names[0];
      spans.push({ start, end: text.length - after.length + 1, inner });
    }
    if (!liftable || !field || columnFilters[field]) continue;
    for (const span of [...spans].reverse()) {
      text = text.slice(0, span.start) + span.inner + text.slice(span.end);
    }
    // An Include all filter comes off the formula and does not come back as a token filter.
    if (!isIncludeAllMembersFilter(filter)) columnFilters[field] = filter;
    delete nextContext[key];
  }
  return { expression: text, context: nextContext, columnFilters };
}

/**
 * Converts an editor draft into a calculated dimension — sdk-data's calculated attribute, via
 * `attributeFactory.customFormula` — to list its values. Its tokens carry no filters: a calculated
 * dimension's token offers none.
 *
 * @param draft - The editor's current formula.
 * @param columns - The columns the draft's tokens can resolve against.
 * @param t - Translates the default title; the editor's own by default.
 * @returns The calculated attribute, titled `Custom formula` (in the user's language) when the
 * draft's title is blank.
 */
export function draftToAttribute(
  draft: FormulaDraft,
  columns: FormulaColumn[],
  t: TFunction = i18nextInstance.t,
): Attribute {
  return attributeFactory.customFormula(
    draft.title.trim() || t('formulaEditor.common.customFormula'),
    draft.expression,
    buildContext(draft.expression, columns, draft.context),
  );
}

/**
 * Converts an editor draft into a sdk-data {@link CalculatedMeasure} via `measureFactory.customFormula`.
 * Column filters are embedded as measured values scoping each filtered field's own aggregation.
 *
 * @param draft - The editor's current formula.
 * @param columns - The columns the draft's tokens can resolve against.
 * @param t - Translates the default title; the editor's own by default.
 * @returns The calculated measure, titled `Custom formula` (in the user's language) when the
 * draft's title is blank.
 */
export function draftToMeasure(
  draft: FormulaDraft,
  columns: FormulaColumn[],
  t: TFunction = i18nextInstance.t,
): CalculatedMeasure {
  const baseContext = buildContext(draft.expression, columns, draft.context);
  const { expression, filterContext } = applyFieldScopedFilters(
    draft.expression,
    draft.columnFilters ?? {},
  );
  return measureFactory.customFormula(
    draft.title.trim() || t('formulaEditor.common.customFormula'),
    expression,
    { ...baseContext, ...filterContext },
    draft.format,
  );
}
