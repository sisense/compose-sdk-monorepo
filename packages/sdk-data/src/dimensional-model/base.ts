import type { Element } from './interfaces.js';
import type { JaqlDataSource, JSONObject } from './types.js';

/**
 * @internal
 */
export abstract class DimensionalElement implements Element {
  /**
   * @internal
   */
  readonly __serializable: string = 'DimensionalElement';

  /**
   * @internal
   */
  private _name: string;

  /**
   * @internal
   */
  private _title: string;

  /**
   * @internal
   */
  private readonly _dataSource: JaqlDataSource;

  /**
   * Defines the element's name.
   *
   * @returns The element's identity name, used to reference it in the data model.
   */
  get name(): string {
    return this._name;
  }

  set name(value: string) {
    this._name = value;
  }

  /**
   * Gets the display label shown in UI labels and JAQL titles.
   *
   * @returns The display title; defaults to the element's name when no title was given.
   */
  get title(): string {
    return this._title;
  }

  /**
   * Sets the display label shown in UI labels and JAQL titles.
   */
  set title(value: string) {
    this._title = value;
  }

  /**
   * Defines the element's data source.
   *
   * @returns The data source the element belongs to, or `undefined` when none was given.
   */
  get dataSource(): JaqlDataSource {
    return this._dataSource;
  }

  constructor(
    name: string,
    type: string,
    desc?: string,
    dataSource?: JaqlDataSource,
    composeCode?: string,
    title?: string,
  ) {
    this._name = name;
    this._title = title ?? name;
    this.type = type;
    this.description = desc || '';

    if (dataSource) {
      this._dataSource = dataSource;
    }

    if (composeCode) {
      this.composeCode = composeCode;
    }
  }

  /**
   * Gets the element's description.
   */
  readonly description: string;

  /**
   * Gets the element's type.
   */
  readonly type: string;

  /**
   * Gets the element's ID.
   */
  abstract get id(): string;

  /**
   * Optional CSDK code to initialize this element.
   *
   * @internal
   */
  composeCode?: string;

  /**
   * Gets a serializable representation of the element.
   *
   * @returns A plain JSON object with the element's name, title, type, description, data source,
   *   compose code and `__serializable` class marker.
   */
  serialize(): JSONObject {
    return {
      name: this.name,
      title: this.title,
      type: this.type,
      description: this.description,
      dataSource: this.dataSource,
      composeCode: this.composeCode,
      __serializable: this.__serializable,
    };
  }

  toJSON(): JSONObject {
    return this.serialize();
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  abstract jaql(nested?: boolean): any;

  /**
   * Gets a string representation of the element: its `jaql()` serialized to a JSON string.
   *
   * @returns The element's `jaql()`, serialized to a JSON string.
   */
  toString(): string {
    return JSON.stringify(this.jaql());
  }
}

/** Identity and display names of a create* JSON input, both optional. */
type ElementNamesInput = {
  /** Identity name of the element. */
  name?: string;
  /** Display title of the element; also the identity name when `name` is omitted. */
  title?: string;
};

/**
 * Resolves identity `name` and display `title` from create* JSON input.
 * Supports legacy `title`-only input (used as identity when `name` is omitted).
 *
 * @param json - JSON object with optional name and title.
 * @returns Resolved name and title.
 * @internal
 */
export function resolveElementNames(json: ElementNamesInput): {
  name: string;
  title: string;
} {
  const name = json.name || json.title || '';
  const title = json.title ?? name;
  return { name, title };
}

/**
 * Normalizes a name into a valid identifier: drops every character other than letters, digits,
 * `_` and `.`, turns dots into underscores, and prefixes a leading digit with `_`.
 *
 * @param name - The name to normalize.
 * @returns The normalized identifier, e.g. `Rev_2024` for `Rev.2024`, `AgeRange` for `Age Range`.
 * @internal
 */
export function normalizeName(name: string): string {
  // Remove all invalid characters
  let normalizedName = name.replace(/[^a-zA-Z0-9_.]/g, '').replace(/\./g, '_');

  // Prefix with '_' if it starts with a number
  const firstChar = normalizedName.charAt(0);
  if (firstChar.match(/[0-9]/)) {
    normalizedName = '_' + normalizedName;
  }

  return normalizedName;
}

/**
 * Checks if a name contains characters that would be modified by normalizeName().
 * Includes: spaces, special chars (`!@#$%^&*`), dots, brackets, or starts with number.
 *
 * @example
 * needsNormalization("Age Range")  // true (space)
 * needsNormalization("Cost ($)")   // true (special chars)
 * needsNormalization("Rev.2024")   // true (dot)
 * needsNormalization("2024Data")   // true (starts with number)
 * needsNormalization("Revenue")    // false
 * @param name - The name to check.
 * @returns True if the name would be modified by normalizeName().
 * @internal
 */
export function needsNormalization(name: string): boolean {
  // Check for invalid characters (anything not a-zA-Z0-9_)
  // Note: dots are also "invalid" as they get replaced with underscores
  // Check if starts with a number (gets prefixed with _)
  return /[^a-zA-Z0-9_]/.test(name) || /^[0-9]/.test(name);
}

/**
 * Wraps name in [[delimiters]] if it would be modified by normalizeName().
 * Used to preserve original names in composeCode while marking them for transformation.
 *
 * @example
 * wrapIfNeedsNormalization("Age Range")  // "[[Age Range]]"
 * wrapIfNeedsNormalization("Revenue")    // "Revenue" (unchanged)
 * @param name - The name to potentially wrap.
 * @returns The name wrapped in [[]] if it needs normalization, otherwise unchanged.
 * @internal
 */
export function wrapIfNeedsNormalization(name: string): string {
  return needsNormalization(name) ? `[[${name}]]` : name;
}
