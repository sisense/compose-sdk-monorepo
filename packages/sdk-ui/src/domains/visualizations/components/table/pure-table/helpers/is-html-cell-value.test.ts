import { describe, expect, it } from 'vitest';

import { isHtmlCellValue } from './is-html-cell-value.js';

describe('isHtmlCellValue', () => {
  it('follows an explicit flag regardless of the value', () => {
    expect(isHtmlCellValue('plain', true, false)).toBe(true);
    expect(isHtmlCellValue('<b>bold</b>', false, true)).toBe(false);
  });

  it('sniffs the value for tags when HTML content is allowed', () => {
    expect(isHtmlCellValue('<b>bold</b>', undefined, true)).toBe(true);
    expect(isHtmlCellValue('a < b', undefined, true)).toBe(false);
  });

  it('does not sniff for tags when HTML content is not allowed and no flag is set', () => {
    expect(isHtmlCellValue('<b>bold</b>', undefined, false)).toBe(false);
    expect(isHtmlCellValue('<b>bold</b>', undefined, undefined)).toBe(false);
  });
});
