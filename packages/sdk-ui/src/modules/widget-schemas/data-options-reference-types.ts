/**
 * The shape of the generated data options reference: what each built-in widget type's
 * `*DataOptions` type holds, read from the types themselves.
 *
 * Only the agreement test reads it. No package entry exports it, so it carries no release tag.
 */

/** What one data options key of a widget type holds. */
export interface DataOptionsKeyReference {
  /** The key, as the data options type declares it. */
  readonly key: string;
  /**
   * What the key's items are: a dimension, a measure, either of the two, or neither (a mode, a
   * flag, or feature state such as member colors).
   */
  readonly kind: 'dimension' | 'measure' | 'either' | 'other';
  /** Whether the key holds a list of items rather than one value. */
  readonly list: boolean;
  /** Whether the data options type declares the key optional. */
  readonly optional: boolean;
  /** The values of a key whose type is a union of string literals. */
  readonly values?: readonly string[];
}

/** The data options keys of every built-in widget type that has them, keyed by widget key. */
export type DataOptionsReference = Readonly<Record<string, readonly DataOptionsKeyReference[]>>;
