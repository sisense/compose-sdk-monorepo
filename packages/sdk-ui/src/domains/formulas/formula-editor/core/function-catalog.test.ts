import { describe, expect, it } from 'vitest';

import type { FormulaColumn, FunctionEntry } from '../types';
import {
  callArguments,
  callForm,
  defaultFunctionCatalog as catalog,
  exampleValues,
  filterCatalogForOutputType,
  formatSignature,
  formExample,
  FUNCTION_GROUP_ORDER,
  parseParams,
  pickForm,
  searchCatalog,
  splitParams,
} from './function-catalog';

const byGroup = (group: string) => catalog.filter((entry) => entry.group === group);
const find = (name: string) => {
  const entry = catalog.find((candidate) => candidate.name === name);
  if (!entry) throw new Error(`no catalogue entry named ${name}`);
  return entry;
};

describe('the catalogue', () => {
  it('is Fusion’s own — 118 functions in 5 groups', () => {
    expect(catalog).toHaveLength(118);
    expect(FUNCTION_GROUP_ORDER).toEqual(['statistical', 'text', 'math', 'datetime', 'other']);
    expect(byGroup('statistical')).toHaveLength(27);
    expect(byGroup('text')).toHaveLength(11);
    expect(byGroup('math')).toHaveLength(22);
    expect(byGroup('datetime')).toHaveLength(50);
    expect(byGroup('other')).toHaveLength(8);
  });

  it('gives every function an example, so the hover never makes one up', () => {
    expect(catalog.filter((entry) => !entry.example).map((entry) => entry.name)).toEqual([]);
  });

  it('gives every form of a function with several an example, so each page of its card has one', () => {
    const missing = catalog
      .filter((entry) => entry.signatures.length > 1)
      .flatMap((entry) =>
        entry.signatures.flatMap((_, form) =>
          formExample(entry, form) ? [] : [`${entry.name} form ${form + 1}`],
        ),
      );
    expect(missing).toEqual([]);
    // The date form shows a date, not the function's own example, which another form calls.
    const min = find('MIN');
    expect(min.signatures.map((_, form) => formExample(min, form))).toEqual([
      'MIN([Revenue])',
      'MIN([Date])',
      'MIN([Brand], SUM([Revenue]))',
    ]);
  });

  it('keeps the keyword apart from the name the list reads', () => {
    expect(find('Avg').displayName).toBe('Average');
    expect(find('DupCount').displayName).toBe('Count All');
    expect(find('Sqrt').displayName).toBe('Square root');
  });

  it('keeps the source’s own oddities rather than tidying them', () => {
    // Same shape, same use, two groups — the board flags it, the source says so.
    expect(find('Sum').group).toBe('math');
    expect(find('Avg').group).toBe('statistical');
    // And the names say the opposite of what these two do.
    expect(find('Count').description).toContain('unique');
    expect(find('DupCount').description).toContain('including duplicates');
  });

  it('carries every form a function takes', () => {
    const min = find('MIN');
    expect(min.signatures).toHaveLength(3);
    expect(min.signatures.map((s) => s.description)).toEqual([
      'Returns the minimum value among the given values.',
      'Returns the earliest date among the given dates.',
      'Returns the minimal aggregation value from all aggregated group-by members.',
    ]);
  });

  it('marks what Fusion offers on a Live model, and what only with the new translation', () => {
    expect(find('CORREL').live).toBe(false);
    expect(find('MEDIAN').live).toBe('newTranslation');
    expect(find('Sum').live).toBeUndefined();
    expect(catalog.filter((entry) => entry.live === false)).toHaveLength(18);
    expect(catalog.filter((entry) => entry.live === 'newTranslation')).toHaveLength(16);
  });

  it('marks the functions that mean nothing outside a scope', () => {
    expect(catalog.filter((entry) => entry.scopeOnly).map((entry) => entry.name)).toEqual([
      'Next',
      'Now',
      'Prev',
    ]);
    // The flag replaces the sentence it was read from.
    expect(find('Prev').description).not.toContain('Scope function only');
  });
});

