/**
 * Format for formula expressions: a pretty-printer that breaks lines by width, as Prettier and DAX
 * Formatter do. A formula that fits in {@link FORMAT_WIDTH} characters stays on one line; one that
 * does not breaks its outermost group first, then any group inside that still does not fit. A
 * broken operator chain leads each following line with its operator, a broken call or measured
 * value puts one argument on each line, and a broken CASE one WHEN on each line, two spaces in.
 *
 * Format changes only whitespace and the case of function names and keywords, which it writes in
 * capitals. Fields, strings, numbers and parentheses stay exactly as written, so the formula means
 * the same before and after; a formula it cannot read is left as it is.
 */
import { FORMULA_KEYWORDS } from './client-validation';
import { fieldEnd } from './formula-highlight';
import { defaultFunctionCatalog } from './function-catalog';

/** The width Format fits a formula's lines into: a line of the small editor with a chip or two. */
export const FORMAT_WIDTH = 50;

/** How deep expressions and signs may nest before Format leaves a formula alone, well within the stack. */
const MAX_NESTING = 64;

/** One edit of the formula's text, in the shape an editor applies it. */
export interface FormatChange {
  from: number;
  to: number;
  insert: string;
}

type TokenType =
  | 'field'
  | 'string'
  | 'number'
  | 'word'
  | 'lparen'
  | 'rparen'
  | 'comma'
  | 'op'
  | 'compare';

interface Token {
  type: TokenType;
  text: string;
  from: number;
  to: number;
}

const FUNCTION_NAMES: ReadonlySet<string> = new Set(
  defaultFunctionCatalog.map((entry) => entry.name.toLowerCase()),
);

const SPACE = /\s+/y;
const NUMBER = /\d*\.?\d+/y;
const EXPONENT = /[eE][+-]?\d+/y;
const WORD = /[A-Za-z_]\w*/y;
const COMPARE = /[<>=!][<>=]*/y;
const SINGLE: Readonly<Record<string, TokenType>> = {
  '(': 'lparen',
  ')': 'rparen',
  ',': 'comma',
  '+': 'op',
  '-': 'op',
  '*': 'op',
  '/': 'op',
  '^': 'op',
};

/**
 * Returns the offset just past the string literal that opens at `start`: `\` escapes the next
 * character, and a doubled quote stands for one quote, so neither ends the literal.
 *
 * @param input - The formula.
 * @param start - Offset of the literal's opening quote.
 * @returns The offset just past the closing quote, or -1 when the literal never closes.
 */
function stringEnd(input: string, start: number): number {
  const quote = input[start];
  let i = start + 1;
  while (i < input.length) {
    if (input[i] === '\\' || (input[i] === quote && input[i + 1] === quote)) i += 2;
    else if (input[i] === quote) return i + 1;
    else i += 1;
  }
  return -1;
}

/**
 * Returns the length of what `pattern` matches at `at`, or 0.
 *
 * @param pattern - A sticky pattern.
 * @param input - The formula.
 * @param at - Where the match must start.
 * @returns The matched length.
 */
function matchAt(pattern: RegExp, input: string, at: number): number {
  pattern.lastIndex = at;
  return pattern.exec(input)?.[0].length ?? 0;
}

/**
 * Reads the token that starts at `from`.
 *
 * @param input - The formula.
 * @param from - Offset of the token's first character, which is not whitespace.
 * @returns The token, or `null` for a character the formula language does not have or a field
 * or a string that never closes.
 */
function readToken(input: string, from: number): Token | null {
  const ch = input[from];
  const token = (type: TokenType, to: number): Token => ({
    type,
    text: input.slice(from, to),
    from,
    to,
  });
  if (ch === '[') {
    const end = fieldEnd(input, from);
    return end === -1 ? null : token('field', end);
  }
  if (ch === '"' || ch === "'") {
    const end = stringEnd(input, from);
    return end === -1 ? null : token('string', end);
  }
  if (SINGLE[ch]) return token(SINGLE[ch], from + 1);
  const number = matchAt(NUMBER, input, from);
  if (number > 0) return token('number', from + number + matchAt(EXPONENT, input, from + number));
  const word = matchAt(WORD, input, from);
  if (word > 0) return token('word', from + word);
  const compare = matchAt(COMPARE, input, from);
  return compare > 0 ? token('compare', from + compare) : null;
}

