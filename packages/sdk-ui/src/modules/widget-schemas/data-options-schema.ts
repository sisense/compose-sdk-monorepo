import type { JSONSchema7Definition } from 'json-schema';
import cloneDeep from 'lodash-es/cloneDeep';

import type { DataOptionsKey } from '@/domains/widgets/widget-metadata/data-options-keys';
import { dataOptionsKeysOf } from '@/domains/widgets/widget-metadata/data-options-keys';
import type { JsonSchema, WidgetMetadata } from '@/domains/widgets/widget-metadata/types';

import { deepFreeze } from './deep-freeze';
import {
  dimensionItemSchema,
  kpiComparisonSchema,
  measureItemSchema,
  pivotGrandTotalsSchema,
} from './item-schemas.generated';

/**
 * One generated item schema without its envelope: a schema that sits inside another one carries
 * neither its own `$schema` nor its own `definitions`, which move to the root that holds it.
 *
 * @param schema - A generated, standalone item schema.
 * @returns The schema body alone.
 */
const bodyOf = (schema: JsonSchema): JsonSchema => {
  const { $schema, definitions, ...body } = schema;
  return body;
};

/**
 * The definitions a generated item schema carries.
 *
 * @param schema - A generated, standalone item schema.
 * @returns Its definitions, empty when it has none.
 */
const definitionsOf = (schema: JsonSchema): Readonly<Record<string, JSONSchema7Definition>> =>
  schema.definitions ?? {};

/**
 * Whether a value read from a widget type's metadata is an object schema: a plain object, not a
 * boolean sub-schema and not a value a malformed schema put there. A plugin's metadata is runtime
 * data, so `null`, an array and a string all reach here.
 *
 * @param value - The value to test.
 * @returns `true` when the value can be read as an object schema.
 */
const isObjectSchema = (value: unknown): value is JsonSchema =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The prefix of the fragment every local definition reference starts with. */
const DEFINITIONS_REF = '#/definitions/';

/**
 * The namespace the definitions a widget type's own `settings` declare are copied under. Applied
 * to every one of them, so a declared name can never take a generated definition's place, and
 * there is one code path rather than one per collision.
 */
const DECLARED_DEFINITION_PREFIX = 'Declared_';

/**
 * Keywords whose contents are values, not sub-schemas: draft 7 compares them literally, so a value
 * that merely looks like a reference is data and must survive untouched.
 */
const LITERAL_KEYWORDS: ReadonlySet<string> = new Set(['const', 'enum', 'default', 'examples']);

/**
 * Keywords whose value maps names to schemas. Their keys are names a type chose, not keywords, so
 * a member named `default` is a schema like any other.
 */
const SCHEMA_MAP_KEYWORDS: ReadonlySet<string> = new Set([
  'properties',
  'patternProperties',
  'definitions',
]);

/**
 * Rewrites every local definition reference of a declared schema so it names the namespaced copy
 * of its target. A reference to anything else — another document, a pointer outside
 * `#/definitions/` — is left as the type declared it.
 *
 * Two things are left alone, because their references do not resolve against the composed root.
 * A sub-schema whose `$id` changes the base URI opens a resolution scope of its own, so its local
 * references name its own definitions, which stay where they are; a fragment-only `$id` such as
 * `#layout` names a place in the same document and changes nothing. The contents of
 * {@link LITERAL_KEYWORDS} are values rather than schemas — except where the keyword maps names to
 * schemas ({@link SCHEMA_MAP_KEYWORDS}), since there the name is a type's own and not a keyword.
 *
 * @param node - A declared schema, or any part of one.
 * @returns The same node with its local definition references rewritten.
 */
