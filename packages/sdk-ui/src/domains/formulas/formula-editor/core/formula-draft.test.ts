import { createAttribute, filterFactory } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import type { FormulaColumn } from '../types';
import { applyFieldScopedFilters, draftToMeasure, liftFieldScopedFilters } from './formula-draft';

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

  it('returns the expression unchanged when there are no filters', () => {
    const { expression, filterContext } = applyFieldScopedFilters('SUM([Revenue])', {});
    expect(expression).toBe('SUM([Revenue])');
    expect(Object.keys(filterContext)).toHaveLength(0);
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
});
