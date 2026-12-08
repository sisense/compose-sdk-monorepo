import { anchorWidthStyles } from './base.js';

describe('anchorWidthStyles', () => {
  it('returns no declarations before the trigger is mounted', () => {
    expect(anchorWidthStyles(undefined)).toBe('');
  });

  it('keeps the list between the trigger width and twice that width', () => {
    expect(anchorWidthStyles(120)).toBe('min-width: 120px; max-width: 240px;');
  });

  it('keeps a zero-width trigger at zero', () => {
    expect(anchorWidthStyles(0)).toBe('min-width: 0px; max-width: 0px;');
  });
});
