import { describe, expect, it } from 'vitest';

import {
  cascading,
  dateJaql,
  type FilterClause,
  numericJaql,
  regular,
  textJaql,
} from './__test-helpers__/filter-fixtures';
import { classifyFilter } from './classify-filter';

const LIST = { widgetType: 'members', resetsToIncludeAll: false };
const CONDITION = { widgetType: 'condition', resetsToIncludeAll: false };
const EMPTY_LIST = { widgetType: 'members', resetsToIncludeAll: true };

describe('classifyFilter — List', () => {
  it('maps an include-all filter to an empty-selection List without a dialog', () => {
    expect(classifyFilter(regular(textJaql({ all: true })))).toEqual({ reasons: [], ...LIST });
  });

  it('maps an include filter with members to a List', () => {
    const result = classifyFilter(
      regular(textJaql({ members: ['Cell Phones'], multiSelection: true })),
    );

    expect(result).toEqual({ reasons: [], ...LIST });
  });

  it('maps an exclude filter to a List', () => {
    const result = classifyFilter(
      regular(textJaql({ exclude: { members: ['Cell Phones'] }, multiSelection: true })),
    );

    expect(result).toEqual({ reasons: [], ...LIST });
  });

  it('maps a filter with turned-off members to a List without a dialog', () => {
    const result = classifyFilter(
      regular(
        textJaql({
          members: ['Apple Mac Desktops', 'Apple Mac Laptops', 'Calculators'],
          filter: { turnedOff: true, exclude: { members: ['Calculators'] } },
        }),
      ),
    );

    expect(result).toEqual({ reasons: [], ...LIST });
  });
});

describe('classifyFilter — flags', () => {
  it('reports a locked filter and keeps the type its clause maps to', () => {
    const result = classifyFilter(
      regular(textJaql({ members: ['Cell Phones'] }), { locked: true }),
    );

    expect(result).toEqual({ reasons: ['locked'], ...LIST });
  });

  it('reports a primary filter', () => {
    const result = classifyFilter(regular(textJaql({ all: true }, { isPrimary: true })));

    expect(result?.reasons).toEqual(['primary']);
  });

  it('lists locked before primary when both apply', () => {
    const result = classifyFilter(
      regular(textJaql({ all: true }, { isPrimary: true }), { locked: true }),
    );

    expect(result?.reasons).toEqual(['locked', 'primary']);
  });
});

describe('classifyFilter — not convertible', () => {
  it('returns null for a filter without a dimension', () => {
    expect(classifyFilter(regular(textJaql({ all: true }, { dim: undefined })))).toBeNull();
  });

  it('returns null for a cascading filter, on any of its levels', () => {
    const item = cascading([
      textJaql({ all: true }),
      textJaql({ all: true }, { dim: '[Brand.Brand]', title: 'Brand' }),
    ]);

    expect(classifyFilter(item)).toBeNull();
  });
});

describe('classifyFilter — Condition', () => {
  it.each([
    ['a text condition', textJaql({ contains: 'phone' })],
    [
      'a flat chain of text conditions',
      textJaql({ and: [{ contains: 'phone' }, { doesntContain: 'case' }] }),
    ],
    ['an exclusive numeric bound', numericJaql({ fromNotEqual: 100 })],
    ['a numeric between', numericJaql({ from: 100, to: 500, isBetween: true })],
    ['a one-sided numeric bound', numericJaql({ from: 100 })],
    ['a relative Last filter', dateJaql({ last: { count: 3, offset: 1 } })],
    [
      'a relative Next filter including the current period',
      dateJaql({ next: { count: 1, offset: 0 } }, { level: 'days' }),
    ],
    [
      'a This period filter',
      dateJaql({ last: { count: 1, offset: 0 }, isNotCurrentPeriod: false }, { level: 'months' }),
    ],
    ['a one-sided date bound', dateJaql({ from: '2020-01-01' }, { level: 'days' })],
    [
      'an exclusive date bound, which the backend stores with the advanced markers',
      dateJaql({ fromNotEqual: '2020-01-01', isAdvanced: true, custom: true }, { level: 'days' }),
    ],
  ])('maps %s to a Condition without a dialog', (_name, jaql) => {
    expect(classifyFilter(regular(jaql))).toEqual({ reasons: [], ...CONDITION });
  });
});