const withNamespacedRefs = (node: unknown): unknown => {
  if (Array.isArray(node)) return node.map(withNamespacedRefs);
  if (!isObjectSchema(node)) return node;
  // A nested `$id` resolves this subtree's references itself; nothing of it moves to the root.
  // A fragment-only `$id` keeps the base URI, so its references still resolve against the root.
  if (typeof node.$id === 'string' && !node.$id.startsWith('#')) return node;
  return Object.fromEntries(
    Object.entries(node).map(([keyword, value]) => {
      if (keyword === '$ref' && typeof value === 'string' && value.startsWith(DEFINITIONS_REF)) {
        return [
          keyword,
          `${DEFINITIONS_REF}${DECLARED_DEFINITION_PREFIX}${value.slice(DEFINITIONS_REF.length)}`,
        ];
      }
      if (SCHEMA_MAP_KEYWORDS.has(keyword) && isObjectSchema(value)) {
        return [
          keyword,
          Object.fromEntries(
            Object.entries(value).map(([name, member]) => [name, withNamespacedRefs(member)]),
          ),
        ];
      }
      return [keyword, LITERAL_KEYWORDS.has(keyword) ? value : withNamespacedRefs(value)];
    }),
  );
};

/**
 * One schema a widget type's own `settings` declare, as this entry carries it: a copy, since the
 * caller's metadata is the caller's and the returned schema is frozen, with its local definition
 * references pointing at the namespaced copies. A boolean sub-schema is kept as it was declared —
 * in draft 7 `false` rejects every value and `true` accepts every one — and anything that is not
 * a schema gives the empty schema.
 *
 * @param declared - The value the type declared.
 * @returns The schema this entry carries for it.
 */
const asDeclaredSchema = (declared: unknown): JSONSchema7Definition => {
  if (typeof declared === 'boolean') return declared;
  if (!isObjectSchema(declared)) return {};
  // Cloned first, so the result shares no node with the caller's metadata whatever the rewrite
  // does with it; the rewrite then returns the same schema with some `$ref` strings replaced.
  return withNamespacedRefs(cloneDeep(declared)) as JsonSchema;
};

/**
 * The definitions a widget type's own `settings` declare, copied under the namespace and with
 * their own references rewritten with them.
 *
 * @param settings - The `settings` schema of the widget type.
 * @returns The namespaced definitions, empty when the type declares none.
 */
const declaredDefinitionsOf = (
  settings: JsonSchema | undefined,
): Readonly<Record<string, JSONSchema7Definition>> =>
  isObjectSchema(settings?.definitions)
    ? Object.fromEntries(
        Object.entries(settings.definitions).map(([name, definition]) => [
          `${DECLARED_DEFINITION_PREFIX}${name}`,
          asDeclaredSchema(definition),
        ]),
      )
    : {};

/**
 * The declared settings whose value the `settings` schema of the widget type that owns them
 * describes too coarsely, with the schema that describes it fully. A named, closed list, keyed by
 * widget type and then by setting: each entry is a data option a feature of its own owns.
 *
 * - the KPI's `comparison`, which the KPI's own data options mapping builds from the
 *   `comparison.type` setting and the `comparisonValue` slot.
 * - the pivot's `grandTotals`, which the translator passes through unchanged.
 */
const SETTING_SCHEMA_OVERRIDES: Readonly<Record<string, Readonly<Record<string, JsonSchema>>>> = {
  kpi: { comparison: kpiComparisonSchema },
  pivot: { grandTotals: pivotGrandTotalsSchema },
};

/**
 * The override of one data options key, when it has one: a declared setting of the widget type
 * that owns it, never a slot and never another type's key of the same name. A widget key and a
 * data options key are both runtime strings, a plugin's own, so each lookup is guarded.
 *
 * @param widgetKey - The key of the widget type the data options key belongs to.
 * @param key - The data options key.
 * @returns The schema that overrides the key's own, or `undefined`.
 */
const overrideOf = (widgetKey: string, key: DataOptionsKey): JsonSchema | undefined => {
  if (key.kind !== 'setting') return undefined;
  if (!Object.prototype.hasOwnProperty.call(SETTING_SCHEMA_OVERRIDES, widgetKey)) return undefined;
  const overrides = SETTING_SCHEMA_OVERRIDES[widgetKey];
  return Object.prototype.hasOwnProperty.call(overrides, key.key) ? overrides[key.key] : undefined;
};

