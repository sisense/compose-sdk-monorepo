/**
 * Forward declaration for mutually recursive argument types (see {@link ArgValue}).
 */
interface ArgArray extends ReadonlyArray<ArgValue> {}

/**
 * Parsed object argument (nested key/value pairs).
 */
type ArgObject = { readonly [key: string]: ArgValue };

/**
 * Type to represent a function argument value (matches {@link parseArgumentValue} output).
 * @internal
 */
export type ArgValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | FunctionCall
  | ArgArray
  | ArgObject;

/**
 * Alias for {@link ArgValue}.
 * @internal
 */
export type Arg = ArgValue;

/**
 * Type to represent the structure parsed from compose code.
 * @internal
 * @sisenseInternal
 */
export interface FunctionCall {
  function: string;
  args: ReadonlyArray<Arg>;
}

/**
 * Splits a string by a delimiter, respecting nested structures and strings.
 * Does not split inside parentheses, brackets, braces, or quoted strings.
 *
 * @param str - The string to split.
 * @param delimiter - Character to split on (e.g. ',' or ':').
 * @returns Array of trimmed segments.
 * @internal
 */
export function splitAtDepthZero(str: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let depth = 0;
  let inString = false;
  let stringChar: string | null = null;

  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    const nextChar = str[i + 1];

    if (!inString) {
      if (char === "'" || char === '"') {
        inString = true;
        stringChar = char;
        current += char;
        continue;
      }
      if ('([{'.includes(char)) depth++;
      if (')]}'.includes(char)) depth--;
      if (char === delimiter && depth === 0) {
        result.push(current.trim());
        current = '';
        continue;
      }
    } else {
      // Backslash escape — the next char is literal, never a string terminator
      if (char === '\\' && nextChar !== undefined) {
        current += char + nextChar;
        i++;
        continue;
      }
      if (char !== stringChar) {
        current += char;
        continue;
      }
      if (nextChar === stringChar) {
        current += char + nextChar;
        i++; // consume escaped quote (for loop will increment again)
        continue;
      }
      inString = false;
      stringChar = null;
      current += char;
      continue;
    }

    current += char;
  }

  if (current.trim()) result.push(current.trim());
  return result;
}

/**
 * Returns the index of the first occurrence of delimiter at depth 0, or -1.
 *
 * @param str - The string to search.
 * @param delimiter - Character to find.
 * @returns Index of delimiter, or -1.
 * @internal
 */
function findDelimiterAtDepthZero(str: string, delimiter: string): number {
  let depth = 0;
  let inString = false;
  let stringChar: string | null = null;

  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    const nextChar = str[i + 1];

    if (!inString) {
      if (char === "'" || char === '"') {
        inString = true;
        stringChar = char;
        continue;
      }
      if ('([{'.includes(char)) depth++;
      if (')]}'.includes(char)) depth--;
      if (char === delimiter && depth === 0) return i;
    } else {
      // Backslash escape — the next char is literal, never a string terminator
      if (char === '\\' && nextChar !== undefined) {
        i++;
        continue;
      }
      if (char !== stringChar) continue;
      if (nextChar === stringChar) {
        i++;
        continue;
      }
      inString = false;
      stringChar = null;
    }
  }
  return -1;
}

/**
 * Index of the `)` that closes the `(` at `openParenIndex`, or -1 if unbalanced.
 * Respects strings and nesting of `()`, `[]`, `{}` (same rules as {@link splitAtDepthZero}).
 *
 * @param str - Full source string.
 * @param openParenIndex - Index of the opening `(`.
 * @returns Index of the matching `)`; -1 when `str[openParenIndex]` is not `(` or the parentheses
 *   are unbalanced.
 * @internal
 */
export function findMatchingCloseParen(str: string, openParenIndex: number): number {
  if (str[openParenIndex] !== '(') return -1;
  let depth = 1;
  let i = openParenIndex + 1;
  let inString = false;
  let stringChar: string | null = null;

  while (i < str.length) {
    const char = str[i];
    const nextChar = str[i + 1];

    if (!inString) {
      if (char === "'" || char === '"') {
        inString = true;
        stringChar = char;
        i++;
        continue;
      }
      if ('([{'.includes(char)) depth++;
      if (')]}'.includes(char) && --depth === 0) return i;
      i++;
    } else {
      // Backslash escape — the next char is literal, never a string terminator
      if (char === '\\' && nextChar !== undefined) {
        i += 2;
        continue;
      }
      if (char !== stringChar) {
        i++;
        continue;
      }
      if (nextChar === stringChar) {
        i += 2;
        continue;
      }
      inString = false;
      stringChar = null;
      i++;
    }
  }
  return -1;
}

/**
 * Removes surrounding single or double quotes from a string if present.
 *
 * @param key - The string to unquote.
 * @returns Unquoted string.
 * @internal
 */
function unquote(key: string): string {
  if ((key.startsWith("'") && key.endsWith("'")) || (key.startsWith('"') && key.endsWith('"'))) {
    return unescapeQuotes(key.slice(1, -1), key[0]);
  }
  return key;
}

/**
 * Unescapes quotes and backslashes inside an already-unwrapped string literal.
 * Both the backslash-escaped (\') and doubled ('') quote forms occur in composeCode.
 *
 * @param content - The string contents, without its surrounding quotes.
 * @param quote - The quote character that wrapped the contents.
 * @returns The contents with escaped quotes reduced to literal ones.
 * @internal
 */
