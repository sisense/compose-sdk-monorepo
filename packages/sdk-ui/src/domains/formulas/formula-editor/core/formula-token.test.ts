import { createAttribute, createDateDimension, measureFactory } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import { defined } from '@/__test-helpers__/defined';

import type { FormulaColumn } from '../types';
import {
  aggregationsForColumn,
  ALL_ITEMS,
  defaultAggregationFor,
  withMergedFlag,
} from './column-aggregations';
import {
  asTokenName,
  bindToken,
  canFilterToken,
  definitionOf,
  describeElement,
  detachToken,
  flattenToken,
  generatedTokenName,
  optionFromElement,
  tokenKindOf,
} from './formula-token';

const dataSource = { title: 'Sample ECommerce', live: false };
const cost = createAttribute({
  name: 'Cost',
  type: 'numeric-attribute',
  expression: '[Commerce.Cost]',
  dataSource,
});
const brandId = createAttribute({
  name: 'Brand ID',
  type: 'numeric-attribute',
  expression: '[Commerce.Brand ID]',
  dataSource,
  merged: true,
});
const brand = createAttribute({
  name: 'Brand',
  type: 'text-attribute',
  expression: '[Commerce.Brand]',
  dataSource,
});
const date = createDateDimension({ name: 'Date', expression: '[Commerce.Date]', dataSource });

const costColumn: FormulaColumn = {
  name: 'Cost',
  type: 'numeric',
  table: 'Commerce',
  element: cost,
};
const brandIdColumn: FormulaColumn = {
  name: 'Brand ID',
  type: 'numeric',
  table: 'Commerce',
  element: brandId,
};
const brandColumn: FormulaColumn = {
  name: 'Brand',
  type: 'text',
  table: 'Commerce',
  element: brand,
};
const dateColumn: FormulaColumn = {
  name: 'Date',
  type: 'datetime',
  table: 'Commerce',
  element: date,
};

/** Every option the numeric menu offers, keyed by its label. */
const numericOption = (name: string) => {
  const option = aggregationsForColumn(costColumn)
    .flatMap((group) => group.options)
    .find((entry) => entry.name === name);
  if (!option) throw new Error(`no aggregation named ${name}`);
  return option;
};

describe('generatedTokenName', () => {
  // The contract between an aggregation and the text read in the formula, transcribed from
  // Fusion's own `base.agg` table so a token generated here reads like one generated there.
  it.each([
    ['All items', 'Cost'],
    ['Sum', 'Total Cost'],
    ['Average', 'Average Cost'],
    ['Count all', '# of Cost'],
    ['Count unique', '# of unique Cost'],
    ['Min', 'Min Cost'],
    ['Max', 'Max Cost'],
    ['Median', 'Median of Cost'],
    ['Variance', 'Variance of Cost'],
    ['Standard deviation', 'Standard Deviation of Cost'],
  ])('names a %s token "%s"', (aggregation, expected) => {
    expect(generatedTokenName('Cost', numericOption(aggregation))).toBe(expected);
  });

  it('reads a date level as "<level> in <column>"', () => {
    const years = aggregationsForColumn(dateColumn)[0].options[0];
    expect(generatedTokenName('Date', years)).toBe('Years in Date');
  });

  it('reads a counted date level as "# of <level> in <column>"', () => {
    const counted = defined(
      aggregationsForColumn(dateColumn)[1].options.find((option) => option.name === '# of years'),
      '"# of years" option',
    );
    expect(generatedTokenName('Date', counted)).toBe('# of years in Date');
  });

  it('names a Time level by the level, not by the menu instruction', () => {
    const time = defined(
      aggregationsForColumn(dateColumn)[1].options.find((option) => option.name === 'Time'),
      'Time option',
    );
    const roundTo30 = defined(
      time.submenu?.find((option) => option.name === 'Round to 30 min'),
      '"Round to 30 min" option',
    );
    expect(generatedTokenName('Date', roundTo30)).toBe('30 Minutes in Date');
  });
});

describe('defaults on insert', () => {
  it('lands an unmerged numeric column as a value, summed', () => {
    expect(defaultAggregationFor(costColumn).name).toBe('Sum');
  });

  it('lands a merged numeric column as raw data', () => {
    expect(defaultAggregationFor({ type: 'numeric', merged: true }).name).toBe('All items');
  });

  it('lands a text column as raw data', () => {
    expect(defaultAggregationFor(brandColumn).name).toBe('All items');
  });

  it('lands a date column at its coarsest level', () => {
    expect(defaultAggregationFor(dateColumn)).toMatchObject({ level: 'Years', fn: null });
  });

  it('reads `merged` off the element when the host did not restate it', () => {
    expect(withMergedFlag(brandIdColumn).merged).toBe(true);
    expect(defaultAggregationFor(withMergedFlag(brandIdColumn)).name).toBe('All items');
  });
});

