/**
 * An object with arbitrary string keys whose values have not been narrowed yet.
 */
export type UnknownObject = Record<string, unknown>;

/**
 * An object that has no properties, e.g. an unused task-flow context.
 */
export type EmptyObject = Record<string, never>;