/** The schema of one item of a slot, by what the slot accepts. */
const ITEM_SCHEMAS: Readonly<Record<'dimension' | 'measure', JsonSchema>> = {
  dimension: bodyOf(dimensionItemSchema),
  measure: bodyOf(measureItemSchema),
};

/** The schema of a fixed number, which a slot with `acceptsConstant` takes instead of an item. */
const CONSTANT_SCHEMA: JsonSchema = { type: 'number' };

/**
 * The schema of one item of a slot: what its own type accepts, plus the other type when the slot
 * accepts both, plus a number when it accepts a constant.
 *
 * @param key - The data options key of the slot.
 * @returns The item schema.
 */
const itemSchemaOf = (key: DataOptionsKey): JsonSchema => {
  const own = ITEM_SCHEMAS[key.kind === 'measure' ? 'measure' : 'dimension'];
  const other = key.acceptsBoth
    ? [ITEM_SCHEMAS[key.kind === 'measure' ? 'dimension' : 'measure']]
    : [];
  const constant = key.acceptsConstant ? [CONSTANT_SCHEMA] : [];
  const alternatives = [own, ...other, ...constant];
  return alternatives.length === 1 ? own : { anyOf: alternatives };
};

/**
 * The schema of one data options key: the key's items, shaped by its cardinality and bounded by
 * the slot's item limits.
 *
 * @param widgetKey - The key of the widget type the data options key belongs to.
 * @param key - The data options key.
 * @param settings - The `settings` schema of the widget type, which declares its setting keys.
 * @returns The key's schema.
 */
const schemaOf = (
  widgetKey: string,
  key: DataOptionsKey,
  settings: JsonSchema | undefined,
): JSONSchema7Definition => {
  const override = overrideOf(widgetKey, key);
  if (override) return bodyOf(override);
  if (key.kind === 'setting') {
    const properties = isObjectSchema(settings?.properties) ? settings.properties : {};
    return Object.prototype.hasOwnProperty.call(properties, key.key)
      ? asDeclaredSchema(properties[key.key])
      : {};
  }
  // Feature state the slots do not describe, such as member colors: an object of colors by member.
  if (key.kind === 'other') return { type: 'object' };
  const items = itemSchemaOf(key);
  if (key.cardinality === 'single') return items;
  return {
    type: 'array',
    items,
    // An `'optional-tuple'` key holds exactly one item while the slot has one.
    ...(key.cardinality === 'optional-tuple'
      ? { minItems: 1, maxItems: 1 }
      : {
          ...(key.minItems === undefined ? {} : { minItems: key.minItems }),
          ...(key.maxItems === undefined ? {} : { maxItems: key.maxItems }),
        }),
  };
};

/**
 * The generated schemas a widget type's data options embed, so the root can carry the definitions
 * they refer to.
 *
 * @param widgetKey - The key of the widget type.
 * @param keys - The type's data options keys.
 * @returns The embedded generated schemas.
 */
const embeddedSchemasOf = (
  widgetKey: string,
  keys: readonly DataOptionsKey[],
): readonly JsonSchema[] => {
  const items = keys.filter((key) => key.kind === 'dimension' || key.kind === 'measure');
  const overrides = keys
    .map((key) => overrideOf(widgetKey, key))
    .filter((schema): schema is JsonSchema => schema !== undefined);
  return [
    ...(items.some((key) => key.kind === 'dimension' || key.acceptsBoth)
      ? [dimensionItemSchema]
      : []),
    ...(items.some((key) => key.kind === 'measure' || key.acceptsBoth) ? [measureItemSchema] : []),
    ...overrides,
  ];
};

/**
 * One branch of a cross-slot rule: the key is there and holds something. A list key that is
 * present but empty fills no slot, so the branch asks for an item as well; a `'single'` key holds
 * its one item by being present.
 *
 * @param key - The data options key the branch names.
 * @returns The branch schema.
 */
