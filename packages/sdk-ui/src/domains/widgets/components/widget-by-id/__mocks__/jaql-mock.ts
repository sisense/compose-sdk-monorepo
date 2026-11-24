import type { BaseJaql, FormulaJaql } from '@sisense/sdk-data';

export const jaqlMock = {
  ageRange: {
    dim: '[Commerce.Age Range]',
    title: 'AgeRange',
  } as BaseJaql,
  category: {
    dim: '[Commerce.Category]',
    title: 'Category',
    sort: 'desc',
  } as BaseJaql,
  costAggregated: {
    dim: '[Commerce.Cost]',
    title: 'TotalCost',
    agg: 'sum',
    sort: 'asc',
  } as BaseJaql,
  cost: {
    dim: '[Commerce.Cost]',
    title: 'Cost',
    sort: 'asc',
  } as BaseJaql,
  date: {
    dim: '[Commerce.Date (Calendar)',
    datatype: 'datetime',
    title: 'DateYears',
    level: 'years',
    sort: 'desc',
  } as BaseJaql,
  constant1: {
    formula: '0',
    title: '0',
  } as FormulaJaql,
  constant2: {
    formula: '75',
    title: '75',
  } as FormulaJaql,
  formula: {
    formula: 'sum([Cost])',
    title: 'sum([Cost])',
    sort: 'asc',
    context: {
      '[Cost]': {
        dim: '[Commerce.Cost]',
        title: 'Cost',
      } as BaseJaql,
    },
  } as FormulaJaql,
  calculatedDimension: {
    type: 'calculated_dimension',
    formula: "IF([844DC-5D4] > 1000, 'High', 'Low')",
    title: 'Formula',
    context: {
      '[844DC-5D4]': {
        dim: '[Commerce.Revenue]',
        datatype: 'numeric',
        title: 'Revenue',
      } as BaseJaql,
    },
  } as FormulaJaql,
};
