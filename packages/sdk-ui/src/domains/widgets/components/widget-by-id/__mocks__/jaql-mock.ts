import { type BaseJaql, type FormulaJaql, JaqlSortDirection } from '@sisense/sdk-data';

export const jaqlMock = {
  ageRange: {
    dim: '[Commerce.Age Range]',
    table: 'Commerce',
    column: 'Age Range',
    datatype: 'numeric',
    title: 'AgeRange',
  } satisfies BaseJaql,
  category: {
    dim: '[Commerce.Category]',
    table: 'Commerce',
    column: 'Category',
    datatype: 'numeric',
    title: 'Category',
    sort: 'desc',
  } satisfies BaseJaql,
  costAggregated: {
    dim: '[Commerce.Cost]',
    table: 'Commerce',
    column: 'Cost',
    datatype: 'numeric',
    title: 'TotalCost',
    agg: 'sum',
    sort: 'asc',
  } satisfies BaseJaql,
  cost: {
    dim: '[Commerce.Cost]',
    table: 'Commerce',
    column: 'Cost',
    datatype: 'numeric',
    title: 'Cost',
    sort: 'asc',
  } satisfies BaseJaql,
  date: {
    dim: '[Commerce.Date (Calendar)',
    table: 'Commerce',
    column: 'Date',
    datatype: 'datetime',
    title: 'DateYears',
    level: 'years',
    sort: 'desc',
  } satisfies BaseJaql,
  constant1: {
    formula: '0',
    title: '0',
  } satisfies FormulaJaql,
  constant2: {
    formula: '75',
    title: '75',
  } satisfies FormulaJaql,
  formula: {
    formula: 'sum([Cost])',
    title: 'sum([Cost])',
    sort: JaqlSortDirection.ASC,
    context: {
      '[Cost]': {
        dim: '[Commerce.Cost]',
        table: 'Commerce',
        column: 'Cost',
        datatype: 'numeric',
        title: 'Cost',
      } satisfies BaseJaql,
    },
  } satisfies FormulaJaql,
  calculatedDimension: {
    type: 'calculated_dimension',
    formula: "IF([844DC-5D4] > 1000, 'High', 'Low')",
    title: 'Formula',
    context: {
      '[844DC-5D4]': {
        dim: '[Commerce.Revenue]',
        table: 'Commerce',
        column: 'Revenue',
        datatype: 'numeric',
        title: 'Revenue',
      } satisfies BaseJaql,
    },
  } satisfies FormulaJaql,
};