describe('aggregationsForColumn', () => {
  it('offers the full numeric set to an unmerged numeric column', () => {
    const names = aggregationsForColumn(costColumn).flatMap((g) => g.options.map((o) => o.name));
    expect(names).toEqual([
      'All items',
      'Sum',
      'Count all',
      'Count unique',
      'Min',
      'Max',
      'Average',
      'Median',
      'Variance',
      'Standard deviation',
    ]);
  });

  it('offers a merged numeric column exactly two — it is a key, and summing keys is meaningless', () => {
    const groups = aggregationsForColumn(withMergedFlag(brandIdColumn));
    expect(groups.flatMap((g) => g.options.map((o) => o.name))).toEqual([
      'All items',
      'Count unique',
    ]);
    // The same pair text gets, but marked as numbers.
    expect(groups[0].options.map((o) => o.glyph)).toEqual(['#', '|#|']);
    expect(aggregationsForColumn(brandColumn)[0].options.map((o) => o.glyph)).toEqual(['T', '|#|']);
  });

  it('keeps the glyph gutter for every menu entry, and none on a submenu row', () => {
    const numeric = aggregationsForColumn(costColumn).flatMap((g) => g.options);
    expect(numeric.every((option) => option.glyph)).toBe(true);
    expect(numeric.map((o) => o.glyph)).toEqual([
      '#',
      'Σ',
      '#',
      '|#|',
      '↓',
      '↑',
      '⌀',
      '~',
      'σ²',
      'σ',
    ]);

    const time = defined(
      aggregationsForColumn(dateColumn)[1].options.find((o) => o.name === 'Time'),
      'Time option',
    );
    expect(time.glyph).toBe('T');
    // The parent row already said what these are.
    expect(
      defined(time.submenu, 'Time submenu').every((option) => option.glyph === undefined),
    ).toBe(true);
  });

  it('offers a date its levels above its aggregates, with Time as a submenu', () => {
    const [continuous, aggregated] = aggregationsForColumn(dateColumn);
    expect(continuous.label).toBe('Continuous');
    expect(continuous.options.map((o) => o.name)).toEqual([
      'Years',
      'Quarters',
      'Months',
      'Weeks',
      'Days',
    ]);
    expect(aggregated.label).toBe('Aggregated');
    expect(aggregated.options[0].name).toBe('Time');
    expect(aggregated.options[0].submenu).toHaveLength(4);
  });
});

describe('bindToken', () => {
  it('binds an aggregation as a measure, and names the token from it', () => {
    const bound = defined(bindToken(costColumn, numericOption('Sum')), 'bound token');
    expect(bound.name).toBe('Total Cost');
    expect(bound.element).toHaveProperty('aggregation', 'sum');
    // Aggregated or not, a column is a column — the name is what says it is a value.
    expect(tokenKindOf(bound)).toBe('column');
    expect(bound.renamed).toBe(false);
  });

  it('binds *All items* to the attribute itself — raw data, not a value', () => {
    const bound = defined(bindToken(costColumn, ALL_ITEMS), 'bound token');
    expect(bound.name).toBe('Cost');
    expect(bound.element).toBe(cost);
    expect(tokenKindOf(bound)).toBe('column');
  });

  it('binds *All items* on a date to the whole date, as a calculated dimension reads it', () => {
    const bound = defined(bindToken(dateColumn, ALL_ITEMS), 'bound token');
    expect(bound.name).toBe('Date');
    expect(bound.element).toBe(date);
  });

  it('binds a date level to that level’s attribute', () => {
    const years = aggregationsForColumn(dateColumn)[0].options[0];
    const bound = defined(bindToken(dateColumn, years), 'bound token');
    expect(bound.name).toBe('Years in Date');
    expect(bound.element).toHaveProperty('granularity', 'Years');
  });

  it('rebinds from the original column, so a date can move between levels', () => {
    const [years, , months] = aggregationsForColumn(dateColumn)[0].options;
    const atYears = defined(bindToken(dateColumn, years), 'token at Years');
    const atMonths = defined(bindToken(atYears, months), 'token at Months');
    expect(atMonths.name).toBe('Months in Date');
    expect(atMonths.element).toHaveProperty('granularity', 'Months');
  });

  it('keeps a name the user typed, and marks the token as renamed', () => {
    const renamed = defined(
      bindToken(costColumn, numericOption('Sum'), { name: 'Cost of goods' }),
      'renamed token',
    );
    expect(renamed.name).toBe('Cost of goods');
    expect(renamed.renamed).toBe(true);
    // The column it reads is still readable — that is what says which Cost this is.
    expect(renamed.originalName).toBe('Cost');
    expect(renamed.table).toBe('Commerce');
  });

  it('re-aggregating a renamed token keeps the user’s name', () => {
    const renamed = defined(
      bindToken(costColumn, numericOption('Sum'), { name: 'Cost of goods' }),
      'renamed token',
    );
    const reaggregated = defined(
      bindToken(renamed, numericOption('Average'), {
        name: renamed.name,
        renamed: true,
      }),
      're-aggregated token',
    );
    expect(reaggregated.name).toBe('Cost of goods');
    expect(reaggregated.element).toHaveProperty('aggregation', 'avg');
  });

  it('refuses a level the column cannot offer, rather than binding to nothing', () => {
    const years = aggregationsForColumn(dateColumn)[0].options[0];
    expect(bindToken(costColumn, years)).toBeUndefined();
  });
});

