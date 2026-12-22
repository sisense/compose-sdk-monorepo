import { type DataSourceField, type FormulaJaql, measureFactory } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import { columnFromField } from './data-source-columns';
import { humanizeFormulaJaql, toFormulaRefs } from './shared-formula-jaql';

const cost = {
  dim: '[Commerce.Cost]',
  table: 'Commerce',
  column: 'Cost',
  datatype: 'numeric' as const,
};

// A formula as the instance returns it, after it re-keyed the context it was saved with.
const stored: FormulaJaql = {
  title: 'QA test',
  formula: 'sum([7BB00-7A4]) / [002C3-450] + Sum([28478-A83]) + [D49B0-122] * 2',
  context: {
    '[7BB00-7A4]': { ...cost, agg: 'sum', title: 'Total Cost' },
    '[002C3-450]': { ...cost, agg: 'median', title: 'Median of Cost' },
    '[28478-A83]': { ...cost, title: 'Cost' },
    '[D49B0-122]': {
      title: 'My Formula',
      formula: 'sum([AD795-24A])',
      context: { '[AD795-24A]': { ...cost, agg: 'sum', title: 'Total Cost' } },
    },
  },
};

describe('humanizeFormulaJaql', () => {
  it('reads generated keys as titles, in the context and in the formula alike', () => {
    const readable = humanizeFormulaJaql(stored);

    expect(readable.formula).toBe(
      'sum([Total Cost]) / [Median of Cost] + Sum([Cost]) + [My Formula] * 2',
    );
    expect(Object.keys(readable.context ?? {})).toEqual([
      '[Total Cost]',
      '[Median of Cost]',
      '[Cost]',
      '[My Formula]',
    ]);
  });

  it('renames a generated key where it is a token, not inside a text value', () => {
    const readable = humanizeFormulaJaql({
      title: 'Label',
      formula: "CONCAT('[7BB00-7A4]', [7BB00-7A4])",
      context: { '[7BB00-7A4]': { ...cost, agg: 'sum', title: 'Total Cost' } },
    });

    expect(readable.formula).toBe("CONCAT('[7BB00-7A4]', [Total Cost])");
  });

  it('keeps square brackets that nest in a title, and reads others as parentheses', () => {
    const readable = humanizeFormulaJaql({
      title: 'EU share',
      formula: '[D49B0-122] / [7BB00-7A4]',
      context: {
        '[D49B0-122]': { title: 'Sales [EU]', formula: 'sum([AD795-24A])', context: {} },
        '[7BB00-7A4]': { ...cost, agg: 'sum', title: 'Cost [EU' },
      },
    });

    expect(readable.formula).toBe('[Sales [EU]] / [Cost (EU]');
    expect(Object.keys(readable.context ?? {})).toEqual(['[Sales [EU]]', '[Cost (EU]']);
  });

  it('does the same inside a formula the context nests', () => {
    const nested = humanizeFormulaJaql(stored).context?.['[My Formula]'] as FormulaJaql;

    expect(nested.formula).toBe('sum([Total Cost])');
    expect(Object.keys(nested.context ?? {})).toEqual(['[Total Cost]']);
  });

  it('keeps names someone chose, and makes a title another token holds unique', () => {
    const readable = humanizeFormulaJaql({
      title: 'Two costs',
      formula: '[Cost] - [A1B2C-3D4]',
      context: {
        '[Cost]': { ...cost, title: 'Cost' },
        '[A1B2C-3D4]': { ...cost, title: 'Cost' },
      },
    });

    expect(readable.formula).toBe('[Cost] - [Cost 1]');
  });

  it('names a filter after the column it filters', () => {
    const readable = humanizeFormulaJaql({
      title: 'Filtered cost',
      formula: '(Sum([28478-A83]), [3F2A1-B0C])',
      context: {
        '[28478-A83]': { ...cost, title: 'Cost' },
        '[3F2A1-B0C]': { ...cost, title: 'Cost', filter: { from: 100, to: 1000 } },
      },
    });

    expect(readable.formula).toBe('(Sum([Cost]), [Cost filter])');
  });

  it('returns a formula without a context as it is', () => {
    const plain: FormulaJaql = { title: 'One', formula: '1' };

    expect(humanizeFormulaJaql(plain)).toBe(plain);
  });
});

describe('toFormulaRefs', () => {
  it('turns each shared formula used by id into a reference, and leaves the rest', () => {
    const column = { ...cost, title: 'Cost' };

    expect(
      toFormulaRefs({
        '[Cost]': column,
        '[My Formula]': { title: 'My Formula', formula: 'sum([Cost])', context: {}, oid: 'f-1' },
      }),
    ).toEqual({ '[Cost]': column, '[My Formula]': { formulaRef: 'f-1' } });
  });
});

describe('a saved formula on a column whose display name differs from its source name', () => {
  const dataSource = { title: 'Sample ECommerce', type: 'elasticube' as const };
  const fieldBase = {
    type: 'dimension',
    merged: false,
    indexed: false,
    table: 'Customers',
    tableTitle: 'Customers',
  };

  /**
   * Saves a formula on the column and reads it back the way the instance returns it: its context
   * re-keyed to a generated key, in the context and in the formula text alike.
   */
  const roundTrip = (field: DataSourceField): FormulaJaql => {
    const column = columnFromField(field, dataSource);
    const saved = measureFactory
      .customFormula('F', `COUNT([${column.name}])`, { [column.name]: column.element })
      .jaql().jaql as FormulaJaql;
    const [[key, item]] = Object.entries(saved.context ?? {});
    return humanizeFormulaJaql({
      ...saved,
      formula: saved.formula.replace(key, '[AD795-24A]'),
      context: { '[AD795-24A]': item },
    });
  };

  it('reads its text column token back under the display name', () => {
    const read = roundTrip({
      ...fieldBase,
      id: '[Customers.cust_country]',
      dimtype: 'text',
      column: 'cust_country',
      title: 'Country',
    });

    expect(read.formula).toBe('COUNT([Country])');
    expect(Object.keys(read.context ?? {})).toEqual(['[Country]']);
    expect(read.context?.['[Country]']).toMatchObject({ dim: '[Customers.cust_country]' });
  });

  it('reads its date column token back under the display name', () => {
    const read = roundTrip({
      ...fieldBase,
      id: '[Customers.order_dt (Calendar)]',
      dimtype: 'datetime',
      column: 'order_dt',
      title: 'Order Date',
    });

    expect(read.formula).toBe('COUNT([Order Date])');
    expect(Object.keys(read.context ?? {})).toEqual(['[Order Date]']);
  });
});
