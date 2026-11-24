import {
  createAttribute,
  createDimensionalElementFromJaql,
  type Filter,
  filterFactory,
  isRankingFilter,
  measureFactory,
} from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import type { FormulaColumn } from '../types';
import {
  applyFieldScopedFilters,
  buildContext,
  draftToAttribute,
  draftToMeasure,
  extractTokenNames,
  liftFieldScopedFilters,
} from './formula-draft';

const dataSource = { title: 'Sample ECommerce', live: false };
const revenue = createAttribute({
  name: 'Revenue',
  type: 'numeric-attribute',
  expression: '[Commerce.Revenue]',
  dataSource,
});
const cost = createAttribute({
  name: 'Cost',
  type: 'numeric-attribute',
  expression: '[Commerce.Cost]',
  dataSource,
});
const columns: FormulaColumn[] = [
  { name: 'Revenue', type: 'numeric', element: revenue },
  { name: 'Cost', type: 'numeric', element: cost },
];
const revenueFilter = filterFactory.greaterThan(revenue, 100);

describe('extractTokenNames', () => {
  it('reads the tokens as the editor does: a bracket inside a text value hides no token after it', () => {
    expect(extractTokenNames("CONCAT('a[b', [Cost])")).toEqual(['Cost']);
    expect(extractTokenNames("[Revenue] + LEN('[x]') + [Cost] + [Revenue]")).toEqual([
      'Revenue',
      'Cost',
    ]);
  });

  it('puts such a token in the context, so the formula still saves and previews', () => {
    expect(buildContext("CONCAT('a[b', [Cost])", columns)).toEqual({ Cost: cost });
  });
});

describe('applyFieldScopedFilters', () => {
  it('scopes only the filtered field’s own aggregation, not the whole formula', () => {
    const { expression, filterContext } = applyFieldScopedFilters('SUM([Revenue]) - SUM([Cost])', {
      Revenue: revenueFilter,
    });
    expect(expression).toBe('(SUM([Revenue]), [csdkFilter0]) - SUM([Cost])');
    expect(filterContext.csdkFilter0).toBe(revenueFilter);
  });

  it('wraps the innermost aggregation for nested calls', () => {
    const { expression } = applyFieldScopedFilters('PASTYEAR(SUM([Revenue]))', {
      Revenue: revenueFilter,
    });
    expect(expression).toBe('PASTYEAR((SUM([Revenue]), [csdkFilter0]))');
  });

  it('wraps only the outer call when one occurrence sits inside another', () => {
    const { expression } = applyFieldScopedFilters('SUM([Revenue] + AVG([Revenue]))', {
      Revenue: revenueFilter,
    });
    expect(expression).toBe('(SUM([Revenue] + AVG([Revenue])), [csdkFilter0])');
  });

  it('reads a keyword before a parenthesis as a group, not a call to wrap', () => {
    const { expression } = applyFieldScopedFilters('[Revenue] > 0 AND ([Revenue] < 100)', {
      Revenue: revenueFilter,
    });
    expect(expression).toBe('([Revenue] > 0 AND ([Revenue] < 100), [csdkFilter0])');
  });

  it('reads a token as a name, even one that holds parentheses', () => {
    const { expression } = applyFieldScopedFilters('SUM([Cost (USD] + [Revenue])', {
      Revenue: revenueFilter,
    });
    expect(expression).toBe('(SUM([Cost (USD] + [Revenue]), [csdkFilter0])');
  });

  it('falls back to whole-formula scoping for a bare field reference', () => {
    const { expression } = applyFieldScopedFilters('[Revenue]', { Revenue: revenueFilter });
    expect(expression).toBe('([Revenue], [csdkFilter0])');
  });

  it('leaves out the filter of a token the formula no longer has, rather than filter it all', () => {
    // `SUM([Revenue]) - SUM([Cost])` with `[Revenue]` filtered, and `SUM([Revenue]) - ` then deleted.
    const { expression, filterContext } = applyFieldScopedFilters('SUM([Cost])', {
      Revenue: revenueFilter,
    });
    expect(expression).toBe('SUM([Cost])');
    expect(filterContext).toEqual({});
  });

  it('returns the expression unchanged when there are no filters', () => {
    const { expression, filterContext } = applyFieldScopedFilters('SUM([Revenue])', {});
    expect(expression).toBe('SUM([Revenue])');
    expect(Object.keys(filterContext)).toHaveLength(0);
  });

  it('leaves out an Include all filter, which constrains nothing', () => {
    const { expression, filterContext } = applyFieldScopedFilters('SUM([Revenue])', {
      Revenue: filterFactory.members(revenue, []),
    });
    expect(expression).toBe('SUM([Revenue])');
    expect(filterContext).toEqual({});
  });
});

describe('draftToAttribute', () => {
  it('makes the formula a calculated dimension, its tokens in the context', () => {
    const attribute = draftToAttribute(
      { title: '', expression: "CASE WHEN [Cost] < 50 THEN 'Low' ELSE 'High' END", context: {} },
      columns,
    );
    const jaql = attribute.jaql(true) as { formula: string; context: Record<string, unknown> };

    expect(attribute.name).toBe('Custom formula');
    expect(jaql.formula).toBe("CASE WHEN [Cost] < 50 THEN 'Low' ELSE 'High' END");
    expect(Object.keys(jaql.context)).toEqual(['[Cost]']);
  });
});

