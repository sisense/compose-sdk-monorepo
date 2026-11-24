import { describe, expect, it } from 'vitest';

import { formatFormula } from './format-formula';

describe('formatFormula', () => {
  it('breaks grouping parens and leads lines with arithmetic operators', () => {
    const input = '(SUM([Total Revenue])-SUM([Total Cost]))/SUM([Total Revenue])*100';
    expect(formatFormula(input)).toBe(
      [
        '(',
        '  SUM([Total Revenue])',
        '  - SUM([Total Cost])',
        ')',
        '/ SUM([Total Revenue])',
        '* 100',
      ].join('\n'),
    );
  });

  it('keeps a simple function call inline', () => {
    expect(formatFormula('SUM( [Revenue] )')).toBe('SUM([Revenue])');
  });

  it('breaks a top-level binary expression onto lines', () => {
    expect(formatFormula('SUM([Revenue]) - SUM([Cost])')).toBe('SUM([Revenue])\n- SUM([Cost])');
  });

  it('does not treat a leading unary minus as a line break', () => {
    expect(formatFormula('-SUM([Revenue])')).toBe('-SUM([Revenue])');
  });

  it('normalizes spacing around commas inside a call', () => {
    expect(formatFormula('SUM([Revenue],[Cost])')).toBe('SUM([Revenue], [Cost])');
  });

  it('keeps the words of a CASE apart', () => {
    expect(formatFormula('CASE WHEN Sum([Sales]) < 100 THEN 1 ELSE 0 END')).toBe(
      'CASE WHEN Sum([Sales]) < 100 THEN 1 ELSE 0 END',
    );
  });

  it('reads a keyword before a parenthesis as a group, not a call', () => {
    expect(formatFormula('[a] > 0 AND ([b] < 1)')).toBe('[a] > 0 AND (\n  [b] < 1\n)');
  });

  it('keeps a Like call inline: Like is a function, not a keyword', () => {
    expect(
      formatFormula("IF(Like([Category], 'Home%Subwoofers'), 'Home subwoofers', 'Other')"),
    ).toBe("IF(Like([Category], 'Home%Subwoofers'), 'Home subwoofers', 'Other')");
  });

  it('keeps a two-character comparison whole', () => {
    expect(formatFormula('IF(Sum([Sales]) <= 100, 1, 0)')).toBe('IF(Sum([Sales]) <= 100, 1, 0)');
    expect(formatFormula('IF([a] <> [b], 1, 0)')).toBe('IF([a] <> [b], 1, 0)');
  });

  it('returns the input unchanged when parentheses are unbalanced', () => {
    expect(formatFormula('SUM([Revenue]')).toBe('SUM([Revenue]');
    expect(formatFormula('SUM([Revenue]))')).toBe('SUM([Revenue]))');
  });

  it('returns empty input unchanged', () => {
    expect(formatFormula('   ')).toBe('   ');
  });
});