function unescapeQuotes(content: string, quote: string): string {
  // One pass, not two: replacing `\'` first would turn `A\'\'B` into `A''B`, which a second pass
  // over doubled quotes would then collapse to `A'B`, losing one. Static patterns per quote char.
  const pattern = quote === '"' ? /""|\\"|\\\\/g : /''|\\'|\\\\/g;
  return content.replace(pattern, (match) => (match === '\\\\' ? '\\' : quote));
}

/**
 * Parses a composeCode string to FunctionCall format.
 *
 * Handles function calls like:
 * - `measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue')`
 * - `filterFactory.members(DM.Commerce.Date.Years, ['2024-01-01T00:00:00'], { excludeMembers: true })`
 * - `filterFactory.logic.and(filterFactory.members(...), filterFactory.members(...))`.
 *
 * @param composeCode - The composeCode string to parse.
 * @returns FunctionCall representation.
 * @throws Error if composeCode cannot be parsed.
 * @internal
 */
export function parseComposeCodeToFunctionCall(composeCode: string): FunctionCall {
  if (!composeCode || typeof composeCode !== 'string') {
    throw new Error(`Invalid composeCode: expected non-empty string, got ${typeof composeCode}`);
  }

  const trimmed = composeCode.trim();
  if (!trimmed) {
    throw new Error('Invalid composeCode: empty string');
  }

  // Parse function call: functionName(args...)
  // `[\s\S]` not `.` — args may span newlines; the `s` flag needs ES2018, this package is ES6
  const match = trimmed.match(/^([a-zA-Z_$][a-zA-Z0-9_.$]*)\s*\(([\s\S]*)\)$/);
  if (!match) {
    throw new Error(`Invalid composeCode format: expected function call, got '${trimmed}'`);
  }

  const functionName = match[1];
  const argsString = match[2];

  const args = parseArguments(argsString);

  return {
    function: functionName,
    args,
  };
}

/**
 * Parses function arguments from a string.
 *
 * @param argsString - The arguments string (without outer parentheses).
 * @returns Array of parsed arguments.
 * @internal
 */
function parseArguments(argsString: string): Arg[] {
  if (!argsString.trim()) return [];
  return splitAtDepthZero(argsString, ',').map(parseArgumentValue);
}

/**
 * Parses a single argument value.
 *
 * @param value - The argument value string.
 * @returns Parsed argument value.
 * @internal
 */
function parseArgumentValue(value: string): Arg {
  if (!value) {
    throw new Error('Cannot parse empty argument value');
  }

  // Handle null
  if (value === 'null') {
    return null;
  }

  // Handle undefined
  if (value === 'undefined') {
    return undefined;
  }

  // Handle booleans
  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }

  // Handle numbers
  // eslint-disable-next-line security/detect-unsafe-regex -- anchored, with no quantified group nested in another quantifier, so matching is linear.
  const numMatch = value.match(/^-?\d+(\.\d+)?$/);
  if (numMatch) {
    return parseFloat(value);
  }

  // Handle strings (single or double quoted)
  if (
    (value.startsWith("'") && value.endsWith("'")) ||
    (value.startsWith('"') && value.endsWith('"'))
  ) {
    return unescapeQuotes(value.slice(1, -1), value[0]);
  }

  // Handle arrays
  if (value.startsWith('[') && value.endsWith(']')) {
    const arrayContent = value.slice(1, -1).trim();
    if (!arrayContent) {
      return [];
    }
    // Parse array elements - arrays typically contain strings or numbers
    // Parse as arguments and convert to string[] (most common case)
    const elements = parseArguments(arrayContent);
    // Check if all elements are strings (most common case for member arrays)
    if (elements.every((el) => typeof el === 'string')) {
      return elements; // string[] is valid ArgValue
    }
    // Otherwise return as Arg[] (for arrays containing function calls, etc.)
    return elements;
  }

  // Handle objects
  if (value.startsWith('{') && value.endsWith('}')) {
    const objectContent = value.slice(1, -1).trim();
    if (!objectContent) {
      return {};
    }
    // Parse object: key: value pairs
    return parseObject(objectContent);
  }

  // Handle composeCode references (DM.*) before the nested-call check below: a column name may
  // itself contain parentheses (e.g. `DM.T.[[COUNT(DISTINCT ID)]]`) and is never a function call.
  if (value.startsWith('DM.')) {
    return value;
  }

  // Handle function calls (nested)
  if (value.includes('(') && value.includes(')')) {
    return parseComposeCodeToFunctionCall(value);
  }

  // Fallback: return as string
  return value;
}

/**
 * Parses a single key:value pair string into [key, value].
 *
 * @param pair - The "key: value" string.
 * @returns Tuple of [key, value].
 * @internal
 */
function parseKeyValue(pair: string): [string, Arg] {
  const colonIndex = findDelimiterAtDepthZero(pair, ':');
  if (colonIndex === -1) {
    throw new Error(`Invalid object property: expected 'key: value', got '${pair}'`);
  }
  const key = unquote(pair.slice(0, colonIndex).trim());
  const value = parseArgumentValue(pair.slice(colonIndex + 1).trim());
  return [key, value];
}

/**
 * Parses an object string to a Record.
 *
 * @param objectContent - The object content (without outer braces).
 * @returns Parsed object.
 * @internal
 */
function parseObject(objectContent: string): Record<string, Arg> {
  if (!objectContent.trim()) return {};
  const entries = splitAtDepthZero(objectContent, ',')
    .map(parseKeyValue)
    .filter(([, value]) => value !== null);
  return Object.fromEntries(entries);
}
