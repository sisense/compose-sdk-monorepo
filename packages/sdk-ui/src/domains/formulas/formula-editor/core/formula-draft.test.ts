import {
  createAttribute,
  createDateDimension,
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
  withTokenNames,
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
const country = createAttribute({
  name: 'Country',
  type: 'text-attribute',
  expression: '[Commerce.Country]',
  dataSource,
});
const countryFilter = filterFactory.members(country, ['United States']);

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
    expect(
      applyFieldScopedFilters('[Revenue] > 0 AND ([Revenue] < 100)', { Revenue: revenueFilter }),
    ).toEqual({
      expression: '[Revenue] > 0 AND ([Revenue] < 100)',
      filterContext: { Revenue: revenueFilter },
    });
  });

  it('wraps the call around grouping parentheses that hold a nested call', () => {
    // The comma belongs to `PERCENTILE`, not to the group: the group is no measured value.
    expect(
      applyFieldScopedFilters('SUM(([Revenue] * PERCENTILE([Cost], 0.8)))', {
        Revenue: revenueFilter,
      }).expression,
    ).toBe('(SUM(([Revenue] * PERCENTILE([Cost], 0.8))), [csdkFilter0])');
  });

  it('wraps the call around grouping parentheses, and reads the filter back onto the token', () => {
    const formula = 'SUM(([Revenue] - 10) * 2)';
    const scoped = applyFieldScopedFilters(formula, { Revenue: revenueFilter });

    expect(scoped).toEqual({
      expression: '(SUM(([Revenue] - 10) * 2), [csdkFilter0])',
      filterContext: { csdkFilter0: revenueFilter },
    });
    expect(
      liftFieldScopedFilters(scoped.expression, { Revenue: revenue, ...scoped.filterContext }),
    ).toEqual({
      expression: formula,
      context: { Revenue: revenue },
      columnFilters: { Revenue: revenueFilter },
    });
  });

  it('keeps a measured value’s filter its own, also inside a call', () => {
    expect(
      applyFieldScopedFilters('CONTRIBUTION((SUM([Revenue]), [Country]))', {
        Country: countryFilter,
      }),
    ).toEqual({
      expression: 'CONTRIBUTION((SUM([Revenue]), [Country]))',
      filterContext: { Country: countryFilter },
    });
  });

  it('reads a token as a name, even one that holds parentheses', () => {
    const { expression } = applyFieldScopedFilters('SUM([Cost (USD] + [Revenue])', {
      Revenue: revenueFilter,
    });
    expect(expression).toBe('(SUM([Cost (USD] + [Revenue]), [csdkFilter0])');
  });

  it('reads a bracket inside a text value as text, also as the filter is read back', () => {
    // A quoted `[` opens no token: the call around `[Revenue]` still closes where it does.
    expect(
      applyFieldScopedFilters(
        "SUM(CASE WHEN [Cost] = '[' THEN [Revenue] ELSE 0 END) + SUM([Cost])",
        { Revenue: revenueFilter },
      ).expression,
    ).toBe("(SUM(CASE WHEN [Cost] = '[' THEN [Revenue] ELSE 0 END), [csdkFilter0]) + SUM([Cost])");
    // A quoted `]` closes none, neither on the way out nor on the way back in.
    const formula = "SUM(IF(LEN('a]') > 1, [Revenue], 0))";
    const scoped = applyFieldScopedFilters(formula, { Revenue: revenueFilter });
    expect(scoped.expression).toBe("SUM((IF(LEN('a]') > 1, [Revenue], 0), [csdkFilter0]))");
    expect(
      liftFieldScopedFilters(scoped.expression, { Revenue: revenue, ...scoped.filterContext }),
    ).toEqual({
      expression: formula,
      context: { Revenue: revenue },
      columnFilters: { Revenue: revenueFilter },
    });
  });

  it('keeps the filter of a field no call aggregates on its own entry, and takes no key for it', () => {
    // `[Country]` already filters the measured value, as Fusion's own editor writes one.
    expect(
      applyFieldScopedFilters('(SUM([Revenue]), [Country])', { Country: countryFilter }),
    ).toEqual({
      expression: '(SUM([Revenue]), [Country])',
      filterContext: { Country: countryFilter },
    });
    expect(
      applyFieldScopedFilters('(SUM([Revenue]), [Country])', {
        Country: countryFilter,
        Revenue: revenueFilter,
      }),
    ).toEqual({
      expression: '((SUM([Revenue]), [csdkFilter0]), [Country])',
      filterContext: { Country: countryFilter, csdkFilter0: revenueFilter },
    });
  });

  it('keeps the filter of a dimension of a scope function or RANK on its own entry, in any letter case, which reads back', () => {
    for (const formula of [
      '(SUM([Revenue]), ALL([Country]))',
      '(SUM([Revenue]), NEXT([Country]))',
      '(SUM([Revenue]), PREV([Country]))',
      '(SUM([Revenue]), NOW([Country]))',
      'RANK(SUM([Revenue]), "ASC", "1224", [Country])',
      'Rank(SUM([Revenue]), "ASC", "1224", [Country])',
    ]) {
      const written = applyFieldScopedFilters(formula, { Country: countryFilter });

      expect(written).toEqual({ expression: formula, filterContext: { Country: countryFilter } });
      expect(
        liftFieldScopedFilters(formula, { Revenue: revenue, ...written.filterContext })
          .columnFilters,
      ).toEqual({ Country: countryFilter });
    }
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

  it('sends a measured value’s own filter token with the filter in its entry, as Fusion stores one', () => {
    const measure = draftToMeasure(
      {
        title: 'US revenue',
        expression: '(SUM([Revenue]), [Country])',
        context: {},
        columnFilters: { Country: countryFilter },
      },
      [...columns, { name: 'Country', type: 'text', element: country }],
    );
    const jaql = measure.jaql(true) as { formula: string; context: Record<string, object> };

    expect(jaql.formula).toBe('(SUM([Revenue]), [Country])');
    expect(jaql.context['[Country]']).toMatchObject({
      dim: '[Commerce.Country]',
      filter: { members: ['United States'] },
    });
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

  describe('of a calculated dimension', () => {
    const date = createDateDimension({
      name: 'Date',
      expression: '[Commerce.Date (Calendar)]',
      dataSource,
    });
    const withDate: FormulaColumn[] = [
      ...columns,
      { name: 'Date', type: 'datetime', element: date },
    ];
    const nextDay = { title: 'Next day', expression: 'ADDDAYS([Date], 1)', context: {} };

    it('hands a host the date as the raw column, not its year', () => {
      const measure = draftToMeasure(nextDay, withDate, 'calculatedDimension');

      expect(measure.context['[Date]'].jaql()).toEqual({
        jaql: {
          title: 'Date',
          dim: '[Commerce.Date (Calendar)]',
          datatype: 'datetime',
          table: 'Commerce',
          column: 'Date',
        },
      });
      // What the preview queries.
      const previewed = draftToAttribute(nextDay, withDate).jaql(true) as {
        context: Record<string, unknown>;
      };
      expect(measure.context['[Date]'].jaql(true)).toEqual(previewed.context['[Date]']);
    });

    it('hands on every other entry as the same element', () => {
      const measure = draftToMeasure(
        { ...nextDay, expression: 'ADDDAYS([Date], [Cost])' },
        withDate,
        'calculatedDimension',
      );
      expect(measure.context['[Cost]']).toBe(cost);
    });

    it('leaves a measure’s date as it was', () => {
      const measure = draftToMeasure({ ...nextDay, expression: 'COUNT([Date])' }, withDate);
      expect(measure.context['[Date]']).toBe(date);
    });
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

  it('keeps a measured value that filters another column as written, its filter on its own token', () => {
    const lifted = liftFieldScopedFilters('(SUM([Cost]), [Revenue filter])', {
      Cost: cost,
      'Revenue filter': revenueFilter,
    });

    expect(lifted).toEqual({
      expression: '(SUM([Cost]), [Revenue filter])',
      context: { Cost: cost, 'Revenue filter': revenue },
      columnFilters: { 'Revenue filter': revenueFilter },
    });
  });

  it('reads a filter on a measured value’s own filter token back onto it, and writes the same text', () => {
    const formula = '(SUM([Revenue]), [Country])';
    const written = applyFieldScopedFilters(formula, { Country: countryFilter });
    const read = liftFieldScopedFilters(written.expression, {
      Revenue: revenue,
      Country: country,
      ...written.filterContext,
    });

    expect(written.expression).toBe(formula);
    expect(read).toEqual({
      expression: formula,
      context: { Revenue: revenue, Country: country },
      columnFilters: { Country: countryFilter },
    });
    expect(applyFieldScopedFilters(read.expression, read.columnFilters)).toEqual(written);
  });

  it('still writes an aggregated token’s filter as a measured value of its own, and lifts it back', () => {
    const written = applyFieldScopedFilters('SUM([Revenue])', { Revenue: revenueFilter });

    expect(written.expression).toBe('(SUM([Revenue]), [csdkFilter0])');
    expect(
      liftFieldScopedFilters(written.expression, { Revenue: revenue, ...written.filterContext }),
    ).toEqual({
      expression: 'SUM([Revenue])',
      context: { Revenue: revenue },
      columnFilters: { Revenue: revenueFilter },
    });
  });

  it('leaves as written a filter on a token some call aggregates, and an Include all one', () => {
    expect(liftFieldScopedFilters('SUM([Revenue US])', { 'Revenue US': revenueFilter })).toEqual({
      expression: 'SUM([Revenue US])',
      context: { 'Revenue US': revenueFilter },
      columnFilters: {},
    });
    const includeAll = filterFactory.members(country, []);
    expect(
      liftFieldScopedFilters('(SUM([Revenue]), [Country])', {
        Revenue: revenue,
        Country: includeAll,
      }),
    ).toEqual({
      expression: '(SUM([Revenue]), [Country])',
      context: { Revenue: revenue, Country: includeAll },
      columnFilters: {},
    });
  });

  it('leaves a filter whose other uses could not be lifted', () => {
    const expression = `${stored} + COUNT([Revenue filter])`;
    const lifted = liftFieldScopedFilters(expression, {
      Revenue: revenue,
      Cost: cost,
      'Revenue filter': revenueFilter,
    });

    expect(lifted.expression).toBe(expression);
    expect(lifted.columnFilters).toEqual({});
  });

  it('lifts a token filter only when writing it back wraps the same calls', () => {
    const written = applyFieldScopedFilters('SUM([Revenue]) - AVG([Revenue])', {
      Revenue: revenueFilter,
    });
    expect(
      liftFieldScopedFilters(written.expression, { Revenue: revenue, ...written.filterContext }),
    ).toEqual({
      expression: 'SUM([Revenue]) - AVG([Revenue])',
      context: { Revenue: revenue },
      columnFilters: { Revenue: revenueFilter },
    });

    // On the Revenue token, either filter would wrap both calls on the next Apply.
    const otherFilter = filterFactory.lessThan(revenue, 50);
    for (const expression of [
      '(SUM([Revenue]), [csdkFilter0]) + SUM([Revenue])',
      '(SUM([Revenue]), [csdkFilter0]) + (AVG([Revenue]), [csdkFilter1])',
    ]) {
      const lifted = liftFieldScopedFilters(expression, {
        Revenue: revenue,
        csdkFilter0: revenueFilter,
        csdkFilter1: otherFilter,
      });

      expect(lifted.expression).toBe(expression);
      expect(lifted.columnFilters).not.toHaveProperty('Revenue');
      expect(applyFieldScopedFilters(lifted.expression, lifted.columnFilters).expression).toBe(
        expression,
      );
    }
  });

  it('takes an Include all filter off the formula without putting it on the token', () => {
    const lifted = liftFieldScopedFilters('(SUM([Revenue]), [Revenue filter])', {
      Revenue: revenue,
      'Revenue filter': filterFactory.members(revenue, []),
    });

    expect(lifted.expression).toBe('SUM([Revenue])');
    expect(lifted.columnFilters).toEqual({});
    expect(Object.keys(lifted.context)).toEqual(['Revenue']);

    // Even beside another call on Revenue: it does not come back on the token to wrap that call.
    const mixed = liftFieldScopedFilters('(SUM([Revenue]), [Revenue filter]) + AVG([Revenue])', {
      Revenue: revenue,
      'Revenue filter': filterFactory.members(revenue, []),
    });

    expect(mixed.expression).toBe('SUM([Revenue]) + AVG([Revenue])');
    expect(mixed.columnFilters).toEqual({});
    expect(Object.keys(mixed.context)).toEqual(['Revenue']);
  });
});

describe('square brackets in token names', () => {
  const salesEu = measureFactory.customFormula('Sales [EU]', 'SUM([Revenue])', {
    '[Revenue]': revenue,
  });

  it('sends a name that holds brackets under a key without them, the entry as it is', () => {
    const measure = draftToMeasure(
      {
        title: 'Share',
        expression: '[Sales [EU]] / SUM([Cost])',
        context: { 'Sales [EU]': salesEu },
      },
      columns,
    );

    expect(measure.expression).toBe('[Sales (EU)] / SUM([Cost])');
    expect(Object.keys(measure.context).sort()).toEqual(['[Cost]', '[Sales (EU)]']);
    expect(measure.context['[Sales (EU)]']).toBe(salesEu);
  });

  it('keeps that key apart from a name the formula already holds', () => {
    const other = measureFactory.customFormula('Sales (EU)', 'SUM([Cost])', { '[Cost]': cost });
    const measure = draftToMeasure(
      {
        title: '',
        expression: '[Sales [EU]] - [Sales (EU)]',
        context: { 'Sales [EU]': salesEu, 'Sales (EU)': other },
      },
      columns,
    );

    expect(measure.expression).toBe('[Sales (EU) 1] - [Sales (EU)]');
    expect(measure.context['[Sales (EU) 1]']).toBe(salesEu);
    expect(measure.context['[Sales (EU)]']).toBe(other);
  });

  it('scopes a filter on such a token and sends it without brackets', () => {
    const named: FormulaColumn[] = [{ name: 'Revenue [USD]', type: 'numeric', element: revenue }];
    const measure = draftToMeasure(
      {
        title: '',
        expression: 'SUM([Revenue [USD]]) * 2',
        context: {},
        columnFilters: { 'Revenue [USD]': revenueFilter },
      },
      named,
    );

    expect(measure.expression).toBe('(SUM([Revenue (USD)]), [csdkFilter0]) * 2');
    expect(measure.context['[Revenue (USD)]']).toBe(revenue);
    expect(measure.context['[csdkFilter0]']).toBe(revenueFilter);
  });

  it('scopes a filter only on whole tokens, not on a name inside another token', () => {
    const { expression } = applyFieldScopedFilters('SUM([Sales [EU]]) + SUM([EU])', {
      EU: revenueFilter,
    });

    expect(expression).toBe('SUM([Sales [EU]]) + (SUM([EU]), [csdkFilter0])');
  });

  it('lifts a token filter back when its key also reads inside another token’s name', () => {
    const costFilter = filterFactory.greaterThan(cost, 1);
    const other = measureFactory.customFormula('X [Cost filter]', 'SUM([Cost])', {
      '[Cost]': cost,
    });
    const lifted = liftFieldScopedFilters('(SUM([Cost]), [Cost filter]) + [X [Cost filter]]', {
      Cost: cost,
      'Cost filter': costFilter,
      'X [Cost filter]': other,
    });

    expect(lifted.expression).toBe('SUM([Cost]) + [X [Cost filter]]');
    expect(lifted.columnFilters).toEqual({ Cost: costFilter });
  });

  it('does the same for a calculated dimension', () => {
    const named: FormulaColumn[] = [{ name: 'Cost [USD]', type: 'numeric', element: cost }];
    const jaql = draftToAttribute(
      {
        title: '',
        expression: "CASE WHEN [Cost [USD]] < 50 THEN 'Low' ELSE 'High' END",
        context: {},
      },
      named,
    ).jaql(true) as { formula: string; context: Record<string, unknown> };

    expect(jaql.formula).toBe("CASE WHEN [Cost (USD)] < 50 THEN 'Low' ELSE 'High' END");
    expect(Object.keys(jaql.context)).toEqual(['[Cost (USD)]']);
  });
});

describe('withTokenNames', () => {
  it('renames a name whose brackets do not nest, in text, context and filters, not inside a text value', () => {
    const odd = measureFactory.customFormula('Sales [EU', 'SUM([Revenue])', {
      '[Revenue]': revenue,
    });
    const incoming = withTokenNames(
      "[Sales [EU] + LEN('[Sales [EU]')",
      { 'Sales [EU': odd },
      { 'Sales [EU': revenueFilter },
    );

    expect(incoming.expression).toBe("[Sales (EU] + LEN('[Sales [EU]')");
    expect(incoming.context).toEqual({ 'Sales (EU': odd });
    expect(incoming.filters).toEqual({ 'Sales (EU': revenueFilter });
  });

  it('keeps the new name clear of the names given as reserved, such as the host’s columns', () => {
    const incoming = withTokenNames('[Sales [EU] + [Sales (EU]', { 'Sales [EU': revenue }, {}, [
      'Sales (EU',
    ]);

    expect(incoming.expression).toBe('[Sales (EU 1] + [Sales (EU]');
    expect(incoming.context).toEqual({ 'Sales (EU 1': revenue });
  });

  it('leaves a whole token naming an entry that nests, even when an odd name starts like it', () => {
    const incoming = withTokenNames(
      '[Sales [EU]] + [Sales [EU]',
      { 'Sales [EU': revenue, 'Sales [EU]': cost },
      {},
    );

    expect(incoming.expression).toBe('[Sales [EU]] + [Sales (EU]');
    expect(incoming.context).toEqual({ 'Sales (EU': revenue, 'Sales [EU]': cost });
  });

  it('leaves a whole token naming a reserved name, such as a column, the same way', () => {
    const incoming = withTokenNames('[Sales [EU]] + [Sales [EU]', { 'Sales [EU': revenue }, {}, [
      'Sales [EU]',
    ]);

    expect(incoming.expression).toBe('[Sales [EU]] + [Sales (EU]');
    expect(incoming.context).toEqual({ 'Sales (EU': revenue });
  });

  it('keeps names that nest, and the objects themselves', () => {
    const context = { 'Sales [EU]': revenue };
    const filters = {};
    const incoming = withTokenNames('[Sales [EU]] * 2', context, filters);

    expect(incoming.expression).toBe('[Sales [EU]] * 2');
    expect(incoming.context).toBe(context);
    expect(incoming.filters).toBe(filters);
  });
});