describe('optionFromElement', () => {
  it('reads the aggregation back off a loaded measure', () => {
    expect(optionFromElement(measureFactory.sum(cost, 'Total Cost'))?.name).toBe('Sum');
    expect(optionFromElement(measureFactory.countDistinct(brand, '# of unique Brand'))?.name).toBe(
      'Count unique',
    );
  });

  it('reads the level back off a loaded date attribute', () => {
    expect(optionFromElement(date.Months)).toMatchObject({ name: 'Months', fn: null });
  });

  it('has nothing to say about a plain attribute', () => {
    expect(optionFromElement(cost)).toBeUndefined();
  });
});

const sharedToken: FormulaColumn = {
  name: 'Average order value',
  type: 'measure',
  element: measureFactory.customFormula(
    'Average order value',
    'SUM([Revenue]) / COUNT([Date])',
    {},
  ),
  sharedFormula: true,
};

describe('tokenKindOf', () => {
  it('sets a shared formula apart from every column', () => {
    expect(tokenKindOf(sharedToken)).toBe('shared');
    expect(tokenKindOf(bindToken(costColumn, ALL_ITEMS))).toBe('column');
  });
});

describe('canFilterToken', () => {
  it('allows a filter only on a column that is on All items', () => {
    expect(canFilterToken(bindToken(costColumn, ALL_ITEMS))).toBe(true);
    expect(
      canFilterToken(bindToken(dateColumn, aggregationsForColumn(dateColumn)[0].options[0])),
    ).toBe(true);
  });

  it('refuses one on an aggregated column — there is nothing left to filter', () => {
    expect(canFilterToken(bindToken(costColumn, numericOption('Sum')))).toBe(false);
  });

  it('refuses one on a shared formula, which filters inside its own definition', () => {
    expect(canFilterToken(sharedToken)).toBe(false);
  });
});

