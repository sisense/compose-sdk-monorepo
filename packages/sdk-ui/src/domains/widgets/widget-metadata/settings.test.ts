import { settingDefaultsOf, settingsOf } from './settings';
import type { JsonSchema } from './types';

/** A settings schema with a nested object, as the KPI's comparison and the pivot's totals have. */
const NESTED: JsonSchema = {
  type: 'object',
  properties: {
    a: {
      type: 'object',
      properties: {
        b: { type: 'boolean', default: true },
        c: { type: 'boolean' },
      },
      required: ['b'],
    },
    d: { enum: ['one', 'two'] },
  },
};

describe('settingsOf', () => {
  it('lists every setting at any depth, each parent before its own settings', () => {
    expect(settingsOf(NESTED).map(({ path, required }) => [path, required])).toEqual([
      ['a', false],
      ['a.b', true],
      ['a.c', false],
      ['d', false],
    ]);
  });

  it('has no settings without a schema or without properties', () => {
    expect(settingsOf(undefined)).toEqual([]);
    expect(settingsOf({ type: 'object' })).toEqual([]);
  });
});

describe('settingDefaultsOf', () => {
  it('builds the nested defaults, leaving out the settings that declare none', () => {
    expect(settingDefaultsOf(NESTED)).toEqual({ a: { b: true } });
  });

  it('leaves out a nested object whose settings declare no default', () => {
    expect(
      settingDefaultsOf({
        type: 'object',
        properties: { a: { type: 'object', properties: { b: { type: 'boolean' } } } },
      }),
    ).toEqual({});
  });

  it('has no defaults without a schema', () => {
    expect(settingDefaultsOf(undefined)).toEqual({});
  });
});
