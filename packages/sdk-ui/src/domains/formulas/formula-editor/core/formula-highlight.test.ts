import { describe, expect, it } from 'vitest';

import { fieldParts, fieldTokens, tokenizeFormula } from './formula-highlight';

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

  it('reads CASE’s words as keywords, other bare words plain, and a name followed by ( as a function', () => {
    expect(runs('CASE WHEN Sum (Sales) < 100 THEN 1 END')).toEqual([
      ['keyword', 'CASE'],
      [null, ' '],
      ['keyword', 'WHEN'],
      [null, ' '],
      ['fn', 'Sum'],
      [null, ' '],
      ['paren', '('],
      [null, 'Sales'],
      ['paren', ')'],
      [null, ' '],
      ['operator', '<'],
      [null, ' '],
      ['number', '100'],
      [null, ' '],
      ['keyword', 'THEN'],
      [null, ' '],
      ['number', '1'],
      [null, ' '],
      ['keyword', 'END'],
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

describe('TRUE and FALSE', () => {
  it('read as values of their own colour, in any case', () => {
    expect(tokenizeFormula('TDIST(SUM([Revenue]), 3, TRUE) + false')).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'boolean', text: 'TRUE' }),
        expect.objectContaining({ kind: 'boolean', text: 'false' }),
      ]),
    );
  });

  it('leave a longer word that starts with them alone', () => {
    expect(tokenizeFormula('TRUEVALUE').map((segment) => segment.kind)).toEqual([null]);
  });
});

describe('fieldTokens', () => {
  it('reads each token with its name, offsets and bracket, and none inside a text value', () => {
    expect(fieldTokens("IF([Region] = '[', [Cost], [Rev")).toEqual([
      { name: 'Region', from: 3, to: 11, closed: true },
      { name: 'Cost', from: 19, to: 25, closed: true },
      { name: 'Rev', from: 27, to: 31, closed: false },
    ]);
  });
});
