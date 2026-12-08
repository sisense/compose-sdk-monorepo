/**
 * Kinds of token the formula language colours. Everything else — whitespace, bare words such as
 * `DESC`, anything unrecognised — reads in the text colour.
 */
export type FormulaTokenKind =
  | 'fn'
  | 'keyword'
  | 'field'
  | 'number'
  | 'boolean'
  | 'string'
  | 'operator'
  | 'paren';

/**
 * One run of a formula and how it is coloured.
 */
export interface FormulaSegment {
  /** The token kind, or `null` for text. */
  kind: FormulaTokenKind | null;
  text: string;
  /** Offset of the run's first character. */
  from: number;
}

const SPACE = /^\s+/;
const INTEGER = /^-?\d+/;
const FRACTION = /^\.\d+/;
const FUNCTION_NAME = /^[A-Za-z_][A-Za-z0-9_]*(?=\s*\()/;
const WORD = /^[A-Za-z_][A-Za-z0-9_]*/;
const BOOLEAN = /^(?:true|false)$/i;
/** The words of CASE and of conditions: `CASE WHEN … THEN … ELSE … END`, `AND`, `OR`, `NOT`. */
const KEYWORD = /^(?:case|when|then|else|end|and|or|not)$/i;
const OPERATOR = /^[-+*/%<>=!^&|]+/;

/**
 * Offset just past the `[…]` token whose `[` is at `open`. Square brackets inside a token nest, as
 * they do in Fusion's own editor, so `[Sales [EU]]` is one token, named `Sales [EU]`. A token cannot
 * span lines.
 *
 * @param text - The formula text.
 * @param open - Offset of the token's `[`.
 * @returns The offset after its closing `]`, or -1 when it is not closed on its line.
 */
export function fieldEnd(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length && text[i] !== '\n'; i += 1) {
    if (text[i] === '[') depth += 1;
    else if (text[i] === ']') {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

/**
 * Offset just past a string literal: a backslash escapes the next character, and the literal ends
 * at its closing quote or the line's end.
 *
 * @param text - The text being read.
 * @param from - Offset of the opening quote.
 * @returns The offset after the literal.
 */
function endOfString(text: string, from: number): number {
  const quote = text[from];
  let i = from + 1;
  while (i < text.length && text[i] !== '\n') {
    const c = text[i];
    i += 1;
    if (c === '\\' && i < text.length && text[i] !== '\n') i += 1;
    else if (c === quote) break;
  }
  return i;
}

/**
 * Reads the token that starts at `pos` by the rules the editor colours a formula with: `[…]` a
 * field, a quoted string, a number, an identifier directly followed by `(` a function, other
 * identifiers plain, operators, and parentheses and commas.
 *
 * @param text - The formula, or one line of it.
 * @param pos - Offset of the token's first character.
 * @returns The token's kind (`null` for text) and the offset just past it, always beyond `pos`.
 */
export function readFormulaToken(
  text: string,
  pos: number,
): { kind: FormulaTokenKind | null; end: number } {
  const rest = text.slice(pos);
  const ch = rest[0];
  const run = (match: RegExpExecArray | null) => (match ? pos + match[0].length : -1);

  const space = run(SPACE.exec(rest));
  if (space > 0) return { kind: null, end: space };
  if (ch === '[') {
    // A token not closed on its line runs to the line's end: a name still being typed.
    const end = fieldEnd(text, pos);
    if (end > 0) return { kind: 'field', end };
    const lineEnd = text.indexOf('\n', pos);
    return { kind: 'field', end: lineEnd < 0 ? text.length : lineEnd };
  }
  if (ch === '"' || ch === "'") return { kind: 'string', end: endOfString(text, pos) };

  const integer = run(INTEGER.exec(rest));
  if (integer > 0) {
    const fraction = FRACTION.exec(text.slice(integer));
    return { kind: 'number', end: integer + (fraction ? fraction[0].length : 0) };
  }
  const fn = run(FUNCTION_NAME.exec(rest));
  if (fn > 0) return { kind: 'fn', end: fn };
  const word = run(WORD.exec(rest));
  if (word > 0) return { kind: wordKind(text.slice(pos, word)), end: word };
  const operator = run(OPERATOR.exec(rest));
  if (operator > 0) return { kind: 'operator', end: operator };
  if (ch === '(' || ch === ')' || ch === ',') return { kind: 'paren', end: pos + 1 };
  return { kind: null, end: pos + 1 };
}

/**
 * How a bare word reads: TRUE and FALSE are values, in a colour of their own; CASE's words and the
 * logical operators are keywords; any other word is text.
 *
 * @param word - The word.
 * @returns Its kind, or `null` for text.
 */
function wordKind(word: string): FormulaTokenKind | null {
  if (BOOLEAN.test(word)) return 'boolean';
  if (KEYWORD.test(word)) return 'keyword';
  return null;
}

/**
 * Splits a formula into the runs the editor would colour, so a formula shown outside the editor —
 * in a hover card, a tooltip, a preview — reads exactly as it does inside it.
 *
 * @param text - The formula.
 * @returns The runs in order; neighbouring text runs are merged.
 */
export function tokenizeFormula(text: string): FormulaSegment[] {
  const segments: FormulaSegment[] = [];
  let pos = 0;
  while (pos < text.length) {
    const { kind, end } = readFormulaToken(text, pos);
    const last = segments[segments.length - 1];
    if (kind === null && last?.kind === null) {
      segments[segments.length - 1] = { ...last, text: last.text + text.slice(pos, end) };
    } else {
      segments.push({ kind, text: text.slice(pos, end), from: pos });
    }
    pos = end;
  }
  return segments;
}

/**
 * A field run's brackets and the name between them, so a formula shown outside the editor can draw
 * the brackets a shade lighter than the name, as the editor's chip does. A bracket the run lacks —
 * a token still being typed — stays empty.
 *
 * @param run - The text of a `field` run.
 * @returns The opening bracket, the name and the closing bracket.
 */
export function fieldParts(run: string): { open: string; name: string; close: string } {
  const open = run.startsWith('[') ? '[' : '';
  // Closed only by the bracket that closes the opening one: `[Sales [EU]` is still being typed.
  const close = open && fieldEnd(run, 0) === run.length ? ']' : '';
  return { open, name: run.slice(open.length, run.length - close.length), close };
}

/**
 * One `[…]` token of a formula.
 */
export interface FieldToken {
  /** The name between the brackets: empty for `[]`, the rest of the line for an unclosed token. */
  name: string;
  /** Offset of the token's `[`. */
  from: number;
  /** Offset just past the token: past its `]`, or the end of its line when it has none. */
  to: number;
  /** Whether the token has its `]`. */
  closed: boolean;
}

/**
 * The `[…]` tokens of a formula, read as the editor colours it: a bracket inside a text value is the
 * text's own and makes no token. This is the one reading of what a token is: everything that reads a
 * formula's tokens goes through it, so none can drift from what the editor shows.
 *
 * @param text - The formula text.
 * @returns Its tokens, in order.
 */
export function fieldTokens(text: string): FieldToken[] {
  const tokens: FieldToken[] = [];
  for (const run of tokenizeFormula(text)) {
    if (run.kind !== 'field') continue;
    const { name, close } = fieldParts(run.text);
    tokens.push({ name, from: run.from, to: run.from + run.text.length, closed: close !== '' });
  }
  return tokens;
}
