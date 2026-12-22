import Ajv from 'ajv';

import { getWidgetMetadata } from '@/domains/widgets/built-in-widgets/get-widget-metadata';
import type { JsonSchema, WidgetMetadata } from '@/domains/widgets/widget-metadata/types';

import { getDataOptionsJsonSchema } from './data-options-schema';
import { type DataOptionsItemKind, getDataOptionsItemJsonSchema } from './item-schemas';
import { dimensionItemSchema, measureItemSchema } from './item-schemas.generated';

/** An item schema as it sits inside a composed schema: without its own envelope. */
const bodyOf = (schema: JsonSchema): JsonSchema => {
  const { $schema, definitions, ...body } = schema;
  return body;
};

/** The metadata of one built-in widget type; throws naming the key when there is none. */
const metadataOf = (key: string): WidgetMetadata => {
  const metadata = getWidgetMetadata().find((widget) => widget.key === key);
  if (!metadata) throw new Error(`no built-in widget metadata for '${key}'`);
  return metadata;
};

const propertyOf = (schema: JsonSchema, key: string): JsonSchema =>
  (schema.properties?.[key] ?? {}) as JsonSchema;

describe('getDataOptionsItemJsonSchema', () => {
  it.each([
    ['dimension', dimensionItemSchema],
    ['measure', measureItemSchema],
  ] as const)('serves the generated %s item schema', (kind, generated) => {
    expect(getDataOptionsItemJsonSchema(kind)).toEqual(generated);
  });

  it.each(['dimension', 'measure'] as const)('serves a standalone draft-7 %s schema', (kind) => {
    const schema = getDataOptionsItemJsonSchema(kind);
    expect(schema.$schema).toBe('http://json-schema.org/draft-07/schema#');
    expect(Object.keys(schema.definitions ?? {}).length).toBeGreaterThan(0);
    // Compiling it on its own is the check that the envelope carries every definition it refers
    // to: a dangling `$ref` fails here, where a shape assertion would not notice.
    expect(() => new Ajv({ strict: false, allErrors: true }).compile(schema)).not.toThrow();
  });

  it.each(['dimension', 'measure'] as const)('serves the same frozen %s object twice', (kind) => {
    const schema = getDataOptionsItemJsonSchema(kind);
    expect(schema).toBe(getDataOptionsItemJsonSchema(kind));
    expect(Object.isFrozen(schema)).toBe(true);
    expect(Object.isFrozen(schema.definitions)).toBe(true);
  });

  // A JavaScript host is not bound by `DataOptionsItemKind`. Without an own-key guard these names
  // reach `Object.prototype` (and `Object`) through the map, and the accessor would freeze them,
  // breaking every later object literal in the runtime — hence the cast and the explicit check
  // that the prototype is still extensible afterwards.
  it.each(['__proto__', 'constructor', 'toString', 'unknown'])(
    'rejects %s instead of serving an inherited member',
    (kind) => {
      expect(() => getDataOptionsItemJsonSchema(kind as unknown as DataOptionsItemKind)).toThrow(
        new TypeError(
          `Unknown data options item kind '${kind}': expected 'dimension' or 'measure'.`,
        ),
      );
      expect(Object.isFrozen(Object.prototype)).toBe(false);
    },
  );

  // The drift check: the exported schema and the one a composed data options schema embeds are the
  // same constant, so a host that edits one item validates it against exactly what
  // `getDataOptionsJsonSchema` would have accepted in a slot of that kind alone. A slot that also
  // accepts the other kind, or a constant, composes an `anyOf` around it and accepts more; both
  // KPI slots here accept one kind.
  it('serves the item schema a composed data options schema embeds', () => {
    const kpi = getDataOptionsJsonSchema(metadataOf('kpi'));
    expect(propertyOf(kpi, 'category')).toEqual(bodyOf(getDataOptionsItemJsonSchema('dimension')));
    expect(propertyOf(kpi, 'value')).toEqual(bodyOf(getDataOptionsItemJsonSchema('measure')));
  });
});
