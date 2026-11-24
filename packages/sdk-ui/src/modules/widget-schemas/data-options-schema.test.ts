import Ajv from 'ajv';

import { getWidgetMetadata } from '@/domains/widgets/built-in-widgets/get-widget-metadata';
import type { WidgetKey } from '@/domains/widgets/widget-identity/widget-key';
import type {
  DataPanelInput,
  JsonSchema,
  WidgetMetadata,
} from '@/domains/widgets/widget-metadata/types';
import {
  MOCK_CUSTOM_WIDGET_METADATA,
  MOCK_CUSTOM_WIDGET_TYPE,
} from '@/modules/analytics-composer/__mocks__/mock-custom-widget-metadata';
import {
  MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
} from '@/modules/analytics-composer/__mocks__/mock-data-sources';
import { translateWidgetFromJSON } from '@/modules/analytics-composer/nlq-v3-translator/widget/translate-widget-from-json';

import { getDataOptionsJsonSchema } from './data-options-schema';
import {
  dimensionItemSchema as generatedDimensionItem,
  measureItemSchema as generatedMeasureItem,
} from './item-schemas.generated';

/** An item schema as it sits inside a composed schema: without its own envelope. */
const bodyOf = (schema: JsonSchema): JsonSchema => {
  const { $schema, definitions, ...body } = schema;
  return body;
};

const dimensionItemSchema = bodyOf(generatedDimensionItem);
const measureItemSchema = bodyOf(generatedMeasureItem);

/** The metadata of one built-in widget type; throws naming the key when there is none. */
const metadataOf = (key: string): WidgetMetadata => {
  const metadata = getWidgetMetadata().find((widget) => widget.key === key);
  if (!metadata) throw new Error(`no built-in widget metadata for '${key}'`);
  return metadata;
};

const propertyOf = (schema: JsonSchema, key: string): JsonSchema =>
  (schema.properties?.[key] ?? {}) as JsonSchema;

/** The metadata of a plugin with the given slots, for the cases no built-in type exercises. */
const pluginWith = (inputs: DataPanelInput[]): WidgetMetadata => ({
  key: 'custom:test',
  displayName: 'Test',
  abilities: metadataOf('line').abilities,
  dataPanel: { config: { inputs } },
});

/** The metadata of a plugin that declares settings of its own, under the given widget key. */
const pluginDeclaring = (key: WidgetKey, settings: JsonSchema): WidgetMetadata => ({
  ...pluginWith([]),
  key,
  dataPanel: { config: { inputs: [], settings } },
});

/** A validator over the composed schemas, which refer to the definitions the root carries. */
const ajv = new Ajv({ strict: false, allErrors: true });

