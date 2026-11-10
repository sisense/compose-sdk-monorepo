/**
 * A small, safe pretty-printer for JAQL formula expressions, matching the Sisense DS "Format"
 * behaviour: arithmetic operators lead each line, grouping parentheses break with their contents
 * indented two spaces, and function calls stay inline. It only rearranges whitespace — the token
 * stream is preserved in order — so the reformatted formula is always semantically identical.
 */
import { FORMULA_KEYWORDS } from './client-validation';

type TokenType =
  | 'field'
  | 'string'
  | 'number'
  | 'ident'
  | 'lparen'
  | 'rparen'
  | 'op'
  | 'comma'
  | 'other';
interface Token {
  type: TokenType;
  text: string;
}

const BREAKING_OPS = new Set(['+', '-', '*', '/']);
/** Token types that end a value, so a following `+`/`-` is binary (not a unary sign). */
const VALUE_END: ReadonlySet<TokenType> = new Set(['field', 'string', 'number', 'ident', 'rparen']);

/**
 * Returns the index just past a string literal starting at `start` (respecting `\` escapes).
 *
 * @param input - The formula text.
 * @param start - Offset of the literal's opening quote.
 * @param quote - The quote character that opened the literal, and so closes it.
 * @returns The offset just past the closing quote, or the text's length when the literal is never
 * closed.
 */
function scanStringEnd(input: string, start: number, quote: string): number {
  const n = input.length;
  let j = start + 1;
  while (j < n && input[j] !== quote) {
    j += input[j] === '\\' ? 2 : 1;
  }
  return Math.min(j + 1, n);
}

/**
 * Tokenizes a formula into fields, strings, numbers, identifiers, operators, parens and commas.
 *
 * @param input - The formula text.
 * @returns The tokens in source order, with whitespace dropped.
 */
function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const n = input.length;
  while (i < n) {
    const c = input[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') {
      i += 1;
      continue;
    }
    if (c === '[') {
      const end = input.indexOf(']', i);
      const to = end === -1 ? n : end + 1;
      tokens.push({ type: 'field', text: input.slice(i, to) });
      i = to;
      continue;
    }
    if (c === '"' || c === "'") {
      const to = scanStringEnd(input, i, c);
      tokens.push({ type: 'string', text: input.slice(i, to) });
      i = to;
      continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(input[i + 1] ?? ''))) {
      let j = i + 1;
      while (j < n && /[0-9.]/.test(input[j])) j += 1;
      tokens.push({ type: 'number', text: input.slice(i, j) });
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_]/.test(input[j])) j += 1;
      tokens.push({ type: 'ident', text: input.slice(i, j) });
      i = j;
      continue;
    }
    // A comparison can take two characters (`<=`, `>=`, `<>`): keep it one token.
    if (/[<>=!]/.test(c)) {
      let j = i + 1;
      while (j < n && /[<>=!]/.test(input[j])) j += 1;
      tokens.push({ type: 'other', text: input.slice(i, j) });
      i = j;
      continue;
    }
    if (c === '(') tokens.push({ type: 'lparen', text: '(' });
    else if (c === ')') tokens.push({ type: 'rparen', text: ')' });
    else if (c === ',') tokens.push({ type: 'comma', text: ',' });
    else if (BREAKING_OPS.has(c)) tokens.push({ type: 'op', text: c });
    else tokens.push({ type: 'other', text: c });
    i += 1;
  }
  return tokens;
}

/**
 * Formats a formula expression. Returns the input unchanged when it is empty or contains unbalanced
 * parentheses (nothing to safely reflow).
 *
 * @param expression - The formula text to format.
 * @returns The reformatted formula, or `expression` itself when there is nothing safe to reflow.
 */
export function formatFormula(expression: string): string {
  const trimmed = expression.trim();
  if (!trimmed) return expression;

  const tokens = tokenize(trimmed);

  // Bail out on unbalanced parentheses — don't reflow a formula the user is mid-editing.
  let depth = 0;
  for (const t of tokens) {
    if (t.type === 'lparen') depth += 1;
    else if (t.type === 'rparen') depth -= 1;
    if (depth < 0) return expression;
  }
  if (depth !== 0) return expression;

  let out = '';
  let indent = 0;
  // Stack of paren kinds: 'call' (function call, stays inline) or 'group' (breaks + indents).
  const stack: ('call' | 'group')[] = [];
  let prev: Token | null = null;

  const newline = () => {
    out = out.replace(/[ \t]+$/, '');
    out += '\n' + '  '.repeat(indent);
  };

  for (const t of tokens) {
    switch (t.type) {
      case 'lparen': {
        // A name opens a call; a keyword (`AND (`, `WHEN (`) opens a group, like a bare parenthesis.
        const isCall = prev?.type === 'ident' && !FORMULA_KEYWORDS.has(prev.text.toLowerCase());
        if (isCall) {
          out += '(';
          stack.push('call');
        } else {
          if (prev && VALUE_END.has(prev.type) && !/\s$/.test(out)) out += ' ';
          out += '(';
          indent += 1;
          stack.push('group');
          newline();
        }
        break;
      }
      case 'rparen': {
        const kind = stack.pop();
        if (kind === 'group') {
          indent = Math.max(0, indent - 1);
          newline();
          out += ')';
        } else {
          out += ')';
        }
        break;
      }
      case 'op': {
        const inCall = stack[stack.length - 1] === 'call';
        const isBinary = prev !== null && VALUE_END.has(prev.type);
        if (isBinary && !inCall) {
          newline();
          out += t.text + ' ';
        } else if (isBinary) {
          out += ' ' + t.text + ' ';
        } else {
          // Unary sign — attach to the following operand.
          out += t.text;
        }
        break;
      }
      case 'comma':
        out = out.replace(/[ \t]+$/, '');
        out += ', ';
        break;
      case 'other':
        // Comparison / logical operators (=, <, >, …) stay inline with surrounding spaces.
        out += ` ${t.text} `.replace(/ {2,}/g, ' ');
        break;
      default:
        // Two words in a row keep a space between them (`CASE WHEN`, `100 THEN`): the tokenizer
        // dropped it, and without it they would read as one word.
        if (prev && VALUE_END.has(prev.type) && !/\s$/.test(out)) out += ' ';
        out += t.text;
    }
    prev = t;
  }

  return out.replace(/[ \t]+$/gm, '').trim();
}
