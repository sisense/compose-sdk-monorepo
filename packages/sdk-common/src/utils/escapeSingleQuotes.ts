/**
 * Escapes the single quotes in a string with a backslash. Quotes that are already escaped are left
 * as they are.
 *
 * @param str - The string to escape.
 * @returns The escaped string, or the input unchanged when it is `undefined` or empty.
 */
export function escapeSingleQuotes(str?: string) {
  if (!str) {
    return str;
  }
  // Replace single quotes with escaped single quotes
  // Only when the single quote is not preceded by a backslash
  return str.replace(/(?<!\\)'/g, "\\'");
}
