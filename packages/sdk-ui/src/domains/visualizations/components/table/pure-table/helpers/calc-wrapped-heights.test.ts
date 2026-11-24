import { describe, expect, it } from 'vitest';

import { WRAPPED_CELL_VERTICAL_PADDING, WRAPPED_LINE_HEIGHT } from '../styles/style-constants.js';
import {
  calcWrappedHeight,
  countWrappedLines,
  createCanvasTextMeasurer,
  type MeasureText,
  wrappedLinesToHeight,
} from './calc-wrapped-heights.js';

// Every character is 10px wide, so a 100px box holds 10 characters per line.
const measure: MeasureText = (text) => text.length * 10;

describe('countWrappedLines', () => {
  it('keeps text that fits on one line', () => {
    expect(countWrappedLines('fits fine', 100, measure)).toBe(1);
  });

  it('counts an empty or whitespace-only text as one line', () => {
    expect(countWrappedLines('', 100, measure)).toBe(1);
    expect(countWrappedLines('   ', 100, measure)).toBe(1);
  });

  it('fills lines greedily word by word', () => {
    // "aaaa bbbb" (9) | "cccc dddd" (9) | "ee" (2)
    expect(countWrappedLines('aaaa bbbb cccc dddd ee', 100, measure)).toBe(3);
  });

  it('collapses runs of whitespace like white-space: normal', () => {
    expect(countWrappedLines('aaaa      bbbb', 100, measure)).toBe(1);
    expect(countWrappedLines('aaaa\nbbbb', 100, measure)).toBe(1);
  });

  it('starts a word wider than the box on a new line and breaks it by character', () => {
    // "ab" | "cccccccccc" | "cccccccccc" | "ccccc"
    expect(countWrappedLines(`ab ${'c'.repeat(25)}`, 100, measure)).toBe(4);
  });

  it('continues after a broken word on its last line', () => {
    // "cccccccccc" | "ccccc dd"
    expect(countWrappedLines(`${'c'.repeat(15)} dd`, 100, measure)).toBe(2);
  });

  it.each([
    { name: 'no-break space', separator: ' ' },
    { name: 'narrow no-break space', separator: ' ' },
  ])('never breaks a line at a $name', ({ separator }) => {
    // Locale thousand separators keep "1 2345 6789" one unbreakable 11-character word:
    // "aaaaa" | "1 2345 678" | "9"
    const groupedNumber = ['1', '2345', '6789'].join(separator);
    expect(countWrappedLines(`aaaaa ${groupedNumber}`, 100, measure)).toBe(3);
  });

  it('treats a non-positive width as one line rather than looping', () => {
    expect(countWrappedLines('some long text', 0, measure)).toBe(1);
    expect(countWrappedLines('some long text', -5, measure)).toBe(1);
  });
});

describe('wrappedLinesToHeight', () => {
  it('adds the vertical padding to the line heights', () => {
    expect(wrappedLinesToHeight(3, 0)).toBe(
      3 * WRAPPED_LINE_HEIGHT + 2 * WRAPPED_CELL_VERTICAL_PADDING,
    );
  });

  it('never goes below the unwrapped height', () => {
    expect(wrappedLinesToHeight(1, 40)).toBe(40);
  });

  it('matches the default row height for a single line', () => {
    expect(wrappedLinesToHeight(1, 0)).toBe(26);
  });
});

describe('calcWrappedHeight', () => {
  it('takes the height of the tallest cell', () => {
    const height = calcWrappedHeight(
      [
        { text: 'short', textWidth: 100, isWrappable: true },
        { text: 'aaaa bbbb cccc dddd ee', textWidth: 100, isWrappable: true },
      ],
      26,
      measure,
    );

    expect(height).toBe(wrappedLinesToHeight(3, 26));
  });

  it('keeps cells that do not wrap on one line', () => {
    const height = calcWrappedHeight(
      [{ text: 'aaaa bbbb cccc dddd ee', textWidth: 100, isWrappable: false }],
      26,
      measure,
    );

    expect(height).toBe(26);
  });

  it('returns the unwrapped height for a row without cells', () => {
    expect(calcWrappedHeight([], 26, measure)).toBe(26);
  });
});

describe('createCanvasTextMeasurer', () => {
  it('measures text with a canvas 2D context', () => {
    const measureText = createCanvasTextMeasurer('Arial');

    // The canvas mock reports one pixel per character.
    expect(measureText?.('hello')).toBe(5);
  });
});