describe('getDataOptionsJsonSchema', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(getWidgetMetadata().map(({ key }) => key))(
    'composes a draft-7 schema for %s that a validator compiles',
    (key) => {
      const schema = getDataOptionsJsonSchema(metadataOf(key));
      expect(schema).toMatchObject({
        $schema: 'http://json-schema.org/draft-07/schema#',
        type: 'object',
      });
      // Compiling it is the check: a dangling `$ref` fails here, where a shape assertion would
      // not notice. A name used twice does not — the later definition silently replaces the
      // earlier one and the result still compiles, which is why the namespace below has to make
      // that impossible rather than be checked for afterwards.
      expect(() => ajv.compile(schema)).not.toThrow();
    },
  );

  it('gives a dimension slot the dimension item schema, bounded by its limits', () => {
    const line = getDataOptionsJsonSchema(metadataOf('line'));
    expect(propertyOf(line, 'category')).toEqual({
      type: 'array',
      items: dimensionItemSchema,
      minItems: 1,
      maxItems: 2,
    });
    expect(propertyOf(line, 'value')).toMatchObject({ type: 'array', items: measureItemSchema });
    expect(line.required).toEqual(['category', 'value']);
  });

  it("gives a 'single' slot the item itself, not a list", () => {
    const kpi = getDataOptionsJsonSchema(metadataOf('kpi'));
    expect(propertyOf(kpi, 'value')).toEqual(measureItemSchema);
    expect(propertyOf(kpi, 'category')).toEqual(dimensionItemSchema);
  });

  it("gives an 'optional-tuple' slot a one-item list", () => {
    const areamap = getDataOptionsJsonSchema(metadataOf('areamap'));
    expect(propertyOf(areamap, 'color')).toEqual({
      type: 'array',
      items: measureItemSchema,
      minItems: 1,
      maxItems: 1,
    });
  });

  it('lets a slot that accepts both kinds take either item', () => {
    const scatter = getDataOptionsJsonSchema(metadataOf('scatter'));
    expect(propertyOf(scatter, 'x')).toEqual({
      anyOf: [dimensionItemSchema, measureItemSchema],
    });
    expect(propertyOf(scatter, 'y')).toEqual({
      anyOf: [measureItemSchema, dimensionItemSchema],
    });
  });

  it("maps the KPI's comparison slots through its own mapping, not as keys of their own", () => {
    // The KPI's `comparisonValue` slot holds the baseline of the comparison; the KPI's own data
    // options mapping puts it into the `comparison` data option, which carries the generated
    // comparison schema instead. Neither slot is a data options key.
    const kpi = getDataOptionsJsonSchema(metadataOf('kpi'));
    expect(Object.keys(kpi.properties ?? {})).not.toContain('comparisonValue');
    expect(Object.keys(kpi.properties ?? {})).not.toContain('target');
    // One branch per comparison type, each naming its own `type`.
    const branches = (propertyOf(kpi, 'comparison').anyOf ?? []) as JsonSchema[];
    expect(branches.map((branch) => propertyOf(branch, 'type').const)).toEqual([
      'previous-period',
      'delta',
      'target',
      'value',
    ]);
    expect(branches.every((branch) => branch.required?.includes('type'))).toBe(true);
  });

  it('lets a slot that accepts a constant take a number as well as an item', () => {
    // No built-in type keeps such a slot as a data options key of its own (the KPI's goes through
    // its mapping), so a plugin is what exercises it.
    const schema = getDataOptionsJsonSchema(
      pluginWith([{ name: 'goal', type: 'measure', cardinality: 'single', acceptsConstant: true }]),
    );
    expect(propertyOf(schema, 'goal')).toEqual({
      anyOf: [measureItemSchema, { type: 'number' }],
    });
  });

  it('leaves out a cross-slot rule that names no key the type holds', () => {
    // An empty `anyOf` rejects every object, so a rule the SDK cannot state is not stated.
    const schema = getDataOptionsJsonSchema({
      ...pluginWith([{ name: 'x', type: 'dimension' }]),
      dataPanel: {
        config: {
          inputs: [{ name: 'x', type: 'dimension' }],
          constraints: [{ anyOf: ['nosuchslot'] }],
        },
      },
    });
    expect(schema.allOf).toBeUndefined();
  });

  it('takes a declared setting from the settings schema', () => {
    const boxplot = getDataOptionsJsonSchema(metadataOf('boxplot'));
    expect(propertyOf(boxplot, 'boxType')).toEqual({
      enum: ['iqr', 'extremums', 'standardDeviation'],
      default: 'iqr',
    });
    expect(propertyOf(boxplot, 'outliersEnabled')).toEqual({ type: 'boolean' });
    // The settings schema requires `boxType`, so the data options do too; its `default` does not
    // make it optional.
    expect(boxplot.required).toContain('boxType');
    expect(boxplot.required).not.toContain('outliersEnabled');
    // The precomputed box plot's outliers are measure items in the chart JSON, as the translator
    // writes them — not the numeric column the props take.
    expect(propertyOf(boxplot, 'outliers')).toEqual({ type: 'array', items: measureItemSchema });
  });

  it("describes the pivot's grand totals with the translator's own schema", () => {
    const pivot = getDataOptionsJsonSchema(metadataOf('pivot'));
    expect(propertyOf(pivot, 'grandTotals')).toMatchObject({ type: 'object' });
    expect(Object.keys(propertyOf(pivot, 'grandTotals').properties ?? {})).toEqual([
      'rows',
      'columns',
    ]);
  });

  it('offers member colors exactly where a slot colors its members', () => {
    const withMemberColors = getWidgetMetadata()
      .filter(({ key }) =>
        Object.prototype.hasOwnProperty.call(
          getDataOptionsJsonSchema(metadataOf(key)).properties ?? {},
          'seriesToColorMap',
        ),
      )
      .map(({ key }) => key);
    expect(withMemberColors).toEqual([
      'line',
      'area',
      'bar',
      'column',
      'polar',
      'streamgraph',
      'pie',
      'funnel',
      'treemap',
      'sunburst',
      'sankey',
      'scatter',
      'arearange',
    ]);
  });

  it('gives a plugin slot its own items, whatever the built-in setting of that name holds', () => {
    // `comparison` and `grandTotals` are overridden for the KPI and the pivot, which declare them
    // as settings. A plugin slot that camelCases to the same key is a slot like any other.
    const schema = getDataOptionsJsonSchema(
      pluginWith([
        { name: 'comparison', type: 'dimension' },
        { name: 'grand-totals', type: 'dimension' },
      ]),
    );
    expect(propertyOf(schema, 'comparison')).toEqual({
      type: 'array',
      items: dimensionItemSchema,
    });
    expect(propertyOf(schema, 'grandTotals')).toEqual({
      type: 'array',
      items: dimensionItemSchema,
    });
    // Nor do the overridden schemas' own definitions reach the root: a type with dimension slots
    // alone embeds no measure item.
    expect(schema.definitions?.MeasureItemJSON).toBeUndefined();
  });

  it('reads no inherited member of its own tables for a slot named after one', () => {
    const schema = getDataOptionsJsonSchema(
      pluginWith([
        { name: 'constructor', type: 'dimension' },
        { name: 'toString', type: 'measure' },
      ]),
    );
    expect(propertyOf(schema, 'constructor')).toEqual({
      type: 'array',
      items: dimensionItemSchema,
    });
    expect(propertyOf(schema, 'toString')).toEqual({ type: 'array', items: measureItemSchema });
  });

  it('reads no inherited member of a settings schema for a setting named after one', () => {
    const text: JsonSchema = { type: 'string' };
    const flag: JsonSchema = { type: 'boolean' };
    const settings: JsonSchema = {
      type: 'object',
      properties: { constructor: text, toString: flag },
    };
    const schema = getDataOptionsJsonSchema({
      ...pluginWith([]),
      dataPanel: { config: { inputs: [], settings } },
    });
    expect(propertyOf(schema, 'constructor')).toEqual({ type: 'string' });
    expect(propertyOf(schema, 'toString')).toEqual({ type: 'boolean' });
  });

  it('gives a plugin setting its own schema, whatever the type that owns the name holds', () => {
    // `comparison` is overridden for the KPI, which owns the name. A plugin that declares a
    // setting of the same name declares its own schema, and that is what it gets.
    const declared: JsonSchema = { type: 'object', properties: { ratio: { type: 'number' } } };
    const schema = getDataOptionsJsonSchema(
      pluginDeclaring('custom:test', {
        type: 'object',
        properties: { comparison: declared },
      }),
    );
    expect(propertyOf(schema, 'comparison')).toEqual(declared);
    // `'previous-period'` is a branch of the KPI comparison alone, and the schema it carries
    // embeds a measure item; neither reaches a plugin.
    expect(JSON.stringify(propertyOf(schema, 'comparison'))).not.toContain('previous-period');
    expect(schema.definitions).toBeUndefined();
  });

  it('reads no inherited member of the override table for a plugin key named after one', () => {
    // A widget key is a plugin's own string, so the lookup by widget key is guarded too.
    const declared: JsonSchema = { type: 'boolean' };
    const schema = getDataOptionsJsonSchema(
      pluginDeclaring('custom:constructor', {
        type: 'object',
        properties: { grandTotals: declared },
      }),
    );
    expect(propertyOf(schema, 'grandTotals')).toEqual(declared);
    expect(schema.definitions).toBeUndefined();
  });

  it('keeps the overrides of the types that own them', () => {
    // The guards above must not have disabled the two entries they protect.
    const comparison = propertyOf(getDataOptionsJsonSchema(metadataOf('kpi')), 'comparison');
    expect(comparison.anyOf).toHaveLength(4);
    const grandTotals = propertyOf(getDataOptionsJsonSchema(metadataOf('pivot')), 'grandTotals');
    expect(Object.keys(grandTotals.properties ?? {})).toEqual(['rows', 'columns']);
  });

  it('keeps a boolean setting schema as the type declared it', () => {
    // In draft 7 `false` rejects every value and `true` accepts every one. Reading them as `{}`
    // would turn the first into the second.
    const schema = getDataOptionsJsonSchema(
      pluginDeclaring('custom:test', {
        type: 'object',
        properties: { blocked: false, anything: true },
      }),
    );
    expect(schema.properties?.blocked).toBe(false);
    expect(schema.properties?.anything).toBe(true);
    const validate = ajv.compile(schema);
    expect(validate({ blocked: 123 })).toBe(false);
    expect(validate({ anything: 123 })).toBe(true);
  });

  it('ignores a declared setting that is not a schema at all', () => {
    // A plugin's metadata is runtime data: `null` is not a schema, though `typeof` calls it one.
    const settings: JsonSchema = JSON.parse(
      '{"type":"object","properties":{"broken":null,"mode":{"type":"string"}}}',
    );
    const schema = getDataOptionsJsonSchema(pluginDeclaring('custom:test', settings));
    expect(schema.properties?.broken).toEqual({});
    expect(schema.properties?.mode).toEqual({ type: 'string' });
    expect(() => ajv.compile(schema)).not.toThrow();
  });

  it("carries the definitions a type's own settings declare, under their own namespace", () => {
    // A declared schema may refer to a definition of its own. The target has to reach the root,
    // and under a name no generated definition can take, or the reference does not resolve.
    const settings: JsonSchema = {
      type: 'object',
      definitions: {
        Mode: { enum: ['fast', 'slow'] },
        Modes: { type: 'array', items: { $ref: '#/definitions/Mode' } },
      },
      properties: { mode: { $ref: '#/definitions/Mode' }, modes: { $ref: '#/definitions/Modes' } },
    };
    const schema = getDataOptionsJsonSchema(pluginDeclaring('custom:test', settings));
    expect(schema.properties?.mode).toEqual({ $ref: '#/definitions/Declared_Mode' });
    expect(schema.definitions).toEqual({
      Declared_Mode: { enum: ['fast', 'slow'] },
      // A reference inside a declared definition is rewritten as well.
      Declared_Modes: { type: 'array', items: { $ref: '#/definitions/Declared_Mode' } },
    });
    const validate = ajv.compile(schema);
    expect(validate({ mode: 'fast', modes: ['slow'] })).toBe(true);
    expect(validate({ mode: 'sideways' })).toBe(false);
    // The caller's metadata keeps its own names.
    expect(Object.keys(settings.definitions ?? {})).toEqual(['Mode', 'Modes']);
    expect(settings.properties?.mode).toEqual({ $ref: '#/definitions/Mode' });
  });

  it('leaves a value that merely looks like a reference as the type declared it', () => {
    // `const` and `enum` hold values, not schemas: draft 7 compares them literally, so a value
    // shaped like a reference is data and rewriting it would reject the value it permits.
    const settings: JsonSchema = {
      type: 'object',
      definitions: { Mode: { type: 'string' } },
      properties: {
        pinned: { const: { $ref: '#/definitions/Mode' } },
        mode: { $ref: '#/definitions/Mode' },
      },
    };
    const schema = getDataOptionsJsonSchema(pluginDeclaring('custom:test', settings));

    expect(schema.properties?.pinned).toEqual({ const: { $ref: '#/definitions/Mode' } });
    // The reference in schema position is still namespaced.
    expect(schema.properties?.mode).toEqual({ $ref: '#/definitions/Declared_Mode' });
    const validate = ajv.compile(schema);
    expect(validate({ pinned: { $ref: '#/definitions/Mode' }, mode: 'fast' })).toBe(true);
  });

  it('generates no definition a declared one could replace', () => {
    // The declared definitions are seeded first and the generated ones merged over them, so a
    // shared name would silently drop one of the two and still compile. The `Declared_` namespace
    // is what makes that impossible, and it only holds while no generated name carries it: the
    // generated names are our own TypeScript type names, so this is ours to keep true.
    const generated = getWidgetMetadata().flatMap(({ key }) =>
      Object.keys(getDataOptionsJsonSchema(metadataOf(key)).definitions ?? {}),
    );

    expect(generated.length).toBeGreaterThan(0);
    expect(generated.filter((name) => name.startsWith('Declared_'))).toEqual([]);
  });

  it('rewrites a nested member whose name happens to be a keyword', () => {
    // The names under `properties` are the type's own, not keywords: a member called `default`
    // holds a schema like any other, and its reference has to move with the rest. It has to be
    // nested to bite — the schema of a setting is read by its key, so the key is never a keyword.
    const settings: JsonSchema = {
      type: 'object',
      definitions: { Mode: { type: 'string' } },
      properties: {
        layout: { type: 'object', properties: { default: { $ref: '#/definitions/Mode' } } },
      },
    };
    const schema = getDataOptionsJsonSchema(pluginDeclaring('custom:test', settings));

    expect(schema.properties?.layout).toMatchObject({
      properties: { default: { $ref: '#/definitions/Declared_Mode' } },
    });
    expect(ajv.compile(schema)({ layout: { default: 'fast' } })).toBe(true);
  });

  it('keeps a fragment-only identifier in the document it names a place in', () => {
    // `$id: '#layout'` names a place in the same document; it does not change the base URI, so
    // the reference inside it still resolves against the composed root.
    const settings: JsonSchema = {
      type: 'object',
      definitions: { Mode: { enum: ['fixed'] } },
      properties: {
        layout: { $id: '#layout', properties: { mode: { $ref: '#/definitions/Mode' } } },
      },
    };
    const schema = getDataOptionsJsonSchema(pluginDeclaring('custom:test', settings));

    expect(schema.properties?.layout).toMatchObject({
      properties: { mode: { $ref: '#/definitions/Declared_Mode' } },
    });
    expect(ajv.compile(schema)({ layout: { mode: 'fixed' } })).toBe(true);
  });

  it('leaves a declared sub-schema that opens a reference scope of its own alone', () => {
    // A nested `$id` resolves its own local references; its definitions never reach the composed
    // root, so namespacing a reference inside it would point it at a definition that is not there.
    const settings: JsonSchema = {
      type: 'object',
      properties: {
        layout: {
          $id: 'https://example.test/layout',
          definitions: { Mode: { enum: ['fixed'] } },
          properties: { mode: { $ref: '#/definitions/Mode' } },
        },
      },
    };
    const schema = getDataOptionsJsonSchema(pluginDeclaring('custom:test', settings));

    expect(schema.properties?.layout).toEqual(settings.properties?.layout);
    expect(ajv.compile(schema)({ layout: { mode: 'fixed' } })).toBe(true);
  });

  it("leaves the caller's own metadata as it found it", () => {
    // The returned schema is deeply frozen. A declared setting schema that reached it by
    // reference would freeze the host's metadata along with it.
    const declared: JsonSchema = { type: 'object', properties: { mode: { enum: ['a', 'b'] } } };
    const settings: JsonSchema = { type: 'object', properties: { layout: declared } };
    const schema = getDataOptionsJsonSchema({
      ...pluginWith([]),
      dataPanel: { config: { inputs: [], settings } },
    });
    expect(propertyOf(schema, 'layout')).toEqual(declared);
    expect(Object.isFrozen(declared)).toBe(false);
    expect(Object.isFrozen(declared.properties?.mode)).toBe(false);
  });

  it('turns a cross-slot rule into a requirement on the keys it names', () => {
    const constrained: WidgetMetadata = {
      ...pluginWith([
        { name: 'x', type: 'dimension' },
        { name: 'y', type: 'measure' },
      ]),
      dataPanel: {
        config: {
          inputs: [
            { name: 'x', type: 'dimension' },
            { name: 'y', type: 'measure' },
          ],
          constraints: [{ anyOf: ['x', 'y'] }],
        },
      },
    };
    // A list key that is there but empty fills no slot, so each branch asks for an item too.
    expect(getDataOptionsJsonSchema(constrained).allOf).toEqual([
      {
        anyOf: [
          { required: ['x'], properties: { x: { minItems: 1 } } },
          { required: ['y'], properties: { y: { minItems: 1 } } },
        ],
      },
    ]);
    const validate = ajv.compile(getDataOptionsJsonSchema(constrained));
    expect(validate({ x: [], y: [] })).toBe(false);
  });

  it("states a rule over 'single' keys by their presence, which is their content", () => {
    // The scatter chart's `x` and `y` hold one item each, so being there is holding it.
    expect(getDataOptionsJsonSchema(metadataOf('scatter')).allOf).toEqual([
      { anyOf: [{ required: ['x'] }, { required: ['y'] }] },
    ]);
  });

  it("states the indicator's rule over its list keys", () => {
    // The indicator needs one of its four values; each of them is an optional list.
    expect(getDataOptionsJsonSchema(metadataOf('indicator')).allOf).toEqual([
      {
        anyOf: [
          { required: ['value'], properties: { value: { minItems: 1 } } },
          { required: ['secondary'], properties: { secondary: { minItems: 1 } } },
          { required: ['min'], properties: { min: { minItems: 1 } } },
          { required: ['max'], properties: { max: { minItems: 1 } } },
        ],
      },
    ]);
  });

  it('gives a type without a data panel a schema with no properties', () => {
    expect(getDataOptionsJsonSchema(metadataOf('text')).properties).toEqual({});
  });
});

