import { BUILT_IN_WIDGETS } from '@/domains/widgets/built-in-widgets';
import type { BuiltInWidgetKey } from '@/domains/widgets/widget-identity/types';
import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';

import { loadStyleOptionsJsonSchema } from './style-schema-loader';

const KEYS = Object.keys(BUILT_IN_WIDGETS) as BuiltInWidgetKey[];

/** How one property of a schema is described, in one line. */
const describe1 = (property: unknown): string => {
  if (typeof property !== 'object' || property === null) return String(property);
  const { type, $ref, enum: values, items } = property as Record<string, unknown>;
  if (typeof $ref === 'string') return $ref.replace('#/definitions/', '');
  if (Array.isArray(values)) return `enum(${values.join('|')})`;
  if (type === 'array') return `${describe1(items)}[]`;
  return String(type ?? 'any');
};

/** The surface of a schema: each property with what it holds, plus its definition names. */
const surfaceOf = (schema: JsonSchema | undefined) => ({
  properties: Object.fromEntries(
    Object.entries(schema?.properties ?? {}).map(([name, property]) => [name, describe1(property)]),
  ),
  required: schema?.required ?? [],
  definitions: Object.keys(schema?.definitions ?? {}).sort(),
});

describe('loadStyleOptionsJsonSchema', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(KEYS)('serves a draft-7 schema for %s', async (key) => {
    const schema = await loadStyleOptionsJsonSchema(key);
    expect(schema?.$schema).toBe('http://json-schema.org/draft-07/schema#');
    // An object schema, or a choice between object schemas where the style options are a union
    // (the indicator, whose style options differ per subtype).
    const alternatives = Array.isArray(schema?.anyOf) ? schema.anyOf : [schema];
    alternatives.forEach((alternative) => {
      expect(alternative).toMatchObject({ type: 'object' });
      expect(
        Object.keys((alternative as { properties?: object }).properties ?? {}).length,
      ).toBeGreaterThan(0);
    });
  });

  it.each(['no-such-type', 'custom:tabber-buttons', '', 'constructor', '__proto__'])(
    'has no schema for %s',
    async (key) => {
      await expect(loadStyleOptionsJsonSchema(key)).resolves.toBeUndefined();
    },
  );

  it.each(['line', 'pie', 'table'] as const)('matches the reviewed %s surface', async (key) => {
    // The surface, not the whole schema: the generated file is the artifact under review and the
    // CI drift check keeps it in step with the types, so a verbatim copy here would only double
    // every diff. This snapshot fails when a property is added, removed or retyped.
    expect(surfaceOf(await loadStyleOptionsJsonSchema(key))).toMatchSnapshot();
  });

  it('leaves out what a host may not write: no internal member, no deprecated one, no default', async () => {
    // The text widget's `header` is `@internal`, the line chart's `lineWidth` is `@deprecated`,
    // and `@default` tags are prose as often as values, so none of the three is shipped.
    const text = await loadStyleOptionsJsonSchema('text');
    const line = await loadStyleOptionsJsonSchema('line');
    expect(Object.keys(text?.properties ?? {})).not.toContain('header');
    expect(Object.keys(line?.properties ?? {})).not.toContain('lineWidth');
    expect(JSON.stringify(line)).not.toContain('"default"');
  });

  it.each(KEYS)('leaves out the internal members %s inherits, at any depth', async (key) => {
    // The members above are declared on the type itself. These are inherited: the five reserved
    // style options are `@internal` on a base type that is never exported, so the generator
    // inlines them into every deriving type and there is no definition of their own to prune.
    // A type that ships them contradicts the contract documented on this function.
    const schema = await loadStyleOptionsJsonSchema(key);
    const inherited = ['colors/columns', 'colors/headers', 'colors/rows', 'components'];
    const shipped = JSON.stringify(schema);
    expect(inherited.filter((member) => shipped.includes(`"${member}"`))).toEqual([]);
  });

  it('leaves out an internal member that a nested definition inherits', async () => {
    // `LegendOptions.position` is `@internal` and reached only through a definition, so this
    // covers the pruning of a member far from the root of the schema.
    const line = await loadStyleOptionsJsonSchema('line');
    const legend = line?.definitions?.LegendOptions;
    // The definition must be there, and be a definition of its own: an inlined or renamed legend
    // would otherwise make the check below vacuous.
    expect(legend, 'the line schema must define LegendOptions').toBeTypeOf('object');
    const members = Object.keys((legend as JsonSchema).properties ?? {});
    expect(members).toContain('enabled');
    expect(members).not.toContain('position');
  });

  it('describes each property with its documentation', async () => {
    const line = await loadStyleOptionsJsonSchema('line');
    const markers = line?.properties?.markers;
    expect(typeof markers === 'object' && markers.description).toMatch(/markers/i);
  });
});
