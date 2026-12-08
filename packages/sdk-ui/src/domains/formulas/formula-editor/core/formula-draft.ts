import type { TFunction } from '@sisense/sdk-common';
import {
  asRawColumnJaql,
  type Attribute,
  attributeFactory,
  type CalculatedMeasure,
  createJaqlElement,
  type Filter,
  isIncludeAllMembersFilter,
  type Measure,
  measureFactory,
  MetadataTypes,
} from '@sisense/sdk-data';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';

import type { FormulaColumn, FormulaDraft } from '../types';
import { FORMULA_KEYWORDS } from './client-validation';
import { fieldEnd, fieldTokens, readFormulaToken } from './formula-highlight';
import { asTokenName, renameTokens, uniqueName, withoutBrackets } from './formula-token';
import { defaultFunctionCatalog } from './function-catalog';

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
 * The parenthesis that opens the group a position sits in, reading the text as the editor does: a
 * parenthesis or bracket inside a `[…]` token or a text value opens and closes nothing —
 * `[Cost (USD)]`, `'('` and `'['` included.
 *
 * @param text - The formula text.
 * @param before - The position, exclusive: the start of a token.
 * @returns The offset of the opening parenthesis, or -1 when there is none.
 */
function openingParen(text: string, before: number): number {
  const open: number[] = [];
  for (let pos = 0; pos < before; ) {
    const { kind, end } = readFormulaToken(text, pos);
    if (kind === 'paren' && text[pos] === '(') open.push(pos);
    else if (kind === 'paren' && text[pos] === ')') open.pop();
    pos = end;
  }
  return open.length > 0 ? open[open.length - 1] : -1;
}

/**
 * The parenthesis that closes the one at `open`, reading the text as {@link openingParen} does.
 *
 * @param text - The formula text.
 * @param open - The offset of an opening parenthesis.
 * @returns The offset of its closing parenthesis, or -1 when it is never closed.
 */
