import { describe, expect, it } from 'vitest';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';
import { PACKAGE_NAMESPACE } from '@/infra/translation/resources';

import type { FunctionEntry } from '../types';
import { defaultFunctionCatalog } from './function-catalog';
import {
  argumentKey,
  argumentLabel,
  argumentNames,
  functionGroupLabel,
  resolveCatalog,
} from './function-catalog-translation';

// A language no shipped dictionary uses, so the test reads only what it registers here, and the
// English it falls back to.
const LANGUAGE = 'xx-TEST';
i18nextInstance.addResourceBundle(LANGUAGE, PACKAGE_NAMESPACE, {
  formulaEditor: {
    functions: {
      groups: { statistical: 'Statistik' },
      args: { numericField: 'numerisches Feld', aggregation: 'Aggregation', rankType: 'Rangtyp' },
      AVG: {
        name: 'Mittelwert',
        description: 'Berechnet den Mittelwert.',
        forms: { 1: 'Mittelwert je Gruppe.' },
      },
      DDIFF: { calculatedDimension: { description: 'Tage zwischen zwei Daten.' } },
    },
  },
});
const t = i18nextInstance.getFixedT(LANGUAGE);

const definitions = defaultFunctionCatalog.filter(({ name }) =>
  ['AVG', 'ACOS', 'DDIFF'].includes(name),
);
const find = (catalog: FunctionEntry[], name: string) =>
  catalog.find((entry) => entry.name === name);

describe('resolveCatalog', () => {
  it('reads the texts by keyword and keeps the formula as the catalogue writes it', () => {
    const avg = find(resolveCatalog(definitions, t), 'AVG');
    const definition = definitions.find((entry) => entry.name === 'AVG');

    expect(avg?.displayName).toBe('Mittelwert');
    expect(avg?.description).toBe('Berechnet den Mittelwert.');
    expect(avg?.signatures.map((form) => form.description)).toEqual([
      undefined,
      'Mittelwert je Gruppe.',
    ]);
    expect(avg?.signatures.map((form) => form.params)).toEqual(
      definition?.signatures.map((form) => form.params),
    );
    expect(avg?.example).toBe(definition?.example);
  });

  it('reads a text the language lacks in English, and leaves out one English lacks too', () => {
    const resolved = resolveCatalog(definitions, t);

    expect(find(resolved, 'DDIFF')?.displayName).toBe('Day Difference');
    expect(find(resolved, 'DDIFF')?.calculatedDimensionOverride?.description).toBe(
      'Tage zwischen zwei Daten.',
    );
    expect(find(resolved, 'ACOS')?.note).toMatch(/^ACOS takes only values from -1 to 1/);
    expect(find(resolved, 'AVG')).not.toHaveProperty('note');
  });

  it('reads English from the default dictionary', () => {
    const avg = find(resolveCatalog(definitions, i18nextInstance.getFixedT('en')), 'AVG');

    expect(avg?.displayName).toBe('Average');
    expect(avg?.description).toBe('Calculates the mean average of the given values.');
  });
});

describe('argumentKey', () => {
  it.each([
    ['decimal places', 'decimalPlaces'],
    ['group by field', 'groupByField'],
    ['R expression', 'rExpression'],
    ['aggregation', 'aggregation'],
  ])('keys %s as %s', (name, key) => {
    expect(argumentKey(name)).toBe(key);
  });
});

describe('argumentLabel', () => {
  it.each([
    ['[numeric field]', '[numerisches Feld]'],
    ['[numeric field A]', '[numerisches Feld A]'],
    ['aggregation 2', 'Aggregation 2'],
    ['"rank type"', '"Rangtyp"'],
    ['MAX([numeric field])', 'MAX([numerisches Feld])'],
    ['"ASC/DESC"', '"ASC/DESC"'],
    ['k', 'k'],
    ['decimal places', 'decimal places'],
    // A host's own catalogue may name an argument no dictionary holds.
    ['value', 'value'],
    ['[custom field A]', '[custom field A]'],
  ])('shows %s as %s', (part, label) => {
    expect(argumentLabel(part, t)).toBe(label);
  });
});

describe('argumentNames', () => {
  it('lists the names a form is translated by', () => {
    expect(
      argumentNames(
        '([numeric field A], aggregation 2, "rank type", "ASC/DESC", k, …, MAX([date field]))',
      ),
    ).toEqual(['numeric field', 'aggregation', 'rank type', 'date field']);
  });

  it("reads CASE's notation", () => {
    expect(argumentNames(' WHEN condition THEN result WHEN … ELSE result END')).toEqual([
      'condition',
      'result',
      'result',
    ]);
  });
});

describe('functionGroupLabel', () => {
  it('names a group in the language, or in English', () => {
    expect(functionGroupLabel('statistical', t)).toBe('Statistik');
    expect(functionGroupLabel('datetime', t)).toBe('Date & Time');
  });
});