describe('use flattened form', () => {
  it('reads the definition a shared token stands for', () => {
    expect(definitionOf(sharedToken)).toBe('SUM([Revenue]) / COUNT([Date])');
    expect(definitionOf(bindToken(costColumn, ALL_ITEMS))).toBeUndefined();
  });

  it('replaces only that token, in place', () => {
    expect(flattenToken('[AOV] * 1.1', 0, 'AOV', 'SUM([Revenue])')).toBe('SUM([Revenue]) * 1.1');
  });

  it('detaches a definition that reads a column under the token’s own name', () => {
    const shared = { kind: 'shared' };
    const column = { kind: 'column' };
    // The formula's own entry stays, so Undo finds the token as it was: the column reads under a
    // free name, even with no other token of that name left.
    expect(
      detachToken(
        'ROUND([Total], 2)',
        6,
        'Total',
        'SUM([Total])',
        { Total: shared },
        { Total: column },
      ),
    ).toEqual({
      expression: 'ROUND(SUM([Total 1]), 2)',
      context: { Total: shared, 'Total 1': column },
    });
    // Another token still reads the shared formula: the column reads under a free name.
    expect(
      detachToken(
        '[Total] - [Total]',
        0,
        'Total',
        'SUM([Total])',
        { Total: shared },
        { Total: column },
      ),
    ).toEqual({
      expression: 'SUM([Total 1]) - [Total]',
      context: { Total: shared, 'Total 1': column },
    });
  });

  it('shares the formula’s own entry for a name both use for the same thing', () => {
    expect(
      detachToken('[AOV] + [Cost]', 0, 'AOV', 'SUM([Cost])', { AOV: 1, Cost: 2 }, { Cost: 2 }),
    ).toEqual({ expression: 'SUM([Cost]) + [Cost]', context: { AOV: 1, Cost: 2 } });
    // Told apart by the caller's own comparison.
    expect(
      detachToken(
        '[AOV] + [Cost]',
        0,
        'AOV',
        'SUM([Cost])',
        { AOV: 1, Cost: 2 },
        { Cost: 3 },
        {
          same: () => true,
        },
      ),
    ).toEqual({ expression: 'SUM([Cost]) + [Cost]', context: { AOV: 1, Cost: 2 } });
  });

  it('reads a name the formula holds for something else under a free one, never replacing its entry', () => {
    expect(
      detachToken('[AOV] + [Cost]', 0, 'AOV', 'SUM([Cost])', { AOV: 1, Cost: 2 }, { Cost: 3 }),
    ).toEqual({
      expression: 'SUM([Cost 1]) + [Cost]',
      context: { AOV: 1, Cost: 2, 'Cost 1': 3 },
    });
    // A name another token already took is not given again.
    expect(
      detachToken(
        '[AOV]',
        0,
        'AOV',
        'SUM([Cost])',
        { AOV: 1, Cost: 2 },
        { Cost: 3 },
        {
          taken: ['Cost 1'],
        },
      ).expression,
    ).toBe('SUM([Cost 2])');
  });

  it('renames tokens only, leaving the same text inside a string as it is', () => {
    expect(
      detachToken('[T] + [T]', 0, 'T', 'IF([T] > 0, "[T]", \'[T]\')', { T: 's' }, { T: 'c' }),
    ).toEqual({
      expression: 'IF([T 1] > 0, "[T]", \'[T]\') + [T]',
      context: { T: 's', 'T 1': 'c' },
    });
    // A quote the string escapes does not end it.
    expect(
      detachToken('[T] + [T]', 0, 'T', 'IF([T] > 0, "say \\"[T]\\"", "")', { T: 's' }, { T: 'c' })
        .expression,
    ).toBe('IF([T 1] > 0, "say \\"[T]\\"", "") + [T]');
  });

  it('renames a closed token only, leaving one the definition never closes as it is', () => {
    expect(detachToken('[T]', 0, 'T', 'MAX([T], [T', { T: 's' }, { T: 'c' }).expression).toBe(
      'MAX([T 1], [T',
    );
  });

  it('brackets a definition that would otherwise re-associate', () => {
    // Without the brackets this would read `a + (b * 1.1)`, which is a different formula.
    expect(flattenToken('[AOV] * 1.1', 0, 'AOV', '[a] + [b]')).toBe('([a] + [b]) * 1.1');
  });

  it('leaves a single call unbracketed', () => {
    expect(flattenToken('[AOV] * 1.1', 0, 'AOV', 'SUM([a] + [b])')).toBe('SUM([a] + [b]) * 1.1');
  });

  it('does nothing when the token is not where it was said to be', () => {
    expect(flattenToken('SUM([Cost])', 0, 'AOV', '[a]')).toBe('SUM([Cost])');
  });
});

describe('asTokenName', () => {
  it('keeps square brackets that nest, as Fusion’s own editor shows the name', () => {
    expect(asTokenName('Sales [EU]')).toBe('Sales [EU]');
    expect(asTokenName('[EU] Sales')).toBe('[EU] Sales');
  });

  it('reads brackets that do not nest as parentheses, since no token could hold them', () => {
    expect(asTokenName('Sales [EU')).toBe('Sales (EU');
    expect(asTokenName('Sales EU]')).toBe('Sales EU)');
    expect(asTokenName('a][b')).toBe('a)(b');
  });
});

describe('describeElement', () => {
  const country = createAttribute({
    name: 'cust_country',
    title: 'Country',
    type: 'text-attribute',
    expression: '[Customers.cust_country]',
    dataSource,
  });
  const listed: FormulaColumn = {
    name: 'Country',
    table: 'Customer Details',
    type: 'text',
    element: country,
  };
  // A token read back from a saved formula: its measure knows the column only by its expression.
  const loaded = measureFactory.count(
    createAttribute({
      name: 'cust_country',
      type: 'text-attribute',
      expression: '[Customers.cust_country]',
      dataSource,
    }),
    '# of cust_country',
  );

  it('names a loaded token after the listed column on its expression', () => {
    expect(describeElement(loaded, [listed])).toMatchObject({
      originalName: 'Country',
      table: 'Customer Details',
    });
  });

  it('falls back to the expression when no listed column matches', () => {
    expect(describeElement(loaded, [])).toMatchObject({
      originalName: 'cust_country',
      table: 'Customers',
    });
  });

  it('regenerates the label of a loaded token from the display name when its aggregation changes', () => {
    const source = describeElement(loaded, [listed]);
    const column: FormulaColumn = {
      name: '# of cust_country',
      type: 'text',
      element: loaded,
      ...source,
    };
    const countUnique = defined(
      aggregationsForColumn(column)
        .flatMap((group) => group.options)
        .find((option) => option.name === 'Count unique'),
      'Count unique',
    );

    expect(bindToken(column, countUnique)?.name).toBe('# of unique Country');
  });
});
