import { describe, expect, it } from 'vitest';

import { toSentenceCase } from './sentence-case';

describe('toSentenceCase', () => {
  it('keeps the first word and lowers the rest', () => {
    expect(toSentenceCase('Normal Distribution')).toBe('Normal distribution');
    expect(toSentenceCase('Count All')).toBe('Count all');
  });

  it('lowers words inside parentheses', () => {
    expect(toSentenceCase('Covariance (Population)')).toBe('Covariance (population)');
  });

  it('keeps acronyms and a single word as they are', () => {
    expect(toSentenceCase('Average')).toBe('Average');
    expect(toSentenceCase('Net Present Value NPV')).toBe('Net present value NPV');
  });
});