const filledKeyOf = (key: DataOptionsKey): JsonSchema => ({
  required: [key.key],
  ...(key.cardinality === 'single' ? {} : { properties: { [key.key]: { minItems: 1 } } }),
});

/**
 * The cross-slot rules of a widget type as JSON Schema: each rule requires at least one of the
 * data options keys it names to hold something.
 *
 * @param widget - The metadata of the widget type.
 * @param keys - Its data options keys.
 * @returns The `allOf` entries, empty when the type declares no cross-slot rule the SDK can
 *   state over its data options keys.
 */
const constraintsOf = (
  widget: WidgetMetadata,
  keys: readonly DataOptionsKey[],
): readonly JsonSchema[] =>
  (widget.dataPanel?.config?.constraints ?? []).flatMap((constraint) => {
    const anyOf = constraint.anyOf
      .map((slotName) => keys.find((key) => key.slotName === slotName))
      .filter((key): key is DataOptionsKey => key !== undefined)
      .map(filledKeyOf);
    // A rule that names no key the type holds states nothing. An empty `anyOf` would instead
    // reject every data options object, so such a rule is left out.
    return anyOf.length === 0 ? [] : [{ anyOf }];
  });

/**
 * The JSON Schema (draft 7) of the data options a widget type accepts in the SDK's chart JSON:
 * the format `translateChartFromJSON` reads and `translateChartToJSON` writes.
 *
 * Composed from the widget type's own metadata — its data slots, their item limits, its cross-slot
 * constraints and the settings its data panel declares — over generated schemas of the chart
 * JSON's own item types, so it describes the same JSON the SDK translator accepts, for built-in
 * types and plugins alike. A type without a data panel gives a schema with no properties.
 *
 * It is not a schema of the type's `*DataOptions` props: those hold sdk-data objects (attributes
 * and measures), while the chart JSON holds their serialized form. Tests keep the two in step.
 *
 * The schema is permissive where the SDK is: it leaves `additionalProperties` open. A caller that
 * needs a strict dialect (for example a model's response schema) clones the schema and tightens
 * the clone: the result is deeply frozen, and the sub-schemas it embeds are shared with every
 * other schema this entry serves, so changing one in place would change it for every later
 * caller.
 *
 * @example
 * ```ts
 * import { getWidgetMetadata } from '@sisense/sdk-ui/sisense-internal';
 * import { getDataOptionsJsonSchema } from '@sisense/sdk-ui/widget-schemas';
 *
 * const line = getWidgetMetadata().find(({ key }) => key === 'line');
 * const schema = line && getDataOptionsJsonSchema(line);
 * ```
 * @param metadata - The metadata of the widget type, from `getWidgetMetadata()` or a plugin.
 * @returns The data options of that widget type, as JSON Schema, frozen.
 * @sisenseInternal
 */
export const getDataOptionsJsonSchema = (metadata: WidgetMetadata): JsonSchema => {
  const keys = dataOptionsKeysOf(metadata);
  const settings = metadata.dataPanel?.config?.settings;
  const required = keys.filter((key) => key.required).map((key) => key.key);
  const constraints = constraintsOf(metadata, keys);
  const properties = Object.fromEntries(
    keys.map((key) => [key.key, schemaOf(metadata.key, key, settings)]),
  );
  // Each embedded schema refers to its own definitions, which belong to the root that holds them,
  // as do the ones the type's own settings declare, under their namespace.
  const definitions = embeddedSchemasOf(metadata.key, keys).reduce<
    Record<string, JSONSchema7Definition>
  >((merged, schema) => ({ ...merged, ...definitionsOf(schema) }), {
    ...declaredDefinitionsOf(settings),
  });
  return deepFreeze({
    $schema: 'http://json-schema.org/draft-07/schema#',
    type: 'object',
    properties,
    ...(required.length === 0 ? {} : { required }),
    ...(constraints.length === 0 ? {} : { allOf: [...constraints] }),
    ...(Object.keys(definitions).length === 0 ? {} : { definitions }),
  });
};