describe('filterCatalogForOutputType', () => {
  it('drops Text and the calc-dim-only entries from a measure formula', () => {
    const measure = filterCatalogForOutputType(catalog, 'measure');
    expect(measure).toHaveLength(91);
    expect(measure.some((entry) => entry.group === 'text')).toBe(false);
    expect(measure.some((entry) => entry.name === 'CurrentDate')).toBe(false);
    expect(measure.some((entry) => entry.name === 'AddYears')).toBe(false);
    expect(measure.some((entry) => entry.name === 'Sum')).toBe(true);
  });

  it('leaves a calculated dimension the 35 Fusion offers there', () => {
    const calcDim = filterCatalogForOutputType(catalog, 'calculatedDimension');
    expect(calcDim).toHaveLength(35);
    expect([...new Set(calcDim.map((entry) => entry.group))].sort()).toEqual([
      'datetime',
      'math',
      'other',
      'text',
    ]);
  });

  it('keeps an example on every function and form of a calculated dimension, wording and all', () => {
    const missing = filterCatalogForOutputType(catalog, 'calculatedDimension').flatMap((entry) => [
      ...(entry.example ? [] : [entry.name]),
      ...(entry.signatures.length > 1
        ? entry.signatures.flatMap((_, form) =>
            formExample(entry, form) ? [] : [`${entry.name} form ${form + 1}`],
          )
        : []),
    ]);
    expect(missing).toEqual([]);
  });

  it('words a function for calculated dimensions where Fusion does', () => {
    const calcDim = filterCatalogForOutputType(catalog, 'calculatedDimension');
    const measure = filterCatalogForOutputType(catalog, 'measure');
    const inMode = (entries: typeof catalog, name: string) =>
      entries.find((entry) => entry.name === name);

    expect(inMode(calcDim, 'IF')?.signatures[0].params).toBe(
      '( <condition>, <expression 1>, <expression 2> )',
    );
    expect(inMode(calcDim, 'IF')?.example).toBe("IF([Revenue] > 1000, 'High', 'Low')");
    expect(inMode(measure, 'IF')?.signatures[0].params).toBe(
      '( <condition>, <numeric expression 1>, <numeric expression 2> )',
    );
    expect(inMode(calcDim, 'ABS')?.example).toBe('ABS([Revenue] - [Cost])');
    expect(inMode(calcDim, 'IF')).not.toHaveProperty('calculatedDimensionOverride');
  });

  it('writes CASE bare, as a keyword and not a call, in both formula modes', () => {
    const calcDim = filterCatalogForOutputType(catalog, 'calculatedDimension');
    const measure = filterCatalogForOutputType(catalog, 'measure');
    const inMode = (entries: typeof catalog, name: string) =>
      entries.find((entry) => entry.name === name);

    // `CASE(WHEN … END)` does not parse.
    expect(inMode(calcDim, 'CASE')?.insertAsIs).toBe(true);
    expect(inMode(measure, 'CASE')?.insertAsIs).toBe(true);
    expect(inMode(measure, 'CASE')?.signatures[0].params.startsWith(' WHEN')).toBe(true);
    expect(inMode(calcDim, 'CASE')?.signatures[0].params.startsWith(' WHEN')).toBe(true);
    expect(inMode(measure, 'CASE')?.example).toBe(
      'CASE WHEN SUM([Revenue]) < 1000 THEN 1 WHEN SUM([Revenue]) < 10000 THEN 2 ELSE 3 END',
    );
    expect(inMode(calcDim, 'CASE')?.example).toBe(
      "CASE WHEN [Quantity] < 2 THEN 'Single' WHEN [Quantity] < 5 THEN 'Few' ELSE 'Many' END",
    );
  });
});

describe('formExample', () => {
  it('finds the call of its own name in an example, not one inside a longer name', () => {
    const entry: FunctionEntry = {
      ...find('Sum'),
      signatures: [
        { params: '( <numeric value> )' },
        { params: '( <numeric value>, <dimension> )' },
      ],
      example: 'YTDSum([Revenue]) + Sum([Cost], [Brand])',
    };

    // The Sum call passes two arguments: the second form's example, not the first's.
    expect(formExample(entry, 1)).toBe(entry.example);
    expect(formExample(entry, 0)).toBeUndefined();
  });
});

describe('searchCatalog', () => {
  it('finds a row by the keyword its name hides', () => {
    const hits = searchCatalog(catalog, 'avg');
    expect(hits.map((entry) => entry.displayName)).toContain('Average');
  });

  it('finds a whole group by its name', () => {
    expect(searchCatalog(catalog, 'text')).toEqual(byGroup('text'));
  });

  it('matches the display name too', () => {
    expect(searchCatalog(catalog, 'square root').map((entry) => entry.name)).toEqual(['Sqrt']);
  });

  it('returns everything for an empty query', () => {
    expect(searchCatalog(catalog, '  ')).toHaveLength(118);
  });
});

describe('parseParams', () => {
  it('reads required and optional arguments off the notation', () => {
    expect(parseParams('( <aggregation>, [ASC/DESC], [Rank Type] )')).toEqual([
      { name: 'aggregation', optional: false },
      { name: 'ASC/DESC', optional: true },
      { name: 'Rank Type', optional: true },
    ]);
  });

  it('reads an optional trailing argument', () => {
    expect(
      parseParams('( <Expression>, <numeric value index>, [<numeric value length>] )'),
    ).toEqual([
      { name: 'Expression', optional: false },
      { name: 'numeric value index', optional: false },
      { name: 'numeric value length', optional: true },
    ]);
  });

  it('reads a call with no arguments', () => {
    expect(parseParams('()')).toEqual([]);
  });

  it('builds the signature line the hover shows', () => {
    expect(formatSignature(find('CORREL'))).toBe('CORREL( <numeric field A>, <numeric field B> )');
    expect(formatSignature(find('MIN'), 1)).toBe('MIN( <date field> )');
  });
});

