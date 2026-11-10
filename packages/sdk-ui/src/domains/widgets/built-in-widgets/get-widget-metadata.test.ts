import isUndefined from 'lodash-es/isUndefined';
import omit from 'lodash-es/omit';
import omitBy from 'lodash-es/omitBy';
import { expectTypeOf } from 'vitest';

import type { BuiltInWidgetKey } from '../widget-identity/types';
import type { BuiltInWidget } from '../widget-metadata/built-in-widget';
import {
  BEHAVIOR_FIELDS,
  type WidgetBehavior,
  type WidgetMetadata,
} from '../widget-metadata/types';
import { getWidgetMetadata } from './get-widget-metadata';
import { BUILT_IN_WIDGETS } from './index';

const isObject = (value: unknown): value is object => value !== null && typeof value === 'object';

/** The paths of the value and of every value nested in its objects and arrays, with the values. */
const entriesDeep = (value: unknown, path: string): (readonly [string, unknown])[] => [
  [path, value],
  ...(isObject(value)
    ? Object.entries(value).flatMap(([field, fieldValue]) =>
        entriesDeep(fieldValue, `${path}.${field}`),
      )
    : []),
];

const pathsWhere = (value: unknown, predicate: (nested: unknown) => boolean): string[] =>
  entriesDeep(value, 'metadata')
    .filter(([, nested]) => predicate(nested))
    .map(([path]) => path);

const manifestOf = (key: BuiltInWidgetKey): BuiltInWidget => BUILT_IN_WIDGETS[key];

describe('getWidgetMetadata', () => {
  const metadata = getWidgetMetadata();

  it('lists one entry per built-in widget key, in BUILT_IN_WIDGETS order', () => {
    expect(metadata.map(({ key }) => key)).toStrictEqual(Object.keys(BUILT_IN_WIDGETS));
    expectTypeOf(metadata).toEqualTypeOf<readonly WidgetMetadata<BuiltInWidgetKey>[]>();
  });

  it('returns the same array on every call', () => {
    expect(getWidgetMetadata()).toBe(metadata);
  });

  it('holds only frozen plain data: no functions and no undefined values', () => {
    expect(pathsWhere(metadata, (value) => typeof value === 'function')).toStrictEqual([]);
    expect(pathsWhere(metadata, (value) => value === undefined)).toStrictEqual([]);
    expect(
      pathsWhere(metadata, (value) => isObject(value) && !Object.isFrozen(value)),
    ).toStrictEqual([]);
    // The walk reaches the nested lists (interactions, slots), not only the top-level array.
    expect(pathsWhere(metadata, Array.isArray).length).toBeGreaterThan(metadata.length);
  });

  it('survives a JSON round trip unchanged', () => {
    expect(JSON.parse(JSON.stringify(metadata))).toStrictEqual(metadata);
  });

  it('rejects writes', () => {
    const [first] = metadata;
    expect(() => {
      Object.assign(first.abilities, { highlights: true });
    }).toThrow(TypeError);
  });

  it('equals the metadata part of each manifest: every field except the behaviour', () => {
    metadata.forEach((entry) => {
      const manifest = manifestOf(entry.key);
      BEHAVIOR_FIELDS.forEach((field) => {
        expect(entry).not.toHaveProperty(field);
      });
      expect(entry).toStrictEqual(omit(omitBy(manifest, isUndefined), BEHAVIOR_FIELDS));
    });
  });

  it('omits the data options mappings that manifests declare and keeps their data panels', () => {
    const mapped = metadata.filter(({ key }) => manifestOf(key).dataOptionsMapping !== undefined);
    // At least one manifest declares a mapping, so the omission is exercised.
    expect(mapped.length).toBeGreaterThan(0);
    mapped.forEach((entry) => {
      expect(entry).not.toHaveProperty('dataOptionsMapping');
      expect(entry.dataPanel).toStrictEqual(omitBy(manifestOf(entry.key).dataPanel, isUndefined));
    });
  });

  it('leaves out the manifest fields that are set to undefined', () => {
    const withUndefined = metadata.filter(({ key }) =>
      Object.values(manifestOf(key)).includes(undefined),
    );
    // At least one manifest sets a field to undefined (a type without a dashboard widget type).
    expect(withUndefined.length).toBeGreaterThan(0);
    withUndefined.forEach((entry) => {
      const undefinedFields = Object.entries(manifestOf(entry.key))
        .filter(([, value]) => value === undefined)
        .map(([field]) => field);
      undefinedFields.forEach((field) => expect(entry).not.toHaveProperty(field));
    });
  });

  it('never freezes the manifests, whose parts are shared with the renderer', () => {
    expect(metadata.filter(({ key }) => Object.isFrozen(manifestOf(key)))).toStrictEqual([]);
    expect(
      metadata.filter(({ key, abilities }) => abilities === manifestOf(key).abilities),
    ).toStrictEqual([]);
    expect(
      metadata.filter(({ key }) => {
        const defaults = manifestOf(key).styleOptions?.defaults;
        return defaults !== undefined && Object.isFrozen(defaults);
      }),
    ).toStrictEqual([]);
  });

  it('takes the metadata part of every manifest as WidgetMetadata<BuiltInWidgetKey>', () => {
    expect(Object.keys(BUILT_IN_WIDGETS)).toHaveLength(metadata.length);
    // A manifest is metadata plus behaviour: neither the manifest type nor any one manifest has a
    // field outside the two, so the export copies nothing else.
    type Extra<T> = T extends unknown
      ? Exclude<keyof T, keyof WidgetMetadata | keyof WidgetBehavior>
      : never;
    expectTypeOf<Extra<BuiltInWidget>>().toEqualTypeOf<never>();
    expectTypeOf<Extra<(typeof BUILT_IN_WIDGETS)[BuiltInWidgetKey]>>().toEqualTypeOf<never>();
    expectTypeOf<
      Omit<(typeof BUILT_IN_WIDGETS)[BuiltInWidgetKey], keyof WidgetBehavior>
    >().toMatchTypeOf<WidgetMetadata<BuiltInWidgetKey>>();
  });
});
