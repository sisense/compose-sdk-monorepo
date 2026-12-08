import { describe, expect, it } from 'vitest';

import type { FormulaColumn, FunctionEntry } from '../types';
import {
  buildExplainUserPrompt,
  buildFormulaSystemPrompt,
  buildFormulaUserPrompt,
  parseFormulaResponse,
} from './formula-ai-prompt';

const columns: FormulaColumn[] = [
  // element is unused by prompt building; a minimal stand-in keeps the test focused.
  { name: 'Revenue', type: 'numeric', element: {} as FormulaColumn['element'] },
  { name: 'Country', type: 'text', element: {} as FormulaColumn['element'] },
];
const catalog: FunctionEntry[] = [
  {
    name: 'SUM',
    displayName: 'Sum',
    group: 'math',
    signatures: [{ params: '([numeric field])' }],
    description: 'Sums values.',
  },
  {
    name: 'RANK',
    displayName: 'Rank',
    group: 'statistical',
    signatures: [{ params: '(aggregation)' }, { params: '(aggregation, "ASC/DESC")' }],
    description: 'Ranks values.',
  },
  {
    name: 'NEXT',
    displayName: 'Next',
    group: 'datetime',
    signatures: [{ params: '([date field], N)' }],
    description: 'Returns the next member.',
    scopeOnly: true,
  },
];

describe('buildFormulaSystemPrompt', () => {
  it('grounds the prompt in the real columns and functions', () => {
    const prompt = buildFormulaSystemPrompt({ columns, catalog, outputType: 'measure' });
    expect(prompt).toContain('[Revenue] (numeric)');
    expect(prompt).toContain('[Country] (text)');
    // Each form as a formula writes it: a field in its brackets, a text value in quotes.
    expect(prompt).toContain('SUM([numeric field])');
    // Every form is offered, so the model can reach the ones the short signature hides.
    expect(prompt).toContain('RANK(aggregation)  ·  RANK(aggregation, "ASC/DESC")');
    // A function that means nothing outside a scope, inside one.
    expect(prompt).toContain('(aggregation, NEXT([date field], N)) — Returns the next member.');
  });

  it('applies measure vs calculated-dimension rules', () => {
    expect(buildFormulaSystemPrompt({ columns, catalog, outputType: 'measure' })).toContain(
      'Wrap every field reference in an aggregation',
    );
    const calcDim = buildFormulaSystemPrompt({
      columns,
      catalog,
      outputType: 'calculatedDimension',
    });
    expect(calcDim).toContain('CALCULATED DIMENSION');
    expect(calcDim).toContain('Do NOT use aggregation functions');
  });
});

describe('buildFormulaUserPrompt', () => {
  it('asks to write a new formula when there is no current expression', () => {
    const prompt = buildFormulaUserPrompt({ request: 'total revenue' });
    expect(prompt).toContain('Write a formula');
    expect(prompt).toContain('total revenue');
    expect(prompt).not.toContain('<current_formula>');
  });

  it('asks to modify when a current expression is present', () => {
    const prompt = buildFormulaUserPrompt({
      request: 'only for the US',
      currentExpression: 'SUM([Revenue])',
    });
    expect(prompt).toContain('<current_formula>');
    expect(prompt).toContain('SUM([Revenue])');
    expect(prompt).toContain('only for the US');
  });
});

describe('buildExplainUserPrompt', () => {
  it('embeds the formula to explain', () => {
    expect(buildExplainUserPrompt('SUM([Revenue])')).toContain('SUM([Revenue])');
  });
});

describe('parseFormulaResponse', () => {
  it('parses the strict JSON contract', () => {
    const result = parseFormulaResponse(
      '{"expression":"SUM([Revenue])","explanation":"Total revenue."}',
    );
    expect(result).toEqual({ expression: 'SUM([Revenue])', explanation: 'Total revenue.' });
  });

  it('parses JSON wrapped in a code fence', () => {
    const result = parseFormulaResponse('```json\n{"expression":"AVG([Revenue])"}\n```');
    expect(result.expression).toBe('AVG([Revenue])');
    expect(result.explanation).toBeUndefined();
  });

  it('tolerates prose around the JSON object', () => {
    const result = parseFormulaResponse(
      'Sure! Here it is: {"expression":"SUM([Revenue])"} Hope that helps.',
    );
    expect(result.expression).toBe('SUM([Revenue])');
  });

  it('falls back to the bare formula when the model ignores the JSON contract', () => {
    expect(parseFormulaResponse('SUM([Revenue]) - SUM([Cost])')).toEqual({
      expression: 'SUM([Revenue]) - SUM([Cost])',
    });
  });

  it('strips surrounding backticks/quotes in the fallback', () => {
    expect(parseFormulaResponse('`SUM([Revenue])`').expression).toBe('SUM([Revenue])');
  });

  it('throws when no formula can be recovered', () => {
    expect(() => parseFormulaResponse('   ')).toThrow();
  });

  it('throws on a reply that opens like JSON but yields no formula', () => {
    expect(() => parseFormulaResponse('{"expression":"SUM(')).toThrow();
    expect(() => parseFormulaResponse('{"explanation":"Total revenue."}')).toThrow();
    expect(() => parseFormulaResponse('Sure! {"expression":"SUM(')).toThrow();
  });
});
