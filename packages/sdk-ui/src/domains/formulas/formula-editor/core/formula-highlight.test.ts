import { describe, expect, it } from 'vitest';

import { fieldParts, tokenizeFormula } from './formula-highlight';

const runs = (text: string, notation?: boolean) =>
  tokenizeFormula(text, notation).map(({ kind, text: run }) => [kind, run]);

describe('tokenizeFormula', () => {
  it('reads a formula the way the editor colours it', () => {
    expect(runs("SUM([Revenue]) * 1.25 + LEN('a\\'b')")).toEqual([
      ['fn', 'SUM'],
      ['paren', '('],
      ['field', '[Revenue]'],
      ['paren', ')'],
      [null, ' '],
      ['operator', '*'],
      [null, ' '],
      ['number', '1.25'],
      [null, ' '],
      ['operator', '+'],
      [null, ' '],
      ['fn', 'LEN'],
      ['paren', '('],
      ['string', "'a\\'b'"],
      ['paren', ')'],
    ]);
  });

  it('leaves bare words plain and counts a name as a function only when ( follows it', () => {
    expect(runs('CASE WHEN Sum (Sales) < 100 THEN 1 END')).toEqual([
      [null, 'CASE WHEN '],
      ['fn', 'Sum'],
      [null, ' '],
      ['paren', '('],
      [null, 'Sales'],
      ['paren', ')'],
      [null, ' '],
      ['operator', '<'],
      [null, ' '],
      ['number', '100'],
      [null, ' THEN '],
      ['number', '1'],
      [null, ' END'],
    ]);
  });

  it('ends an unclosed field at the end of its line', () => {
    expect(runs('[Rev\n1')).toEqual([
      ['field', '[Rev'],
      [null, '\n'],
      ['number', '1'],
    ]);
  });

  it('reads the catalogue notation: placeholders and optional parts are text, not fields', () => {
    expect(runs('RANK( <aggregation>, [ASC/DESC] )', true)).toEqual([
      ['fn', 'RANK'],
      ['paren', '('],
      [null, ' <aggregation>'],
      ['paren', ','],
      [null, ' [ASC'],
      ['operator', '/'],
      [null, 'DESC] '],
      ['paren', ')'],
    ]);
  });
});

describe('fieldParts', () => {
  it('splits a field into its brackets and its name', () => {
    expect(fieldParts('[Total Cost]')).toEqual({ open: '[', name: 'Total Cost', close: ']' });
  });

  it('leaves out a bracket the token does not have yet', () => {
    expect(fieldParts('[Co')).toEqual({ open: '[', name: 'Co', close: '' });
  });
});