function closingParen(text: string, open: number): number {
  let depth = 0;
  for (let pos = open; pos < text.length; ) {
    const { kind, end } = readFormulaToken(text, pos);
    if (kind === 'paren' && text[pos] === '(') depth += 1;
    else if (kind === 'paren' && text[pos] === ')') {
      depth -= 1;
      if (depth === 0) return pos;
    }
    pos = end;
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
 * Calls that take a field as a dimension and never aggregate it: the scope functions (`ALL`,
 * `NEXT`, `PREV`, `NOW`, `scopeOnly` in the catalogue) and `RANK`, whose fields after its
 * aggregation are the groups it ranks in.
 */
const DIMENSION_CALLS: ReadonlySet<string> = new Set([
  ...defaultFunctionCatalog.filter((entry) => entry.scopeOnly).map((entry) => entry.name),
  'RANK',
]);

/**
 * Whether the parentheses at `open` hold a comma directly, as a measured value's do:
 * `(SUM([Revenue]), [Country])`. Grouping parentheses never do.
 *
 * @param text - The formula text.
 * @param open - The offset of an opening parenthesis.
 * @returns Whether a comma sits directly inside them, reading the text as {@link openingParen} does.
 */
function holdsComma(text: string, open: number): boolean {
  let depth = 0;
  for (let pos = open; pos < text.length; ) {
    const { kind, end } = readFormulaToken(text, pos);
    if (kind === 'paren') {
      if (text[pos] === '(') depth += 1;
      else if (text[pos] === ')') depth -= 1;
      else if (depth === 1) return true;
      if (depth === 0) return false;
    }
    pos = end;
  }
  return false;
}

/**
 * Finds the innermost function-call span (`FUNC( … )`) that encloses the token at `tokenIndex`,
 * through any grouping parentheses between them: `SUM(([Revenue] - [Cost]) * 2)` aggregates
 * `[Revenue]`.
 *
 * @param expression - The formula text.
 * @param tokenIndex - Offset of the token's opening bracket.
 * @returns The span from the start of the function name to just past its closing parenthesis, or
 * `null` when the token isn't inside a named function call (for example, a bare reference), is a
 * measured value's filter (`[Country]` in `(SUM([Revenue]), [Country])`), that call takes it as a
 * dimension (`ALL([Country])`), or that call is never closed.
 */
function findEnclosingCallSpan(
  expression: string,
  tokenIndex: number,
): { start: number; end: number } | null {
  // The '(' that directly encloses the token, then each one around it while that one only groups.
  for (
    let open = openingParen(expression, tokenIndex);
    open >= 0;
    open = openingParen(expression, open)
  ) {
    // The function name immediately precedes the '('.
    let j = open - 1;
    while (j >= 0 && /\s/.test(expression[j])) j -= 1;
    const nameEnd = j + 1;
    while (j >= 0 && /[A-Za-z0-9_]/.test(expression[j])) j -= 1;
    const nameStart = j + 1;
    const name = expression.slice(nameStart, nameEnd);
    // A grouping paren, not a call; `AND (…)`, `WHEN (…)`: a keyword opens a group too. A measured
    // value's parentheses end the search: a token there is one of its filters, which no call around
    // the measured value aggregates.
    if (nameStart >= nameEnd || FORMULA_KEYWORDS.has(name.toLowerCase())) {
      if (holdsComma(expression, open)) return null;
      continue;
    }
    if (DIMENSION_CALLS.has(name.toUpperCase())) return null;
    const close = closingParen(expression, open);
    return close < 0 ? null : { start: nameStart, end: close + 1 };
  }
  return null;
}

/**
 * The calls that aggregate `[fieldName]`: the innermost call around each of its occurrences, each
 * once. An occurrence no call aggregates, such as a measured value's filter (`[Country]` in
 * `(SUM([Revenue]), [Country])`), adds none.
 *
 * @param expression - The formula text.
 * @param fieldName - The field's token name, without brackets.
 * @returns The calls' spans, each from the start of its function name to just past its closing
 * parenthesis.
 */
function fieldCallSpans(expression: string, fieldName: string): { start: number; end: number }[] {
  const spans: { start: number; end: number }[] = [];
  // Whole tokens only: `[EU]` inside `[Sales [EU]]` is part of that token's name.
  for (const token of fieldTokens(expression)) {
    if (!token.closed || token.name !== fieldName) continue;
    const span = findEnclosingCallSpan(expression, token.from);
    if (span && !spans.some((s) => s.start === span.start && s.end === span.end)) {
      spans.push(span);
    }
  }
  return spans;
}

/**
 * The calls a filter on `[fieldName]` wraps: those that aggregate it, less any inside another of
 * them. The outer wrap scopes an inner call already, and wrapping it too would shift the outer
 * span's offsets.
 *
 * @param expression - The formula text.
 * @param fieldName - The field's token name, without brackets.
 * @returns The calls' spans, as {@link fieldCallSpans} gives them.
 */
function wrappedCallSpans(expression: string, fieldName: string): { start: number; end: number }[] {
  const spans = fieldCallSpans(expression, fieldName);
  return spans.filter(
    (span) => !spans.some((o) => o !== span && o.start <= span.start && span.end <= o.end),
  );
}

/**
 * Wraps every enclosing aggregation of `[fieldName]` as a measured value `(FUNC(…), [filterKey])`,
 * so the filter scopes just that field's term(s). Returns `null` when no occurrence sits inside a
 * function call (the caller then keeps the filter on the field's own entry).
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
  const outermost = wrappedCallSpans(expression, fieldName);
  if (outermost.length === 0) return null;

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
 * measured value's filter, as Fusion's own formulas use a filtered field. A field no call aggregates
 * — already a measured value's filter, as `[Country]` in `(SUM([Revenue]), [Country])`, or a
 * dimension of `ALL` or `RANK` — keeps its filter on its own entry instead, where Fusion's own
 * editor keeps it, and the text stays as written.
 *
 * @param expression - The base expression, without any filter scoping.
 * @param columnFilters - The filters to embed, keyed by the token name of the field each scopes. A
 * filter whose token the expression no longer has is left out: it scopes nothing.
 * @returns The scoped expression, plus the filters keyed the way it references them for merging
 * over the measure's context: a scoped aggregation's under `csdkFilter0`, `csdkFilter1`, …
 * (skipping any key the expression already holds), a field's own under its token name.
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
    // and only a token still in the formula has an entry to hold it.
    if (!filter || isIncludeAllMembersFilter(filter) || !tokens.has(fieldName)) continue;
    while (tokens.has(`csdkFilter${index}`)) index += 1;
    const key = `csdkFilter${index}`;
    const wrapped = wrapFieldOccurrences(expr, fieldName, key);
    if (wrapped) {
      expr = wrapped;
      filterContext[key] = filter;
      index += 1;
    } else {
      // No call aggregates the field: its own entry holds the filter, so reading the formula back
      // finds the filter on that token, and the formula wraps nothing.
      filterContext[fieldName] = filter;
    }
  }
  return { expression: expr, filterContext };
}

const isFilterElement = (element: unknown): element is Filter => MetadataTypes.isFilter(element);

/**
 * Undoes {@link applyFieldScopedFilters} for a formula read back from the instance, which keeps each
 * token filter as a measured value under a key of its own: `(Sum([Cost]), [Cost filter])` becomes
 * `Sum([Cost])` again, with the filter on the `Cost` token — how the editor holds it. A filter is
 * lifted only when every place it is used has that exact shape — one call around one column,
 * filtered on that same column — and those are all the calls around that column, as the filter on
 * the token wraps them again; an Include all filter, which filters nothing, comes off whatever the
 * other calls. Any other measured value is part of the formula as written, and
 * stays. A filter that is a token's own entry — `[Country]` in `(SUM([Revenue]), [Country])`, as
 * Fusion's own editor keeps one — becomes that token's filter, the token reading the filter's
 * column, when no call aggregates the token: where {@link applyFieldScopedFilters} puts it back.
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
    const spans: { start: number; end: number; inner: string }[] = [];
    let field: string | undefined;
    let liftable = true;
    // Every use of the filter, each of which must close a measured value: `…, [key])`. Whole
    // tokens only, never a name inside another token's.
    const uses = fieldTokens(text).filter((token) => token.closed && token.name === key);
    for (const { from: at, to } of uses) {
      const before = text.slice(0, at).trimEnd();
      const after = text.slice(to).trimStart();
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
    let lifted = text;
    for (const span of [...spans].reverse()) {
      lifted = lifted.slice(0, span.start) + span.inner + lifted.slice(span.end);
    }
    // On the token, the filter wraps every call around the field on the way out: lift it only when
    // those are the calls it wraps now, or the next Apply filters a term the formula leaves alone.
    // An Include all filter comes off the formula and does not come back as a token filter.
    const includeAll = isIncludeAllMembersFilter(filter);
    let shift = 0;
    const unwrapped = spans.map((span) => {
      const start = span.start - shift;
      shift += span.end - span.start - span.inner.length;
      return `${start}:${start + span.inner.length}`;
    });
    const rewrapped = wrappedCallSpans(lifted, field).map((span) => `${span.start}:${span.end}`);
    const sameCalls =
      rewrapped.length === unwrapped.length && rewrapped.every((s) => unwrapped.includes(s));
    if (!sameCalls && !includeAll) continue;
    text = lifted;
    if (!includeAll) columnFilters[field] = filter;
    delete nextContext[key];
  }
  // A filter on a token's own entry. One on a token some call aggregates stays as written: it scopes
  // nothing there, and on the token it would scope that call on the way out. So does Include all,
  // which a token's filter never is.
  const tokens = new Set(extractTokenNames(text));
  for (const [key, filter] of Object.entries(nextContext)) {
    if (!isFilterElement(filter) || isIncludeAllMembersFilter(filter) || !tokens.has(key)) continue;
    if (fieldCallSpans(text, key).length > 0) continue;
    columnFilters[key] = filter;
    nextContext[key] = filter.attribute;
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
  const out = withBracketFreeKeys(
    draft.expression,
    buildContext(draft.expression, columns, draft.context),
  );
  return attributeFactory.customFormula(
    draft.title.trim() || t('formulaEditor.common.customFormula'),
    out.expression,
    out.context,
  );
}

/**
 * A calculated dimension's context as a host stores it, entry by entry: each entry as the formula
 * reads it, the way the preview's calculated attribute writes it (sdk-data's `asRawColumnJaql`). A
 * date's own JAQL carries a level — `years` when none was picked — that would run the formula on
 * the year instead of the date.
 *
 * @param context - The calculated dimension's context, keyed by token.
 * @returns The context with each entry `asRawColumnJaql` rebuilds handed on as that JAQL: every
 *   entry with a date granularity and every calendar date, even one that already reads raw. Every
 *   other entry stays the same element.
 */
export function withRawColumns(
  context: Record<string, Attribute | Measure | Filter>,
): Record<string, Attribute | Measure | Filter> {
  return Object.fromEntries(
    Object.entries(context).map(([key, element]) => {
      const jaql = element.jaql(true);
      const raw = asRawColumnJaql(jaql);
      if (raw === jaql) return [key, element];
      // A JaqlElement hands its JAQL on as it is; of an attribute it lacks only the sort, which
      // nothing asks of a context entry.
      return [key, createJaqlElement({ jaql: raw }) as unknown as Attribute];
    }),
  );
}

/**
 * Converts an editor draft into a sdk-data {@link CalculatedMeasure} via `measureFactory.customFormula`.
 * Column filters are embedded as measured values scoping each filtered field's own aggregation.
 *
 * @param draft - The editor's current formula.
 * @param columns - The columns the draft's tokens can resolve against.
 * @param outputType - What the formula produces. A calculated dimension's context is the one a host
 *   stores ({@link withRawColumns}).
 * @param t - Translates the default title; the editor's own by default.
 * @returns The calculated measure, titled `Custom formula` (in the user's language) when the
 * draft's title is blank.
 */
export function draftToMeasure(
  draft: FormulaDraft,
  columns: FormulaColumn[],
  outputType: 'measure' | 'calculatedDimension' = 'measure',
  t: TFunction = i18nextInstance.t,
): CalculatedMeasure {
  const baseContext = buildContext(draft.expression, columns, draft.context);
  const { expression, filterContext } = applyFieldScopedFilters(
    draft.expression,
    draft.columnFilters ?? {},
  );
  const out = withBracketFreeKeys(expression, { ...baseContext, ...filterContext });
  return measureFactory.customFormula(
    draft.title.trim() || t('formulaEditor.common.customFormula'),
    out.expression,
    outputType === 'calculatedDimension' ? withRawColumns(out.context) : out.context,
    draft.format,
  );
}

const holdsBracket = (name: string): boolean => name.includes('[') || name.includes(']');

/**
 * The formula as it leaves the editor: each token whose name holds square brackets — `[Sales [EU]]`
 * — goes out under a key without them, `[Sales (EU)]`, unique among the others, as Fusion's own
 * editor swaps names for generated keys before it saves. The server and the hosts end a token at its
 * first `]`. The entries themselves, names included, stay as they are.
 *
 * @param expression - The formula text.
 * @param context - Its context, keyed by token name.
 * @returns The text and context with bracket-free keys; the same objects when no key holds a bracket.
 */
function withBracketFreeKeys<T>(
  expression: string,
  context: Record<string, T>,
): { expression: string; context: Record<string, T> } {
  const keys = Object.keys(context);
  if (!keys.some(holdsBracket)) return { expression, context };
  const used = new Set(keys.filter((key) => !holdsBracket(key)));
  const renames = new Map<string, string>();
  const next: Record<string, T> = {};
  for (const [key, entry] of Object.entries(context)) {
    const name = holdsBracket(key) ? uniqueName(withoutBrackets(key), used) : key;
    used.add(name);
    if (name !== key) renames.set(key, name);
    next[name] = entry;
  }
  return { expression: renameTokens(expression, renames), context: next };
}

/**
 * A formula as it comes into the editor, with each token name the editor cannot hold as it is — one
 * whose square brackets do not nest, such as `Sales [EU` — renamed as {@link asTokenName} names it,
 * in the text and the entries alike. Such a token is found by its exact text, longest name first and
 * outside text values, as Fusion's own editor swaps names for keys; names that nest stay as they are.
 *
 * @param expression - The formula text.
 * @param context - Its context, keyed by token name.
 * @param filters - Its token filters, keyed by token name.
 * @param reserved - Other names tokens already read by, such as the host's columns: a new name keeps
 *   clear of them, so no token changes what it reads.
 * @returns The formula with names the editor can hold; the same objects when every name nests.
 */
export function withTokenNames<C, F>(
  expression: string,
  context: Record<string, C>,
  filters: Record<string, F>,
  reserved: readonly string[] = [],
): { expression: string; context: Record<string, C>; filters: Record<string, F> } {
  const odd = Object.keys(context)
    .filter((key) => asTokenName(key) !== key)
    .sort((a, b) => b.length - a.length);
  if (odd.length === 0) return { expression, context, filters };
  const kept = new Set(Object.keys(context).filter((key) => !odd.includes(key)));
  // A whole token naming one of these reads it as it is: an odd name's text is never tried in it.
  const whole = new Set([...reserved, ...kept]);
  const used = new Set(whole);
  const renames = new Map<string, string>();
  for (const key of odd) {
    const name = uniqueName(asTokenName(key), used);
    used.add(name);
    renames.set(key, name);
  }
  let text = '';
  for (let pos = 0; pos < expression.length; ) {
    // A whole token naming an entry that stays, or a reserved name, is that one's, before any odd
    // name's text is tried.
    const tokenEnd = expression[pos] === '[' ? fieldEnd(expression, pos) : -1;
    const isKept = tokenEnd > 0 && whole.has(expression.slice(pos + 1, tokenEnd - 1));
    const key =
      expression[pos] === '[' && !isKept
        ? odd.find((k) => expression.startsWith(`[${k}]`, pos))
        : undefined;
    const end = key ? pos + key.length + 2 : readFormulaToken(expression, pos).end;
    text += key ? `[${renames.get(key)}]` : expression.slice(pos, end);
    pos = end;
  }
  const rekey = <V>(entries: Record<string, V>): Record<string, V> =>
    Object.fromEntries(Object.entries(entries).map(([k, v]) => [renames.get(k) ?? k, v]));
  return { expression: text, context: rekey(context), filters: rekey(filters) };
}
