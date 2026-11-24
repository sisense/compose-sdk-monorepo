import type { TFunction } from '@sisense/sdk-common';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';

import type { FormulaColumn, FormulaDiagnostic, FunctionEntry } from '../types';
import { fieldTokens } from './formula-highlight';

/**
 * Returns the index of the closing quote of a string literal starting at `quoteIndex`
 * (or the end of the text). Extracted to keep {@link validateFormula} shallow.
 *
 * @param text - The formula text.
 * @param quoteIndex - Offset of the literal's opening quote, single or double.
 * @returns The offset of the matching closing quote, stepping over backslash-escaped characters, or
 * an offset at or past the end of the text when the literal is never closed.
 */
function skipStringLiteral(text: string, quoteIndex: number): number {
  const quote = text[quoteIndex];
  let i = quoteIndex + 1;
  while (i < text.length && text[i] !== quote) {
    if (text[i] === '\\') i += 1;
    i += 1;
  }
  return i;
}

/**
 * The offset just past the `[…]` token that opens at `openIndex`. A token is a name, whatever it
 * holds, and a name cannot span lines.
 *
 * @param text - The formula text.
 * @param openIndex - Offset of the token's opening bracket.
 * @returns The offset after the closing bracket, or -1 when the token is not closed on its line.
 */
function tokenEnd(text: string, openIndex: number): number {
  for (let i = openIndex + 1; i < text.length; i++) {
    if (text[i] === ']') return i + 1;
    if (text[i] === '\n') return -1;
  }
  return -1;
}

/**
 * The formula with every string literal and `[…]` token blanked out, offsets kept: what is left is
 * code. A token named `[My Formula (new name)]` holds no call to `Formula`.
 *
 * @param text - The formula text.
 * @returns Text of the same length, with spaces where the literals and tokens were.
 */
function codeOnly(text: string): string {
  let code = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    let end = -1;
    if (ch === '"' || ch === "'") end = Math.min(skipStringLiteral(text, i) + 1, text.length);
    else if (ch === '[') end = tokenEnd(text, i);
    if (end > i) {
      code += ' '.repeat(end - i);
      i = end - 1;
    } else {
      code += ch;
    }
  }
  return code;
}

/**
 * A message about a name — a function's or a column's — the name as it is: messages are shown as
 * text, never as HTML.
 *
 * @param t - Translates the message.
 * @param key - The message's key.
 * @param name - The name it is about.
 * @returns The message.
 */
function named(t: TFunction, key: string, name: string): string {
  return t(key, { name, interpolation: { escapeValue: false } });
}

/**
 * Words of the formula language: a column of the same name does not take them over, and one
 * followed by `(` — `AND (`, `WHEN (` — opens a group, not a call. Lower case.
 */
export const FORMULA_KEYWORDS: ReadonlySet<string> = new Set([
  'case',
  'when',
  'then',
  'else',
  'end',
  'and',
  'or',
  'not',
  'is',
  'null',
  'in',
  'between',
  'true',
  'false',
  'asc',
  'desc',
]);

/**
 * What tells a function this formula type cannot call apart from a misspelt one.
 */
export interface ValidateFormulaOptions {
  /** Every function there is; one that only this list holds is reported as not available here. */
  allFunctions?: FunctionEntry[];
  /** What the formula produces, which that message names. */
  outputType?: 'measure' | 'calculatedDimension';
}

/**
 * Fast, client-side structural validation of a formula string.
 *
 * This is the "instant" half of the hybrid validation strategy: it catches bracket/paren
 * balance and unknown function/column names before the authoritative server `/parse` round-trip
 * (server parse is a later milestone). Ported conceptually from the legacy CM `jaql` mode rules.
 *
 * @param text - The formula text to check.
 * @param catalog - The functions the formula may call; names match case-insensitively.
 * @param columns - The columns a bracket token may reference; names match exactly.
 * @param options - Every function there is and the output type, so `SUM` in a calculated dimension
 * reads as not available there rather than as unknown.
 * @param t - Translates the messages; the editor's own by default.
 * @returns The findings, bracket balance first, then unknown functions, unknown columns and column
 * names written without brackets. Unbalanced brackets and unknown functions are errors; the column
 * findings are warnings.
 */
