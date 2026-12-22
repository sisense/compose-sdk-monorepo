/**
 * Null guard for unit tests: use it in place of a non-null assertion (`value!`).
 */

/**
 * Returns `value`, failing the test when it is `null` or `undefined`.
 *
 * @param value - The value the test relies on.
 * @param what - What the value is, used in the error message: `${what} is missing`.
 * @returns `value`, narrowed to exclude `null` and `undefined`.
 */
export function defined<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`${what} is missing`);
  return value;
}
