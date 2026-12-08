import { createAttribute } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import type { FormulaColumn, FunctionEntry } from '../types';
import { validateFormula } from './client-validation';

const catalog: FunctionEntry[] = [
  { name: 'Sum', displayName: 'Sum', group: 'math', signatures: [], description: '' },
];
const column = (name: string): FormulaColumn => ({
  name,
  type: 'numeric',
  element: createAttribute({
    name,
    type: 'numeric-attribute',
    expression: `[Commerce.${name}]`,
    dataSource: { title: 'Sample ECommerce', live: false },
  }),
});
const columns = [
  column('Cost'),
  column('My Formula (new name)'),
  column('Cost (USD'),
  column('Sales [EU]'),
];

const errors = (text: string) =>
  validateFormula(text, catalog, columns)
    .filter((d) => d.severity === 'error')
    .map((d) => d.message);

describe('validateFormula', () => {
  it('reads a token as a name, whatever it holds', () => {
    expect(errors('[My Formula (new name)] * 2')).toEqual([]);
    expect(errors('Sum([Cost (USD])')).toEqual([]);
  });

  it('reads square brackets that nest inside a token as part of its name', () => {
    expect(errors('Sum([Sales [EU]]) * 2')).toEqual([]);
    expect(errors('Sum([Sales [EU]) * 2')).toEqual(['Unclosed bracket']);
  });

  it('reads a keyword before a parenthesis as a group, not a call', () => {
    expect(errors('Sum([Cost]) > 1 AND (Sum([Cost]) < 2)')).toEqual([]);
    expect(errors('CASE WHEN (Sum([Cost]) > 0) THEN (1) ELSE 0 END')).toEqual([]);
  });

  it('still finds an unknown function outside tokens and strings', () => {
    expect(errors('Foo([Cost])')).toEqual(['Unknown function "Foo"']);
    expect(errors("Sum([Cost]) + 'Avg('")).toEqual([]);
  });

  it('quotes a column it does not know in brackets', () => {
    expect(validateFormula('[Costs]', catalog, columns)).toEqual([
      expect.objectContaining({ severity: 'warning', message: 'Unknown column [Costs]' }),
    ]);
  });

  it('reads a bracket inside a text value as text, and still checks the token after it', () => {
    expect(validateFormula("'a[b' + [Cost]", catalog, columns)).toEqual([]);
    expect(validateFormula("'a[b' + [Costs]", catalog, columns)).toEqual([
      expect.objectContaining({
        from: 8,
        to: 15,
        severity: 'warning',
        message: 'Unknown column [Costs]',
      }),
    ]);
  });

  it('knows a column only by its exact name, as the context resolves it', () => {
    expect(validateFormula('[cost]', catalog, columns)).toEqual([
      expect.objectContaining({ severity: 'warning', message: 'Unknown column [cost]' }),
    ]);
  });

  it('warns about a column written without its brackets', () => {
    expect(validateFormula('Sum(Cost) + 1', catalog, columns)).toEqual([
      { from: 4, to: 8, severity: 'warning', message: 'Cost is a column. Write it as [Cost].' },
    ]);
  });

  it('takes the longest column name, and leaves calls, tokens and strings alone', () => {
    const named = [...columns, column('Total Cost')];
    const messages = (text: string) => validateFormula(text, catalog, named).map((d) => d.message);

    expect(messages('Sum(Total Cost)')).toEqual([
      'Total Cost is a column. Write it as [Total Cost].',
    ]);
    expect(messages("Sum([Cost]) + 'Cost'")).toEqual([]);
    expect(messages('Costs + CostX')).toEqual([]);
  });

  it('reports unbalanced parentheses and brackets', () => {
    expect(errors('Sum([Cost]')).toEqual(['Unclosed parenthesis']);
    expect(errors('Sum([Cost)')).toEqual(['Unclosed bracket']);
    expect(errors('Sum(Cost])')).toEqual(['Unmatched "]"']);
    expect(errors('Sum([Cost]))')).toEqual(['Unmatched ")"']);
  });
});

describe('validateFormula and the output type', () => {
  const concat: FunctionEntry = {
    name: 'Concat',
    displayName: 'Concat',
    group: 'text',
    signatures: [],
    description: '',
  };
  const allFunctions = [...catalog, concat];
  const messages = (
    text: string,
    offered: FunctionEntry[],
    outputType: 'measure' | 'calculatedDimension',
  ) =>
    validateFormula(text, offered, columns, { allFunctions, outputType })
      .filter((d) => d.severity === 'error')
      .map((d) => d.message);

  it('names a function the other output type has as not available here', () => {
    // A calculated dimension offers no aggregations, a measure no text functions.
    expect(messages('Sum([Cost])', [concat], 'calculatedDimension')).toEqual([
      'Sum is not available in a calculated dimension',
    ]);
    expect(messages("Concat([Cost], 'x')", catalog, 'measure')).toEqual([
      'Concat is not available in a measure',
    ]);
  });

  it('names Like as not available in a measure: Like( is a call, not a keyword', () => {
    const like: FunctionEntry = { ...concat, name: 'Like', displayName: 'Like' };
    expect(
      validateFormula("Sum(Like([Cost], 'A%'))", catalog, columns, {
        allFunctions: [...allFunctions, like],
        outputType: 'measure',
      }).map((d) => d.message),
    ).toEqual(['Like is not available in a measure']);
  });

  it('still calls a name no catalogue has unknown', () => {
    expect(messages('Summ([Cost])', [concat], 'calculatedDimension')).toEqual([
      'Unknown function "Summ"',
    ]);
  });
});
