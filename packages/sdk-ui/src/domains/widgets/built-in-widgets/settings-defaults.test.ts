import { settingDefaultsOf, settingsOf } from '../widget-metadata/settings';
import type { JsonSchema, WidgetMetadata } from '../widget-metadata/types';
import { BUILT_IN_WIDGETS, TABBER_WIDGET } from './index';

/**
 * Every widget type the SDK ships a manifest for: the built-in types and the tabber beside them.
 */
const MANIFESTS: readonly WidgetMetadata[] = [...Object.values(BUILT_IN_WIDGETS), TABBER_WIDGET];

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The keywords this validator understands; an unknown one fails the test instead of passing it. */
const SUPPORTED_KEYWORDS = ['type', 'properties', 'required', 'enum', 'default'] as const;

/**
 * Checks a value against a settings schema, as far as the keywords the manifests use go:
 * `enum`, `type: 'boolean'` and `type: 'object'` with `properties` and `required`.
 *
 * @param schema - The schema to check against.
 * @param value - The value to check.
 * @param path - Path of the value inside the settings, for the failure message.
 * @returns The reasons the value does not match; empty when it matches.
 */
const validate = (schema: JsonSchema, value: unknown, path: string): readonly string[] => {
  const unsupported = Object.keys(schema).filter(
    (keyword) => !SUPPORTED_KEYWORDS.some((supported) => supported === keyword),
  );
  if (unsupported.length > 0) {
    return [`${path}: schema keyword(s) this test cannot check: ${unsupported.join(', ')}`];
  }
  if (Array.isArray(schema.enum)) {
    return schema.enum.some((option) => option === value)
      ? []
      : [`${path}: ${JSON.stringify(value)} is not in enum`];
  }
  if (schema.type === 'boolean') {
    return typeof value === 'boolean' ? [] : [`${path}: ${JSON.stringify(value)} is not a boolean`];
  }
  if (schema.type === 'object') {
    if (!isObject(value)) return [`${path}: ${JSON.stringify(value)} is not an object`];
    const properties = isObject(schema.properties) ? schema.properties : {};
    const required = Array.isArray(schema.required) ? schema.required : [];
    return [
      ...required
        .filter((name) => !(String(name) in value))
        .map((name) => `${path}.${String(name)}: required, but missing`),
      ...Object.entries(value).flatMap(([name, fieldValue]) => {
        const property = properties[name];
        return isObject(property) ? validate(property, fieldValue, `${path}.${name}`) : [];
      }),
    ];
  }
  return [`${path}: schema declares no enum and no supported type`];
};

/** Each manifest that declares settings, with its schema: the pairs `describe.each` runs over. */
const WITH_SETTINGS = MANIFESTS.flatMap((manifest) => {
  const schema = manifest.dataPanel?.config?.settings;
  return schema ? [[manifest.key, schema] as const] : [];
});

describe('settings defaults of the built-in manifests', () => {
  it('covers every manifest that declares settings', () => {
    expect(WITH_SETTINGS.map(([key]) => key)).toEqual(['kpi', 'boxplot', 'pivot']);
  });

  it('marks exactly the settings a widget cannot be built without as required', () => {
    const required = WITH_SETTINGS.flatMap(([key, schema]) =>
      settingsOf(schema)
        .filter((setting) => setting.required)
        .map(({ path }) => `${key}.${path}`),
    );

    // The boxplot computes its box metrics per box type, so it has no data options without one.
    // Every other setting is optional in its type's data options, so none of them is required.
    expect(required).toEqual(['boxplot.boxType']);
  });

  describe.each(WITH_SETTINGS)('%s', (_key, schema) => {
    it('declares a default for every required setting', () => {
      const withoutDefault = settingsOf(schema)
        .filter((setting) => setting.required && setting.schema.default === undefined)
        .map(({ path }) => path);

      expect(withoutDefault).toEqual([]);
    });

    it('declares only defaults that its own schema accepts', () => {
      const reasons = settingsOf(schema)
        .filter((setting) => setting.schema.default !== undefined)
        .flatMap((setting) => validate(setting.schema, setting.schema.default, setting.path));

      expect(reasons).toEqual([]);
    });

    it('accepts the settings built from its defaults', () => {
      expect(validate(schema, settingDefaultsOf(schema), 'settings')).toEqual([]);
    });
  });
});
