import type { JsonSchema } from './types';

/**
 * Whether a value read from a schema is an object schema: a plain object, not a boolean
 * sub-schema and not a value a malformed schema put there.
 *
 * @param value - The value to test.
 * @returns `true` when the value can be read as a schema.
 */
const isObjectSchema = (value: unknown): value is JsonSchema =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The `properties` of a schema, as an object of sub-schemas.
 *
 * @param schema - The schema to read.
 * @returns Its `properties`, or an empty object when it declares none the SDK can read.
 */
export const propertiesObjectOf = (schema: JsonSchema | undefined): Record<string, unknown> =>
  isObjectSchema(schema?.properties) ? schema?.properties : {};

/**
 * The names a schema's `required` array holds.
 *
 * @param schema - The schema to read.
 * @returns The required names, empty when the schema declares none the SDK can read.
 */
const requiredNamesOf = (schema: JsonSchema): readonly unknown[] =>
  Array.isArray(schema.required) ? schema.required : [];

/** One setting a `settings` schema declares. */
export interface WidgetSetting {
  /** The dot path of the setting inside the settings object, for example `'comparison.type'`. */
  readonly path: string;
  /** The setting's own schema. */
  readonly schema: JsonSchema;
  /** Whether the `required` array of the schema that declares it names it. */
  readonly required: boolean;
}

/**
 * The sub-schemas a schema declares under `properties`, by name. A boolean sub-schema (`true` or
 * `false`, the JSON Schema "anything" and "nothing") declares no setting of its own and is left
 * out.
 *
 * A plugin's `settings` schema is runtime data, not a type-checked literal, so anything that is
 * not an object of sub-schemas reads as no properties at all rather than as a list of characters
 * or indexes.
 *
 * @param schema - The schema to read.
 * @returns Each named sub-schema that is an object schema, in declaration order.
 */
const propertiesOf = (schema: JsonSchema): readonly (readonly [string, JsonSchema])[] =>
  Object.entries(propertiesObjectOf(schema)).flatMap(([name, property]) =>
    isObjectSchema(property) ? [[name, property] as const] : [],
  );

/**
 * Every setting a `settings` schema declares, at any depth, in declaration order and each parent
 * before its own settings. A nested object is itself a setting and declares its own. Pure.
 *
 * @param schema - A `settings` schema of a data panel config, or a nested object schema inside one.
 * @param parentPath - The path of the schema inside the settings object.
 * @returns The settings.
 */
export const settingsOf = (
  schema: JsonSchema | undefined,
  parentPath = '',
): readonly WidgetSetting[] => {
  if (!schema) return [];
  const required = requiredNamesOf(schema);
  return propertiesOf(schema).flatMap(([name, property]): readonly WidgetSetting[] => {
    const path = parentPath ? `${parentPath}.${name}` : name;
    return [
      { path, schema: property, required: required.some((entry) => entry === name) },
      ...settingsOf(property, path),
    ];
  });
};

/**
 * The settings a new widget of the type starts with: the `default` each setting declares, under the
 * key it has. A nested object takes the defaults of its own settings, and is left out when none of
 * them declares one. Every required setting declares a default, so the result holds all of them.
 * Pure.
 *
 * @param schema - The `settings` schema of a data panel config.
 * @returns The default settings; empty when no setting declares a default.
 */
export const settingDefaultsOf = (schema: JsonSchema | undefined): Record<string, unknown> => {
  if (!schema) return {};
  return Object.fromEntries(
    propertiesOf(schema).flatMap(([name, property]): readonly (readonly [string, unknown])[] => {
      if (property.default !== undefined) return [[name, property.default]];
      const nested = settingDefaultsOf(property);
      return Object.keys(nested).length > 0 ? [[name, nested]] : [];
    }),
  );
};