describe('draftToMeasure', () => {
  it('embeds a chip filter scoping only the filtered term and includes it in the context', () => {
    const measure = draftToMeasure(
      {
        title: 'Profit',
        expression: 'SUM([Revenue]) - SUM([Cost])',
        context: {},
        columnFilters: { Revenue: revenueFilter },
      },
      columns,
    );
    expect(measure.expression).toBe('(SUM([Revenue]), [csdkFilter0]) - SUM([Cost])');
    // Context holds both field references and the embedded filter.
    expect(measure.context['[Revenue]']).toBeDefined();
    expect(measure.context['[Cost]']).toBeDefined();
    expect(measure.context['[csdkFilter0]']).toBe(revenueFilter);
  });

  it('keeps a filter the formula already holds when it adds a token filter', () => {
    // A filter on the whole formula reads back as written: it is not lifted onto a token.
    const kept = filterFactory.lessThan(cost, 50);
    const measure = draftToMeasure(
      {
        title: 'Profit',
        expression: '(SUM([Revenue]) - SUM([Cost]), [csdkFilter0])',
        context: { csdkFilter0: kept },
        columnFilters: { Revenue: revenueFilter },
      },
      columns,
    );
    expect(measure.expression).toBe(
      '((SUM([Revenue]), [csdkFilter1]) - SUM([Cost]), [csdkFilter0])',
    );
    expect(measure.context['[csdkFilter0]']).toBe(kept);
    expect(measure.context['[csdkFilter1]']).toBe(revenueFilter);
  });

  it('keeps a token filter ranked by a formula through JAQL, both ways, as Fusion stores it', () => {
    const brand = createAttribute({
      name: 'Brand',
      type: 'text-attribute',
      expression: '[Commerce.Brand]',
      dataSource,
    });
    const perUnit = measureFactory.customFormula('SUM([Revenue]) / 2', 'SUM([Revenue]) / 2', {
      Revenue: revenue,
    });
    const measure = draftToMeasure(
      {
        title: 'Brands',
        expression: 'COUNT([Brand])',
        context: { Brand: brand },
        columnFilters: { Brand: filterFactory.topRanking(brand, perUnit, 10) },
      },
      columns,
    );

    // Out: the filter's `by` carries the formula with its own context.
    const stored = (measure.jaql(true) as { context: Record<string, { filter: object }> }).context[
      '[csdkFilter0]'
    ];
    expect(stored.filter).toEqual({
      top: 10,
      by: expect.objectContaining({
        formula: 'SUM([Revenue]) / 2',
        context: { '[Revenue]': expect.objectContaining({ dim: '[Commerce.Revenue]' }) },
      }),
    });

    // In: the same JAQL reads back as a ranking by that formula.
    const read = createDimensionalElementFromJaql(stored as never) as Filter;
    expect(isRankingFilter(read)).toBe(true);
    const by = isRankingFilter(read) ? read.measure : undefined;
    expect(by && 'expression' in by && by.expression).toBe('SUM([Revenue]) / 2');
  });

  it('builds a plain custom formula when no filters are present', () => {
    const measure = draftToMeasure(
      {
        title: 'Profit',
        expression: 'SUM([Revenue]) - SUM([Cost])',
        context: {},
        columnFilters: {},
      },
      columns,
    );
    expect(measure.expression).toBe('SUM([Revenue]) - SUM([Cost])');
  });
});

describe('liftFieldScopedFilters', () => {
  // A token filter as the instance returns it: the measured value applyFieldScopedFilters wrote,
  // its filter now under a key of the instance's, read back as a name.
  const stored = applyFieldScopedFilters('SUM([Revenue]) - SUM([Cost])', {
    Revenue: revenueFilter,
  }).expression.replace('[csdkFilter0]', '[Revenue filter]');

  it('turns a token filter stored as a measured value back into a filter on the token', () => {
    const lifted = liftFieldScopedFilters(stored, {
      Revenue: revenue,
      Cost: cost,
      'Revenue filter': revenueFilter,
    });

    expect(lifted.expression).toBe('SUM([Revenue]) - SUM([Cost])');
    expect(lifted.columnFilters).toEqual({ Revenue: revenueFilter });
    expect(Object.keys(lifted.context)).toEqual(['Revenue', 'Cost']);
  });

  it('leaves a measured value that filters another column as it is written', () => {
    const lifted = liftFieldScopedFilters('(SUM([Cost]), [Revenue filter])', {
      Cost: cost,
      'Revenue filter': revenueFilter,
    });

    expect(lifted.expression).toBe('(SUM([Cost]), [Revenue filter])');
    expect(lifted.columnFilters).toEqual({});
    expect(lifted.context['Revenue filter']).toBe(revenueFilter);
  });

  it('leaves a filter whose other uses could not be lifted', () => {
    const expression = `${stored} + [Revenue filter]`;
    const lifted = liftFieldScopedFilters(expression, {
      Revenue: revenue,
      Cost: cost,
      'Revenue filter': revenueFilter,
    });

    expect(lifted.expression).toBe(expression);
    expect(lifted.columnFilters).toEqual({});
  });

  it('takes an Include all filter off the formula without putting it on the token', () => {
    const lifted = liftFieldScopedFilters('(SUM([Revenue]), [Revenue filter])', {
      Revenue: revenue,
      'Revenue filter': filterFactory.members(revenue, []),
    });

    expect(lifted.expression).toBe('SUM([Revenue])');
    expect(lifted.columnFilters).toEqual({});
    expect(Object.keys(lifted.context)).toEqual(['Revenue']);
  });
});
