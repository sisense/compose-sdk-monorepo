// @ts-check

/**
 * Turns a raw `ts-json-schema-generator` result into the schemas the SDK ships: the excluded
 * members are removed, generated defaults are dropped, and each widget type's schema is split off
 * with exactly the definitions it reaches.
 *
 * Everything here is a pure function over plain data.
 */

/** JSON Schema keywords the SDK does not ship. */
const DROPPED_KEYWORDS = new Set([
  // Some `@default` TSDoc tags are prose, not values, so a generated default cannot be trusted.
  // The defaults a new widget of a type starts with are `styleOptions.defaults` of its metadata.
  'default',
  // A note the generator copies out of the sources; it describes the type, not what a host writes.
  '$comment',
]);

/**
 * Whether a schema describes a member the SDK does not offer: the generator marks a `@deprecated`
 * member with the `deprecated` keyword.
 *
 * @param {unknown} schema - The member's schema.
 * @returns {boolean} `true` when the member is deprecated.
 */
const isDeprecated = (schema) =>
  typeof schema === 'object' &&
  schema !== null &&
  Object.prototype.hasOwnProperty.call(schema, 'deprecated');

/**
 * The keywords whose value maps a name to a schema. Their member names are names, not keywords:
 * a style option called `default` or `$comment` is a member like any other.
 */
const SCHEMA_MAPS = new Set(['properties', 'patternProperties', 'definitions']);

/**
 * Whether a keyword's value is a map of names to schemas, rather than something else a schema may
 * hold under the same keyword.
 *
 * @param {unknown} value - The keyword's value.
 * @returns {value is Record<string, unknown>} `true` when it is a plain map.
 */
const isPlainSchemaMap = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Cleans each member of a name-to-schema map, keeping every name the map declares but the ones
 * dropped with it.
 *
 * @param {Record<string, unknown>} members - The map of member name to schema.
 * @param {Set<string>} dropped - The member names to leave out.
 * @returns {Record<string, unknown>} The cleaned map.
 */
const cleanMembers = (members, dropped) =>
  Object.fromEntries(
    Object.entries(members)
      .filter(([name]) => !dropped.has(name))
      .map(([name, member]) => [name, cleanNode(member)]),
  );

/**
 * Removes the dropped keywords and the deprecated members from a schema, at any depth. Only a
 * keyword of a schema is dropped by name: inside `properties`, `patternProperties` and
 * `definitions` the same names are members, which are kept and cleaned one by one.
 *
 * @param {unknown} node - The schema, or any part of one.
 * @returns {unknown} The cleaned copy.
 */
const cleanNode = (node) => {
  if (Array.isArray(node)) return node.map(cleanNode);
  if (typeof node !== 'object' || node === null) return node;
  const properties = /** @type {Record<string, unknown>} */ (node).properties;
  // The names dropped here must leave `required` too: a schema that requires a property it does
  // not declare can never be satisfied.
  const dropped = new Set(
    typeof properties === 'object' && properties !== null
      ? Object.entries(properties)
          .filter(([, property]) => isDeprecated(property))
          .map(([name]) => name)
      : [],
  );
  return Object.fromEntries(
    Object.entries(node)
      .filter(([keyword]) => !DROPPED_KEYWORDS.has(keyword))
      .map(([keyword, value]) => {
        if (SCHEMA_MAPS.has(keyword) && isPlainSchemaMap(value)) {
          return [
            keyword,
            cleanMembers(
              /** @type {Record<string, unknown>} */ (value),
              keyword === 'properties' ? dropped : new Set(),
            ),
          ];
        }
        if (keyword === 'required' && Array.isArray(value)) {
          return [keyword, value.filter((name) => !dropped.has(name))];
        }
        return [keyword, cleanNode(value)];
      }),
  );
};

/**
 * Removes the members a type's TSDoc excludes from the schema of that type.
 *
 * @param {Record<string, any>} definitions - The generated definitions, keyed by type name.
 * @param {Map<string, Set<string>>} excludedMembers - Type name → member names to remove.
 * @returns {Record<string, any>} The definitions without those members.
 */
export const withoutExcludedMembers = (definitions, excludedMembers) =>
  Object.fromEntries(
    Object.entries(definitions).map(([name, definition]) => {
      const excluded = excludedMembers.get(name);
      const properties = definition?.properties;
      if (!excluded || typeof properties !== 'object' || properties === null) {
        return [name, definition];
      }
      const kept = Object.fromEntries(
        Object.entries(properties).filter(([member]) => !excluded.has(member)),
      );
      const required = Array.isArray(definition.required)
        ? definition.required.filter((/** @type {string} */ member) => !excluded.has(member))
        : undefined;
      return [
        name,
        {
          ...definition,
          properties: kept,
          ...(required === undefined ? {} : { required }),
        },
      ];
    }),
  );

/**
 * Removes the dropped keywords and deprecated members from a whole generated schema.
 *
 * @param {Record<string, any>} schema - The generated schema.
 * @returns {Record<string, any>} The cleaned schema.
 */
export const cleanSchema = (schema) => /** @type {Record<string, any>} */ (cleanNode(schema));

/**
 * The definition names a schema reaches through `$ref`, transitively.
 *
 * @param {unknown} root - The schema to start from.
 * @param {Record<string, any>} definitions - Every definition, keyed by name.
 * @returns {Set<string>} The names reached, including indirect ones.
 */
export const reachableDefinitions = (root, definitions) => {
  /** @type {Set<string>} */
  const reached = new Set();
  const visit = (/** @type {unknown} */ node) => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (typeof node !== 'object' || node === null) return;
    Object.entries(node).forEach(([keyword, value]) => {
      if (keyword === '$ref' && typeof value === 'string') {
        // A definition name that is not a plain identifier is URI-encoded in the reference.
        const name = decodeURIComponent(value.replace('#/definitions/', ''));
        if (!reached.has(name) && Object.prototype.hasOwnProperty.call(definitions, name)) {
          reached.add(name);
          visit(definitions[name]);
        }
        return;
      }
      visit(value);
    });
  };
  visit(root);
  return reached;
};

/**
 * One self-contained draft-7 schema: the named definition, carrying exactly the definitions it
 * reaches.
 *
 * @param {string} name - The definition to split off.
 * @param {Record<string, any>} definitions - Every definition, keyed by name.
 * @returns {Record<string, any>} The standalone schema.
 */
export const standaloneSchema = (name, definitions) => {
  const root = definitions[name];
  const reached = [...reachableDefinitions(root, definitions)].sort();
  return {
    $schema: 'http://json-schema.org/draft-07/schema#',
    ...root,
    ...(reached.length === 0
      ? {}
      : {
          definitions: Object.fromEntries(reached.map((key) => [key, definitions[key]])),
        }),
  };
};
