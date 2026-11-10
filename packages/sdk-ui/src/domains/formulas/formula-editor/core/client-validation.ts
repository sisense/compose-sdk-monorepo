import type { FormulaColumn, FormulaDiagnostic, FunctionEntry } from '../types';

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
  'like',
  'between',
  'true',
  'false',
  'asc',
  'desc',
]);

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
 * @returns The findings, bracket balance first, then unknown functions, unknown columns and column
 * names written without brackets. Unbalanced brackets and unknown functions are errors; the column
 * findings are warnings.
 */
export function validateFormula(
  text: string,
  catalog: FunctionEntry[],
  columns: FormulaColumn[],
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
        diagnostics.push({ from: i, to: i + 1, severity: 'error', message: 'Unclosed bracket' });
      } else {
        i = end - 1;
      }
    } else if (ch === ']') {
      diagnostics.push({ from: i, to: i + 1, severity: 'error', message: 'Unmatched "]"' });
    } else if (ch === '(') {
      open.push(i);
    } else if (ch === ')' && open.pop() === undefined) {
      diagnostics.push({ from: i, to: i + 1, severity: 'error', message: 'Unmatched ")"' });
    }
  }
  for (const at of open) {
    diagnostics.push({ from: at, to: at + 1, severity: 'error', message: 'Unclosed parenthesis' });
  }

  // 2) unknown functions (identifier immediately followed by "("), in the code only
  const knownFns = new Set(catalog.map((f) => f.name.toLowerCase()));
  const fnRe = /([A-Za-z_][A-Za-z0-9_]*)\s*\(/g;
  const code = codeOnly(text);
  let m: RegExpExecArray | null;
  while ((m = fnRe.exec(code)) !== null) {
    const name = m[1];
    const lower = name.toLowerCase();
    if (!knownFns.has(lower) && !FORMULA_KEYWORDS.has(lower)) {
      diagnostics.push({
        from: m.index,
        to: m.index + name.length,
        severity: 'error',
        message: `Unknown function "${name}"`,
      });
    }
  }

  // 3) unknown columns (bracket tokens not in the provided columns) -> warning. Exact names, as the
  // measure's context resolves them: `[cost]` finds no `Cost`.
  const knownColumns = new Set(columns.map((c) => c.name));
  const fieldRe = /\[([^\]\n]+)\]/g;
  while ((m = fieldRe.exec(text)) !== null) {
    const name = m[1];
    if (!knownColumns.has(name)) {
      diagnostics.push({
        from: m.index,
        to: m.index + m[0].length,
        severity: 'warning',
        message: `Unknown column [${name}]`,
      });
    }
  }

  diagnostics.push(...bareColumnNames(code, columns));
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
 * @returns A warning on each bare column name.
 */
function bareColumnNames(code: string, columns: FormulaColumn[]): FormulaDiagnostic[] {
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
          message: `${name} is a column. Write it as [${name}].`,
        });
      }
    }
  }
  return found;
}