describe('classifyFilter — a filter that names only its dimension', () => {
  it.each([
    ['a relative Last filter', { last: { count: 3, offset: 1 } }, CONDITION],
    [
      'a date range',
      { from: '2020-01-01', to: '2020-12-31' },
      { widgetType: 'range', resetsToIncludeAll: false },
    ],
  ])('reads %s without a table or column', (_name, clause, expected) => {
    const jaql = dateJaql(clause, { table: undefined, column: undefined, level: 'days' });

    expect(classifyFilter(regular(jaql))).toEqual({ reasons: [], ...expected });
  });
});

describe('classifyFilter — what the widget cannot hold', () => {
  it('reports is within and creates an empty Condition', () => {
    const jaql = dateJaql({ last: { count: 1, offset: 1, anchor: '2013-12-04T00:00:00' } });

    expect(classifyFilter(regular(jaql))).toEqual({
      reasons: ['isWithin'],
      widgetType: 'condition',
      resetsToIncludeAll: true,
    });
  });

  it('reports a custom filter and creates an empty List', () => {
    const jaql = textJaql({ custom: true, isAdvanced: true, members: ['a'] });

    expect(classifyFilter(regular(jaql))).toEqual({ reasons: ['custom'], ...EMPTY_LIST });
  });

  it.each([
    [
      'a chain nested deeper than the widget edits',
      textJaql({ or: [{ and: [{ contains: 'a' }, { contains: 'b' }] }, { contains: 'c' }] }),
    ],
    [
      'a relative frame with a larger offset',
      dateJaql({ last: { count: 1, offset: 3 } }, { level: 'months' }),
    ],
    [
      'a relative frame at the minutes level',
      dateJaql({ last: { count: 2, offset: 1 } }, { level: 'minutes' }),
    ],
    ['a Top filter without a ranking measure', textJaql({ top: 5 })],
  ])('reports %s as unsupported and creates an empty List', (_name, jaql) => {
    expect(classifyFilter(regular(jaql))).toEqual({ reasons: ['unsupported'], ...EMPTY_LIST });
  });
});

describe('classifyFilter — Range and Rank', () => {
  const revenueRanking = {
    agg: 'sum',
    dim: '[Commerce.Revenue]',
    table: 'Commerce',
    column: 'Revenue',
    datatype: 'numeric',
  };

  it('maps a date range with two inclusive ends to a Range', () => {
    const jaql = dateJaql({ from: '2020-01-01', to: '2020-12-31' }, { level: 'days' });

    expect(classifyFilter(regular(jaql))).toEqual({
      reasons: [],
      widgetType: 'range',
      resetsToIncludeAll: false,
    });
  });

  it('maps a numeric from and to without isBetween to a Range', () => {
    const jaql = numericJaql({ from: 100, to: 500 });

    expect(classifyFilter(regular(jaql))?.widgetType).toBe('range');
  });

  it.each([
    ['a Top filter', { top: 5, by: revenueRanking, rankingMessage: 'Top 5 by Revenue' }],
    ['a Bottom filter', { bottom: 3, by: revenueRanking, rankingMessage: 'Bottom 3 by Revenue' }],
  ] as Array<[string, FilterClause]>)(
    'maps %s with a ranking measure to a Rank',
    (_name, clause) => {
      expect(classifyFilter(regular(textJaql(clause)))).toEqual({
        reasons: [],
        widgetType: 'rank',
        resetsToIncludeAll: false,
      });
    },
  );
});

describe('classifyFilter — background filter', () => {
  const background = { members: ['Cell Phones', 'GPS Devices'] };

  it('keeps the List type of a filter that has a background filter', () => {
    const jaql = textJaql({ members: ['Cell Phones'], filter: background });

    expect(classifyFilter(regular(jaql))).toEqual({ reasons: [], ...LIST });
  });

  it('keeps the Condition type of a filter that has a background filter', () => {
    const jaql = textJaql({ contains: 'phone', filter: background });

    expect(classifyFilter(regular(jaql))).toEqual({ reasons: [], ...CONDITION });
  });
});

describe('classifyFilter — several reasons', () => {
  it('lists locked, primary and custom in evaluation order', () => {
    const jaql = textJaql({ custom: true, isAdvanced: true, members: ['a'] }, { isPrimary: true });

    expect(classifyFilter(regular(jaql, { locked: true }))).toEqual({
      reasons: ['locked', 'primary', 'custom'],
      ...EMPTY_LIST,
    });
  });

  it('lists locked and primary before an unsupported filter', () => {
    const jaql = textJaql({ top: 5 }, { isPrimary: true });

    expect(classifyFilter(regular(jaql, { locked: true }))?.reasons).toEqual([
      'locked',
      'primary',
      'unsupported',
    ]);
  });
});
