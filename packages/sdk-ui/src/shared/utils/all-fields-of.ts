/**
 * Checks at compile time that a list of fields names every key of `T`, optional keys included.
 *
 * @example
 * ```ts
 * const FIELDS = allFieldsOf<{ a: number; b?: string }>()(['a', 'b']); // `['a']` fails to compile
 * ```
 * @returns A function that returns its `fields` argument unchanged, and fails to compile when
 *   `fields` leaves out a key of `T`.
 */
export const allFieldsOf =
  <T>() =>
  <K extends keyof T>(
    fields: readonly K[] & ([Exclude<keyof T, K>] extends [never] ? unknown : never),
  ): readonly K[] =>
    fields;