describe('getDataOptionsJsonSchema — a plugin widget type', () => {
  const schema = getDataOptionsJsonSchema(MOCK_CUSTOM_WIDGET_METADATA);

  it("describes the plugin's declared slots, its required slot and its cross-slot rule", () => {
    expect(Object.keys(schema.properties ?? {})).toEqual(['category', 'breakBy', 'value']);
    expect(propertyOf(schema, 'category')).toEqual({
      type: 'array',
      items: dimensionItemSchema,
      minItems: 1,
    });
    expect(propertyOf(schema, 'value')).toEqual({ type: 'array', items: measureItemSchema });
    expect(schema.required).toEqual(['category']);
    expect(schema.allOf).toEqual([
      {
        anyOf: [
          { required: ['category'], properties: { category: { minItems: 1 } } },
          { required: ['breakBy'], properties: { breakBy: { minItems: 1 } } },
        ],
      },
    ]);
  });

  it('accepts the JSON the translator accepts for the same fixture, and rejects what it rejects', () => {
    const validate = ajv.compile(schema);
    const valid = {
      category: ['DM.Commerce.Date.Years'],
      value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }],
    };
    const withoutRequired = { value: valid.value };
    expect(validate(valid)).toBe(true);
    expect(validate(withoutRequired)).toBe(false);

    // The same two JSONs through the translator, with the same metadata as the view: the schema
    // and the translator answer alike, so both are asked, not the accepted one alone.
    const translate = (dataOptions: Record<string, unknown>) =>
      translateWidgetFromJSON(
        {
          data: {
            widgetType: 'custom',
            id: 'w-plugin',
            customWidgetType: MOCK_CUSTOM_WIDGET_TYPE,
            dataOptions,
          },
          context: {
            dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
            tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
          },
        },
        { widgetMetadata: [MOCK_CUSTOM_WIDGET_METADATA] },
      );
    expect(translate(valid).success).toBe(true);
    const rejected = translate(withoutRequired);
    expect(rejected.success).toBe(false);
    if (rejected.success) return;
    expect(rejected.errors[0].path).toBe('dataOptions.category');
  });
});