/**
 * Splits a formula into tokens.
 *
 * @param input - The formula.
 * @returns The tokens in order, whitespace dropped; `null` when the formula has something Format
 * cannot read, which it then leaves alone.
 */
function tokenize(input: string): Token[] | null {
  const tokens: Token[] = [];
  let at = matchAt(SPACE, input, 0);
  while (at < input.length) {
    const token = readToken(input, at);
    if (!token) return null;
    tokens.push(token);
    at = token.to + matchAt(SPACE, input, token.to);
  }
  return tokens;
}

/** The formula as a tree, in just enough detail to lay it out. */
type Node =
  | { kind: 'atom'; text: string }
  | { kind: 'call'; name: string; args: Node[] }
  | { kind: 'parens'; items: Node[] }
  | { kind: 'prefix'; op: string; operand: Node }
  | { kind: 'chain'; first: Node; rest: { op: string; operand: Node }[] }
  | { kind: 'words'; parts: Node[] }
  | { kind: 'case'; subject?: Node; branches: { when: Node; then: Node }[]; otherwise?: Node };

/** Thrown when the tokens do not make a formula Format can read. */
class UnreadableFormula extends Error {}

/**
 * Reads the tokens into a tree, by precedence: OR, AND, NOT, comparisons, `+ -`, `* /`, `^`, a sign.
 *
 * @param tokens - The formula's tokens.
 * @returns The tree.
 * @throws {@link UnreadableFormula} When the tokens are not a formula.
 */
function parse(tokens: Token[]): Node {
  let at = 0;
  const peek = (): Token | undefined => tokens[at];
  const fail = (): never => {
    throw new UnreadableFormula();
  };
  const next = (): Token => tokens[at++] ?? fail();
  const isWord = (word: string, token = peek()) =>
    token?.type === 'word' && token.text.toLowerCase() === word;
  const expectWord = (word: string) => (isWord(word) ? next() : fail());
  const keyword = (word: string): Node => ({ kind: 'atom', text: word.toUpperCase() });
  let depth = 0;
  const nested = (parse: () => Node): Node => {
    depth += 1;
    if (depth > MAX_NESTING) fail();
    const node = parse();
    depth -= 1;
    return node;
  };
  const isOp =
    (...ops: string[]) =>
    (token: Token) =>
      token.type === 'op' && ops.includes(token.text);

  // One precedence level: operands of the level below, joined by this level's operators.
  const level = (isOperator: (token: Token) => boolean, operand: () => Node): Node => {
    const first = operand();
    const rest: { op: string; operand: Node }[] = [];
    for (let token = peek(); token && isOperator(token); token = peek()) {
      rest.push({ op: next().text.toUpperCase(), operand: operand() });
    }
    return rest.length ? { kind: 'chain', first, rest } : first;
  };

  function expression(): Node {
    return nested(() => level((token) => isWord('or', token), conjunction));
  }

  function conjunction(): Node {
    return level((token) => isWord('and', token), negation);
  }

  function negation(): Node {
    if (!isWord('not')) return comparison();
    next();
    return { kind: 'prefix', op: 'NOT ', operand: nested(negation) };
  }

  function comparison(): Node {
    const left = sum();
    const token = peek();
    if (token?.type === 'compare') {
      next();
      return { kind: 'chain', first: left, rest: [{ op: token.text, operand: sum() }] };
    }
    if (isWord('in')) {
      next();
      return { kind: 'words', parts: [left, keyword('in'), { kind: 'parens', items: list() }] };
    }
    if (isWord('between')) {
      next();
      const low = sum();
      expectWord('and');
      return { kind: 'words', parts: [left, keyword('between'), low, keyword('and'), sum()] };
    }
    if (isWord('is')) {
      next();
      const parts = [left, keyword('is')];
      if (isWord('not')) parts.push(keyword(next().text));
      expectWord('null');
      return { kind: 'words', parts: [...parts, keyword('null')] };
    }
    return left;
  }

  function sum(): Node {
    return level(isOp('+', '-'), product);
  }

  function product(): Node {
    return level(isOp('*', '/'), power);
  }

  function power(): Node {
    return level(isOp('^'), sign);
  }

  function sign(): Node {
    const token = peek();
    if (token?.type !== 'op' || (token.text !== '-' && token.text !== '+')) return primary();
    next();
    return { kind: 'prefix', op: token.text, operand: nested(sign) };
  }

  function primary(): Node {
    const token = peek() ?? fail();
    if (token.type === 'lparen') return { kind: 'parens', items: list() };
    if (isWord('case')) return caseExpression();
    if (token.type === 'word') {
      next();
      const lower = token.text.toLowerCase();
      const isCall = peek()?.type === 'lparen';
      // `BETWEEN` is a keyword in `x BETWEEN low AND high`, and a function of calculated dimensions
      // when a call follows it: `BETWEEN([Age], 18, 65)`.
      if (FORMULA_KEYWORDS.has(lower) && !(isCall && FUNCTION_NAMES.has(lower))) {
        return keyword(lower);
      }
      if (!isCall) return { kind: 'atom', text: token.text };
      const name = FUNCTION_NAMES.has(lower) ? token.text.toUpperCase() : token.text;
      return { kind: 'call', name, args: list() };
    }
    if (token.type === 'field' || token.type === 'string' || token.type === 'number') {
      next();
      return { kind: 'atom', text: token.text };
    }
    return fail();
  }

  function list(): Node[] {
    if (next().type !== 'lparen') fail();
    const items: Node[] = [];
    if (peek()?.type !== 'rparen') {
      items.push(expression());
      while (peek()?.type === 'comma') {
        next();
        items.push(expression());
      }
    }
    if (next().type !== 'rparen') fail();
    return items;
  }

  function caseExpression(): Node {
    next();
    const subject = isWord('when') ? undefined : expression();
    const branches: { when: Node; then: Node }[] = [];
    while (isWord('when')) {
      next();
      const when = expression();
      expectWord('then');
      branches.push({ when, then: expression() });
    }
    let otherwise: Node | undefined;
    if (isWord('else')) {
      next();
      otherwise = expression();
    }
    expectWord('end');
    if (!branches.length) fail();
    return { kind: 'case', subject, branches, otherwise };
  }

  const tree = expression();
  if (at !== tokens.length) fail();
  return tree;
}