describe('the forms of a call', () => {
  const min: FunctionEntry = {
    name: 'MIN',
    displayName: 'Minimum',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field> )' },
      { params: '( <date field> )', example: 'MIN([Date])' },
      { params: '( <group by field>, <aggregation> )' },
    ],
    description: 'Returns the minimum.',
    example: 'MIN([Revenue])',
  };
  const percentile: FunctionEntry = {
    name: 'PERCENTILE',
    displayName: 'Percentile',
    group: 'statistical',
    signatures: [
      { params: '( <numeric field>, <k> )' },
      { params: '( <group by field>, AGG( <field> ), <k> )' },
    ],
    description: 'Returns the k-th percentile.',
    example: 'PERCENTILE([Brand], SUM([Cost]), 0.8)',
  };

  it('splits the notation at the commas between its parts only', () => {
    expect(splitParams('( <group by field>, AGG( <field> ), <k> )')).toEqual([
      '<group by field>',
      'AGG( <field> )',
      '<k>',
    ]);
    expect(splitParams('( <aggregation>, [<group by field 1>, …] )')).toEqual([
      '<aggregation>',
      '[<group by field 1>, …]',
    ]);
  });

  it('reads a call’s arguments past tokens, strings and nested calls', () => {
    const text = "IF([Cost, USD] > 1, CONCAT('a,b', [x]), SUM(";
    expect(callArguments(text, 2)).toEqual(['[Cost, USD] > 1', " CONCAT('a,b', [x])", ' SUM(']);
    expect(callArguments('MIN()', 3)).toEqual(['']);
  });

  it('picks the form by the arguments so far, then by the first one’s type', () => {
    expect(pickForm(min, 1)).toBe(0);
    expect(pickForm(min, 1, 'datetime')).toBe(1);
    expect(pickForm(min, 1, 'text')).toBe(2);
    expect(pickForm(min, 2)).toBe(2);
    expect(pickForm(percentile, 3)).toBe(1);
    // More than any form takes: the one that takes the most.
    expect(pickForm(min, 4)).toBe(2);
  });

  it('reads a written call’s form off its arguments: none for an empty call', () => {
    const date = { name: 'Date', type: 'datetime', element: {} } as unknown as FormulaColumn;
    const at = (text: string) => callArguments(text, text.indexOf('('));

    expect(callForm(percentile, at('PERCENTILE([Brand], SUM([Cost]), 0.8)'), [])).toBe(1);
    expect(callForm(percentile, at('PERCENTILE([Cost], 0.8)'), [])).toBe(0);
    expect(callForm(min, at('MIN([Date])'), [date])).toBe(1);
    expect(callForm(min, at('MIN([Revenue])'), [date])).toBe(0);
    // `MIN()` passes nothing: the first form, not the one a first argument would pick.
    expect(callForm(min, at('MIN()'), [date])).toBe(0);
  });

  it('shows the function’s example on the form it calls, and a form’s own on that form', () => {
    expect(formExample(min, 0)).toBe('MIN([Revenue])');
    expect(formExample(min, 1)).toBe('MIN([Date])');
    expect(formExample(min, 2)).toBeUndefined();
    expect(formExample(percentile, 0)).toBeUndefined();
    expect(formExample(percentile, 1)).toBe('PERCENTILE([Brand], SUM([Cost]), 0.8)');
  });
});

describe('exampleValues', () => {
  const entry = (example: string) => ({
    name: 'ROUND',
    displayName: 'Round',
    group: 'math' as const,
    signatures: [{ params: '( <numeric value>, <num digits> )' }],
    description: '',
    example,
  });

  it('reads the values the example passes, and none for a field or a call', () => {
    expect(exampleValues(entry('ROUND(AVG([Revenue]), 2)'), 0)).toEqual([undefined, '2']);
    expect(exampleValues(entry('ROUND([Cost], -1.5)'), 0)).toEqual([undefined, '-1.5']);
  });

  it('reads strings and booleans as values', () => {
    expect(exampleValues(entry('ROUND("a, b", TRUE)'), 0)).toEqual(['"a, b"', 'TRUE']);
  });

  it('has none for a form without an example', () => {
    const noExample = {
      ...entry('ROUND(1, 2)'),
      signatures: [{ params: '( <a> )' }, { params: '( <a>, <b>, <c> )' }],
    };
    // The example passes two arguments: it calls the second form, not the first.
    expect(exampleValues(noExample, 0)).toEqual([]);
    expect(exampleValues(noExample, 1)).toEqual(['1', '2']);
  });
});
