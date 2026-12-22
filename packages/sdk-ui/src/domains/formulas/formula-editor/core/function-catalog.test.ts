import { createAttribute } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';

import type { FormulaColumn, FunctionEntry, FunctionGroup } from '../types';
import { validateFormula } from './client-validation';
import { fieldTokens } from './formula-highlight';
import {
  callArguments,
  callForm,
  exampleValues,
  filterCatalogForOutputType,
  formatSignature,
  formExample,
  FUNCTION_GROUP_ORDER,
  pickForm,
  searchCatalog,
  splitParams,
  takesBoolean,
} from './function-catalog';
import { englishCatalog, functionGroupLabel } from './function-catalog-translation';

const catalog = englishCatalog();
const groupLabel = (group: FunctionGroup) =>
  functionGroupLabel(group, i18nextInstance.getFixedT('en'));
const byGroup = (group: string) => catalog.filter((entry) => entry.group === group);
const find = (name: string) => {
  const entry = catalog.find((candidate) => candidate.name === name);
  if (!entry) throw new Error(`no catalogue entry named ${name}`);
  return entry;
};

describe('the catalogue', () => {
  it('is Fusion’s own — 121 functions in 5 groups', () => {
    expect(catalog).toHaveLength(121);
    expect(FUNCTION_GROUP_ORDER).toEqual(['statistical', 'text', 'math', 'datetime', 'other']);
    expect(byGroup('statistical')).toHaveLength(27);
    expect(byGroup('text')).toHaveLength(11);
    expect(byGroup('math')).toHaveLength(22);
    expect(byGroup('datetime')).toHaveLength(50);
    expect(byGroup('other')).toHaveLength(11);
  });

  it('keeps SUBSTRING in the text group with its full three-argument form', () => {
    const substring = find('SUBSTRING');
    expect(substring.group).toBe('text');
    expect(substring.signatures.at(-1)?.params).toBe('(expression, start position, length)');
    expect(formExample(substring, substring.signatures.length - 1)).toBe(
      'SUBSTRING([Product], 3, 5)',
    );
  });

  it('shows SUBSTRING’s optional length as a second form, each with its own example', () => {
    const substring = find('SUBSTRING');
    expect(substring.signatures.map((signature) => signature.params)).toEqual([
      '(expression, start position)',
      '(expression, start position, length)',
    ]);
    expect(substring.signatures.map((_, form) => formExample(substring, form))).toEqual([
      'SUBSTRING([Product], 3)',
      'SUBSTRING([Product], 3, 5)',
    ]);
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
      'MIN([Order Date])',
      'MIN([Product], SUM([Revenue]))',
    ]);
  });

  it('keeps the keyword apart from the name the list reads', () => {
    expect(find('AVG').displayName).toBe('Average');
    expect(find('DUPCOUNT').displayName).toBe('Count All');
    expect(find('SQRT').displayName).toBe('Square root');
  });

  it('writes every keyword in capitals, as the editor draws it and a click inserts it', () => {
    expect(catalog.filter((entry) => entry.name !== entry.name.toUpperCase())).toEqual([]);
  });

  it('keeps the source’s own oddities rather than tidying them', () => {
    // Same shape, same use, two groups — the board flags it, the source says so.
    expect(find('SUM').group).toBe('math');
    expect(find('AVG').group).toBe('statistical');
    // And the names say the opposite of what these two do.
    expect(find('COUNT').description).toContain('unique');
    expect(find('DUPCOUNT').description).toContain('including duplicates');
  });

  it('carries every form a function takes', () => {
    const min = find('MIN');
    expect(min.signatures).toHaveLength(3);
    // Each form's text as its card reads it: its own, else the function's.
    expect(min.signatures.map((s) => s.description ?? min.description)).toEqual([
      'Returns the minimum value among the given values.',
      'Returns the earliest date among the given dates.',
      'Returns the minimal aggregation value from all aggregated group by field members.',
    ]);
  });

  it('marks what Fusion offers on a Live model, and what only with the new translation', () => {
    expect(find('CORREL').live).toBe(false);
    expect(find('MEDIAN').live).toBe('newTranslation');
    expect(find('SUM').live).toBeUndefined();
    expect(catalog.filter((entry) => entry.live === false)).toHaveLength(18);
    expect(catalog.filter((entry) => entry.live === 'newTranslation')).toHaveLength(16);
  });

  it('marks the functions that mean nothing outside a scope', () => {
    expect(catalog.filter((entry) => entry.scopeOnly).map((entry) => entry.name)).toEqual([
      'NEXT',
      'NOW',
      'PREV',
      'ALL',
    ]);
    // The flag replaces the sentence it was read from.
    expect(find('PREV').description).not.toContain('Scope function only');
  });

  it('writes every form as a call writes it: no angle brackets, square brackets only round a field', () => {
    const forms = catalog.flatMap((entry) => [
      ...entry.signatures,
      ...(entry.calculatedDimensionOverride?.signatures ?? []),
    ]);
    // A field's square brackets are the formula's own; any other bracket would be notation.
    const notation = forms
      .map((form) => form.params)
      .filter((params) => /[<>[\]]/.test(params.replace(/\[[^[\],]+\]/g, '')));
    expect(notation).toEqual([]);
    // Nor do the texts under them name an argument in it: `<…>`, `[…]` (R's `args[[1]]` is R's own).
    const texts = catalog.flatMap((entry) => [
      entry.description,
      entry.note ?? '',
      entry.calculatedDimensionOverride?.description ?? '',
      ...entry.signatures.map((form) => form.description ?? ''),
    ]);
    expect(texts.filter((text) => /[<>]|(?<!\[)\[(?!\[)/.test(text))).toEqual([]);
  });

  it('ends every text with a full stop', () => {
    const texts = catalog.flatMap((entry) => [
      entry.description,
      entry.note,
      entry.calculatedDimensionOverride?.description,
      ...entry.signatures.map((form) => form.description),
    ]);
    expect(texts.filter((text) => text !== undefined && !text.endsWith('.'))).toEqual([]);
  });

  it('lets a text function of a calculated dimension take any expression, as Fusion names it', () => {
    // A text field is one kind of expression: CONCAT([First], ' ', [Last]) joins text values too.
    const fieldFirst = byGroup('text').filter(
      (entry) => entry.name !== 'TOSTRING' && !/^\(expression\b/.test(entry.signatures[0].params),
    );
    expect(fieldFirst.map((entry) => entry.name)).toEqual([]);
    expect(find('TODATETIME').signatures[0].params).toBe('(expression)');
  });
});

describe('the examples', () => {
  const modes = ['measure', 'calculatedDimension'] as const;
  // Each form's, and the function's own, which a form without one of its own shows.
  const examples = (mode: (typeof modes)[number]) =>
    filterCatalogForOutputType(catalog, mode).flatMap((entry) =>
      [...new Set([entry.example, ...entry.signatures.map((_, form) => formExample(entry, form))])]
        .filter((example) => example !== undefined)
        .map((example) => ({ entry, example })),
    );

  it.each(modes)('are formulas the editor reads without a finding, in a %s', (mode) => {
    const modeCatalog = filterCatalogForOutputType(catalog, mode);
    // The fields the examples name, each a column: a name written without its brackets elsewhere
    // is then a finding.
    const names = examples(mode).flatMap(({ example }) => fieldTokens(example).map((t) => t.name));
    const columns = [...new Set(names)].map(
      (name): FormulaColumn => ({
        name,
        type: 'numeric',
        element: createAttribute({
          name,
          type: 'numeric-attribute',
          expression: `[Sample.${name}]`,
        }),
      }),
    );
    const findings = examples(mode).flatMap(({ example }) =>
      validateFormula(example, modeCatalog, columns, {
        allFunctions: catalog,
        outputType: mode,
      }).map((finding) => `${example}: ${finding.message}`),
    );
    expect(findings).toEqual([]);
  });

  it.each(modes)('call each function by its keyword as a click inserts it, in a %s', (mode) => {
    // A call of the keyword as written, not the end of a longer name: `SUM(` in `YTDSUM(` is not one.
    const calls = (example: string, name: string) =>
      example
        .split(`${name}(`)
        .slice(0, -1)
        .some((before) => !/\w$/.test(before));
    const otherwise = examples(mode).filter(({ entry, example }) =>
      entry.insertAsIs ? !example.startsWith(`${entry.name} `) : !calls(example, entry.name),
    );
    expect(otherwise.map(({ example }) => example)).toEqual([]);
  });
});

describe('filterCatalogForOutputType', () => {
  it('drops Text and the calc-dim-only entries from a measure formula', () => {
    const measure = filterCatalogForOutputType(catalog, 'measure');
    expect(measure).toHaveLength(91);
    expect(measure.some((entry) => entry.group === 'text')).toBe(false);
    expect(measure.some((entry) => entry.name === 'CURRENTDATE')).toBe(false);
    expect(measure.some((entry) => entry.name === 'ADDYEARS')).toBe(false);
    expect(measure.some((entry) => entry.name === 'SUM')).toBe(true);
    // The backend reads them only in a calculated dimension's CASE WHEN or IF condition.
    expect(measure.some((entry) => entry.name === 'ISNOTNULL')).toBe(false);
    expect(measure.some((entry) => entry.name === 'BETWEEN')).toBe(false);
    expect(measure.some((entry) => entry.name === 'COALESCE')).toBe(false);
  });

  it('leaves a calculated dimension the 41 Fusion offers there', () => {
    const calcDim = filterCatalogForOutputType(catalog, 'calculatedDimension');
    expect(calcDim).toHaveLength(41);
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

    // On each row, ABS, CEILING, FLOOR and ROUND take a field; in a measure, an aggregation.
    expect(inMode(calcDim, 'ABS')?.signatures[0].params).toBe('([numeric field])');
    expect(inMode(measure, 'ABS')?.signatures[0].params).toBe('(aggregation)');
    expect(inMode(calcDim, 'CEILING')?.signatures[0].params).toBe('([numeric field])');
    expect(inMode(calcDim, 'FLOOR')?.signatures[0].params).toBe('([numeric field])');
    expect(inMode(calcDim, 'ROUND')?.signatures[0].params).toBe(
      '([numeric field], decimal places)',
    );
    expect(inMode(calcDim, 'ABS')?.example).toBe('ABS([Cost])');
    expect(inMode(calcDim, 'CEILING')?.example).toBe('CEILING([Cost])');
    expect(inMode(calcDim, 'FLOOR')?.example).toBe('FLOOR([Revenue])');
    expect(inMode(measure, 'FLOOR')?.example).toBe('FLOOR(SUM([Revenue]))');
    expect(inMode(calcDim, 'IF')?.example).toBe("IF([Revenue] > 1000, 'High', 'Low')");
    expect(inMode(calcDim, 'IF')?.signatures[0].params).toBe(
      inMode(measure, 'IF')?.signatures[0].params,
    );
    expect(inMode(calcDim, 'IF')).not.toHaveProperty('calculatedDimensionOverride');
    // ISNULL tests any expression on each row; in a measure, an aggregation.
    expect(inMode(calcDim, 'ISNULL')?.signatures[0].params).toBe('(expression)');
    expect(inMode(measure, 'ISNULL')?.signatures[0].params).toBe('(aggregation)');
    expect(inMode(calcDim, 'ISNULL')?.example).toBe(
      "CASE WHEN ISNULL([Customer Email]) THEN 'Unknown' ELSE 'Known' END",
    );
    expect(inMode(measure, 'ISNULL')?.example).toBe('IF(ISNULL(SUM([Sales])), 0, SUM([Sales]))');
    expect(inMode(calcDim, 'ISNOTNULL')?.example).toBe(
      "CASE WHEN ISNOTNULL([Customer Email]) THEN 'Known' ELSE 'Unknown' END",
    );
    expect(inMode(calcDim, 'BETWEEN')?.signatures[0].params).toBe('(expression, low, high)');
    expect(inMode(calcDim, 'BETWEEN')?.example).toBe(
      "CASE WHEN BETWEEN([Cost], 1000, 5000) THEN 'mid-cost' ELSE 'other' END",
    );
    // Two or more arguments; the first that is not Null wins.
    expect(inMode(calcDim, 'COALESCE')?.signatures[0].params).toBe(
      '(expression 1, expression 2, …)',
    );
    expect(inMode(calcDim, 'COALESCE')?.example).toBe('COALESCE([Revenue], [Backup Revenue], 0)');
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
      'CASE WHEN SUM([Sales]) < 100 THEN 1 WHEN SUM([Sales]) < 500 THEN 2 ELSE 3 END',
    );
    expect(inMode(calcDim, 'CASE')?.example).toBe(
      "CASE WHEN [Age] < 18 THEN 'Child' WHEN [Age] < 65 THEN 'Adult' ELSE 'Senior' END",
    );
  });
});

describe('formExample', () => {
  it('finds the call of its own name in an example, not one inside a longer name', () => {
    const entry: FunctionEntry = {
      ...find('SUM'),
      signatures: [{ params: '(aggregation)' }, { params: '([group by field], aggregation)' }],
      example: 'YTDSUM([Revenue]) + SUM([Brand], MAX([Cost]))',
    };

    // The SUM call passes two arguments: the second form's example, not the first's.
    expect(formExample(entry, 1)).toBe(entry.example);
    expect(formExample(entry, 0)).toBeUndefined();
  });
});

describe('searchCatalog', () => {
  it('finds a row by the keyword its name hides', () => {
    const hits = searchCatalog(catalog, 'avg', groupLabel);
    expect(hits.map((entry) => entry.displayName)).toContain('Average');
  });

  it('finds a whole group by its name', () => {
    expect(searchCatalog(catalog, 'text', groupLabel)).toEqual(byGroup('text'));
  });

  it('matches the display name too', () => {
    expect(searchCatalog(catalog, 'square root', groupLabel).map((entry) => entry.name)).toEqual([
      'SQRT',
    ]);
  });

  it('returns everything for an empty query', () => {
    expect(searchCatalog(catalog, '  ', groupLabel)).toHaveLength(121);
  });
});

describe('formatSignature', () => {
  it('writes a form as a call', () => {
    expect(formatSignature(find('CORREL'))).toBe('CORREL([numeric field A], [numeric field B])');
    expect(formatSignature(find('MIN'), 1)).toBe('MIN([date field])');
    expect(formatSignature(find('CURRENTDATE'))).toBe('CURRENTDATE()');
  });

  it('writes a function that means nothing outside a scope inside one', () => {
    expect(formatSignature(find('NEXT'))).toBe(
      '(aggregation, NEXT([date field], number of periods))',
    );
    expect(formatSignature(find('ALL'))).toBe('(aggregation, ALL([field]))');
  });
});

describe('takesBoolean', () => {
  it.each([
    ['EXPONDIST', 2],
    ['NORMDIST', 3],
    ['POISSONDIST', 2],
    ['TDIST', 2],
    // In the form that starts with <recycle>.
    ['RDOUBLE', 0],
    ['RINT', 0],
    // In the form that takes <continuous>.
    ['RSUM', 1],
  ])('knows the argument of %s at %i takes TRUE or FALSE, as its description says', (name, at) => {
    expect(takesBoolean(find(name), at)).toBe(true);
  });

  it.each([
    ['EXPONDIST', 0],
    ['EXPONDIST', 1],
    ['RSUM', 0],
    ['RDOUBLE', 1],
    ['ROUND', 1],
    ['IF', 0],
  ])('knows the argument of %s at %i takes something else', (name, at) => {
    expect(takesBoolean(find(name), at)).toBe(false);
  });
});

describe('the forms of a call', () => {
  const min: FunctionEntry = {
    name: 'MIN',
    displayName: 'Minimum',
    group: 'statistical',
    signatures: [
      { params: '([numeric field])' },
      { params: '([date field])', example: 'MIN([Date])' },
      { params: '([group by field], aggregation)' },
    ],
    description: 'Returns the minimum.',
    example: 'MIN([Revenue])',
  };
  const percentile: FunctionEntry = {
    name: 'PERCENTILE',
    displayName: 'Percentile',
    group: 'statistical',
    signatures: [
      { params: '([numeric field], k)' },
      { params: '([group by field], aggregation, k)' },
    ],
    description: 'Returns the k-th percentile.',
    example: 'PERCENTILE([Brand], SUM([Cost]), 0.8)',
  };

  it('splits a form at the commas between its parts only', () => {
    expect(splitParams('([group by field], aggregation, k)')).toEqual([
      '[group by field]',
      'aggregation',
      'k',
    ]);
    expect(splitParams('(MAX([date field]))')).toEqual(['MAX([date field])']);
    expect(splitParams('(aggregation, "ASC/DESC", "rank type", [group by field 1], …)')).toEqual([
      'aggregation',
      '"ASC/DESC"',
      '"rank type"',
      '[group by field 1]',
      '…',
    ]);
    expect(splitParams('()')).toEqual([]);
  });

  it('reads a call’s arguments past tokens, strings and nested calls', () => {
    const text = "IF([Cost, USD] > 1, CONCAT('a,b', [x]), SUM(";
    expect(callArguments(text, 2)).toEqual(['[Cost, USD] > 1', " CONCAT('a,b', [x])", ' SUM(']);
    expect(callArguments('MIN()', 3)).toEqual(['']);
    // A quote after a backslash ends no string, as the editor reads one.
    expect(callArguments('RSUM(RDOUBLE("x <- \\"a),b\\"; 1", [Revenue]), t', 4)).toEqual([
      'RDOUBLE("x <- \\"a),b\\"; 1", [Revenue])',
      ' t',
    ]);
    // A token's own brackets nest: `[Sales [EU]]` is one argument, not a cut at its first `]`.
    expect(callArguments('IF([Sales [EU], x] > 1, 2)', 2)).toEqual(['[Sales [EU], x] > 1', ' 2']);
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
    const dateEu = { ...date, name: 'Date [EU]' };
    expect(callForm(min, at('MIN([Date [EU]])'), [dateEu])).toBe(1);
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
    signatures: [{ params: '(aggregation, decimal places)' }],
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
      signatures: [{ params: '(a)' }, { params: '(a, b, c)' }],
    };
    // The example passes two arguments: it calls the second form, not the first.
    expect(exampleValues(noExample, 0)).toEqual([]);
    expect(exampleValues(noExample, 1)).toEqual(['1', '2']);
  });
});