// --- Layout: a Wadler-style document of text, line breaks and groups that break as a whole. ---

type Doc =
  | string
  | Doc[]
  | { kind: 'line' } // a space, or a line break when its group breaks
  | { kind: 'soft' } // nothing, or a line break when its group breaks
  | { kind: 'group'; doc: Doc }
  | { kind: 'indent'; doc: Doc };

const line: Doc = { kind: 'line' };
const soft: Doc = { kind: 'soft' };
const group = (doc: Doc): Doc => ({ kind: 'group', doc });
const indent = (doc: Doc): Doc => ({ kind: 'indent', doc });
const join = (separator: Doc, docs: Doc[]): Doc[] =>
  docs.flatMap((doc, i) => (i ? [separator, doc] : [doc]));

/**
 * A bracketed list — a call's arguments, a measured value, a group — on one line, or with one
 * item on each line, two spaces in, the closing parenthesis back under the opening line.
 *
 * @param open - What opens the list, a function name and `(`, or `(` alone.
 * @param items - The items.
 * @returns The list's layout.
 */
const bracketed = (open: string, items: Node[]): Doc =>
  items.length === 0
    ? `${open})`
    : group([open, indent([soft, join([',', line], items.map(layout))]), soft, ')']);

/**
 * Lays a tree out as a document.
 *
 * @param node - The tree.
 * @returns Its layout.
 */
function layout(node: Node): Doc {
  switch (node.kind) {
    case 'atom':
      return node.text;
    case 'call':
      return bracketed(`${node.name}(`, node.args);
    case 'parens':
      return bracketed('(', node.items);
    case 'prefix':
      return [node.op, layout(node.operand)];
    case 'chain':
      return group([
        layout(node.first),
        ...node.rest.map(({ op, operand }) => [line, op, ' ', layout(operand)]),
      ]);
    case 'words':
      return join(' ', node.parts.map(layout));
    case 'case':
      return group([
        'CASE',
        node.subject ? [' ', layout(node.subject)] : '',
        indent([
          ...node.branches.map(({ when, then }) => [
            line,
            'WHEN ',
            layout(when),
            ' THEN ',
            layout(then),
          ]),
          node.otherwise ? [line, 'ELSE ', layout(node.otherwise)] : '',
        ]),
        line,
        'END',
      ]);
  }
}

type Mode = 'flat' | 'break';
type Command = { indent: number; mode: Mode; doc: Doc };