export function validateFormula(
  text: string,
  catalog: FunctionEntry[],
  columns: FormulaColumn[],
  options: ValidateFormulaOptions = {},
  t: TFunction = i18nextInstance.t,
): FormulaDiagnostic[] {
  const diagnostics: FormulaDiagnostic[] = [];

  // 1) bracket / paren balance. Strings are skipped, and so is what a `[…]` token holds: the token
  // is a name, so a parenthesis in it opens or closes nothing.
  const open: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"' || ch === "'") {
      i = skipStringLiteral(text, i);
    } else if (ch === '[') {
      const end = tokenEnd(text, i);
      if (end < 0) {
        const message = t('formulaEditor.validation.unclosedBracket');
        diagnostics.push({ from: i, to: i + 1, severity: 'error', message });
      } else {
        i = end - 1;
      }
    } else if (ch === ']') {
      const message = t('formulaEditor.validation.unmatchedBracket');
      diagnostics.push({ from: i, to: i + 1, severity: 'error', message });
    } else if (ch === '(') {
      open.push(i);
    } else if (ch === ')' && open.pop() === undefined) {
      const message = t('formulaEditor.validation.unmatchedParenthesis');
      diagnostics.push({ from: i, to: i + 1, severity: 'error', message });
    }
  }
  for (const at of open) {
    const message = t('formulaEditor.validation.unclosedParenthesis');
    diagnostics.push({ from: at, to: at + 1, severity: 'error', message });
  }

  // 2) unknown functions (identifier immediately followed by "("), in the code only
  const knownFns = new Set(catalog.map((f) => f.name.toLowerCase()));
  const otherTypeFns = new Set((options.allFunctions ?? []).map((f) => f.name.toLowerCase()));
  const notHere =
    options.outputType === 'calculatedDimension'
      ? 'formulaEditor.validation.notInCalculatedDimension'
      : 'formulaEditor.validation.notInMeasure';
  const fnRe = /([A-Za-z_][A-Za-z0-9_]*)\s*\(/g;
  const code = codeOnly(text);
  let m: RegExpExecArray | null;
  while ((m = fnRe.exec(code)) !== null) {
    const name = m[1];
    const lower = name.toLowerCase();
    if (!knownFns.has(lower) && !FORMULA_KEYWORDS.has(lower)) {
      const key = otherTypeFns.has(lower) ? notHere : 'formulaEditor.validation.unknownFunction';
      diagnostics.push({
        from: m.index,
        to: m.index + name.length,
        severity: 'error',
        message: named(t, key, name),
      });
    }
  }

  // 3) unknown columns (bracket tokens not in the provided columns) -> warning. Exact names, as the
  // measure's context resolves them: `[cost]` finds no `Cost`.
  const knownColumns = new Set(columns.map((c) => c.name));
  // Read as the editor reads it: a bracket inside a text value is the text's own.
  for (const { name, closed, from, to } of fieldTokens(text)) {
    if (closed && name && !knownColumns.has(name)) {
      const message = named(t, 'formulaEditor.validation.unknownColumn', name);
      diagnostics.push({ from, to, severity: 'warning', message });
    }
  }

  diagnostics.push(...bareColumnNames(code, columns, t));
  return diagnostics;
}

const isWordChar = (ch: string | undefined): boolean => !!ch && /[A-Za-z0-9_]/.test(ch);

/**
 * Column names written without their brackets — `SUM(Cost)` for `SUM([Cost])` — which the server
 * cannot resolve. Longer names first, so `Total Cost` is not also reported as `Cost`; a name that is
 * a call, a keyword or a number is not a column reference.
 *
 * @param code - The formula with its string literals and `[…]` tokens blanked out.
 * @param columns - The columns the formula may reference.
 * @param t - Translates the warning.
 * @returns A warning on each bare column name.
 */
function bareColumnNames(
  code: string,
  columns: FormulaColumn[],
  t: TFunction,
): FormulaDiagnostic[] {
  const lowered = code.toLowerCase();
  const found: FormulaDiagnostic[] = [];
  const names = [...new Set(columns.map((c) => c.name))]
    // An empty name would match everywhere, and `indexOf('')` never reports -1.
    .filter(
      (name) => name.trim() && !FORMULA_KEYWORDS.has(name.toLowerCase()) && !/^[\d.]+$/.test(name),
    )
    .sort((a, b) => b.length - a.length);
  for (const name of names) {
    const needle = name.toLowerCase();
    for (let at = lowered.indexOf(needle); at >= 0; at = lowered.indexOf(needle, at + 1)) {
      const end = at + needle.length;
      const bare =
        !isWordChar(code[at - 1]) &&
        !isWordChar(code[end]) &&
        !/^\s*\(/.test(code.slice(end)) &&
        !found.some((d) => at < d.to && d.from < end);
      if (bare) {
        found.push({
          from: at,
          to: end,
          severity: 'warning',
          message: named(t, 'formulaEditor.validation.bareColumn', name),
        });
      }
    }
  }
  return found;
}