/**
 * Whether `next` fits in `width` columns, flat, up to the first line break the rest of the
 * document takes.
 *
 * @param next - The command to try flat.
 * @param rest - The commands still to print, the next one last.
 * @param width - The columns left on the line.
 * @returns Whether it fits.
 */
function fits(next: Command, rest: Command[], width: number): boolean {
  const stack: Command[] = [next];
  let restIndex = rest.length;
  let room = width;
  while (room >= 0) {
    const command = stack.pop() ?? (restIndex > 0 ? rest[--restIndex] : undefined);
    if (!command) return true;
    const { doc, mode } = command;
    if (typeof doc === 'string') room -= doc.length;
    else if (Array.isArray(doc)) {
      for (let i = doc.length - 1; i >= 0; i -= 1) stack.push({ ...command, doc: doc[i] });
    } else if (doc.kind === 'group' || doc.kind === 'indent')
      stack.push({ ...command, doc: doc.doc });
    else if (mode === 'break') return true;
    else if (doc.kind === 'line') room -= 1;
  }
  return false;
}

/**
 * Prints a document, breaking each group that does not fit in `width` columns.
 *
 * @param doc - The document.
 * @param width - The line width.
 * @returns The text.
 */
function print(doc: Doc, width: number): string {
  let out = '';
  let column = 0;
  const commands: Command[] = [{ indent: 0, mode: 'break', doc }];
  for (let command = commands.pop(); command; command = commands.pop()) {
    const { doc: current, mode } = command;
    if (typeof current === 'string') {
      out += current;
      column += current.length;
    } else if (Array.isArray(current)) {
      for (let i = current.length - 1; i >= 0; i -= 1)
        commands.push({ ...command, doc: current[i] });
    } else if (current.kind === 'indent') {
      commands.push({ ...command, indent: command.indent + 1, doc: current.doc });
    } else if (current.kind === 'group') {
      const flat: Command = { ...command, mode: 'flat', doc: current.doc };
      const fitsFlat = mode === 'flat' || fits(flat, commands, width - column);
      commands.push(fitsFlat ? flat : { ...command, mode: 'break', doc: current.doc });
    } else if (mode === 'break') {
      out = `${out.trimEnd()}\n${'  '.repeat(command.indent)}`;
      column = command.indent * 2;
    } else if (current.kind === 'line') {
      out += ' ';
      column += 1;
    }
  }
  return out;
}

/**
 * Formats a formula: lines broken by width, function names and keywords in capitals.
 *
 * @param expression - The formula.
 * @returns The formatted formula; `expression` itself when it is empty or Format cannot read it.
 */
export function formatFormula(expression: string): string {
  const tokens = tokenize(expression);
  if (!tokens?.length) return expression;
  try {
    return print(layout(parse(tokens)), FORMAT_WIDTH);
  } catch (error) {
    if (error instanceof UnreadableFormula) return expression;
    throw error;
  }
}

/**
 * The edits that format a formula: each gap between tokens whose whitespace changes and each letter
 * whose case changes, and nothing else, so a caret or a selection stays where it was in its token.
 *
 * @param expression - The formula.
 * @returns The edits in order; none when Format changes nothing or cannot read the formula.
 */
export function formatChanges(expression: string): FormatChange[] {
  const formatted = formatFormula(expression);
  const before = tokenize(expression);
  const after = tokenize(formatted);
  // Format keeps every token in order: anything else would change the formula, so change nothing.
  const sameTokens =
    before?.length === after?.length &&
    (before ?? []).every((token, i) => token.text.toLowerCase() === after?.[i].text.toLowerCase());
  if (formatted === expression || !before || !after || !sameTokens) return [];
  const changes: FormatChange[] = [];
  const gap = (from: number, to: number, insert: string) => {
    if (expression.slice(from, to) !== insert) changes.push({ from, to, insert });
  };
  before.forEach((token, i) => {
    const formattedToken = after[i];
    gap(
      before[i - 1]?.to ?? 0,
      token.from,
      formatted.slice(after[i - 1]?.to ?? 0, formattedToken.from),
    );
    // Letter by letter, so a caret inside `sum` keeps its place in `SUM`; names are ASCII, so a
    // change of case keeps every letter's place.
    [...token.text].forEach((letter, at) => {
      const formattedLetter = formattedToken.text[at];
      if (letter !== formattedLetter) {
        changes.push({ from: token.from + at, to: token.from + at + 1, insert: formattedLetter });
      }
    });
  });
  gap(before[before.length - 1].to, expression.length, '');
  return changes;
}
