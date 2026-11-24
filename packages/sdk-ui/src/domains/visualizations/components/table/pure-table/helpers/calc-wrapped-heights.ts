import { WRAPPED_CELL_VERTICAL_PADDING, WRAPPED_LINE_HEIGHT } from '../styles/style-constants.js';

/** Returns the rendered pixel width of a single line of text. */
export type MeasureText = (text: string) => number;

/**
 * Creates a {@link MeasureText} backed by a canvas 2D context, using the table's 13px font.
 *
 * @param fontFamily - Font family the table renders with. Defaults to `'Open Sans'`.
 * @returns The measurer, or `undefined` when no canvas 2D context is available.
 */
export const createCanvasTextMeasurer = (fontFamily?: string): MeasureText | undefined => {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) {
    return undefined;
  }
  ctx.font = `13px ${fontFamily || 'Open Sans'}`;
  return (text) => ctx.measureText(text).width;
};

/**
 * Breaks a word that is wider than `maxWidth` character by character, the way
 * `overflow-wrap: break-word` does.
 *
 * @param word - The word to break.
 * @param maxWidth - Width available for the text, in pixels.
 * @param measure - Measures the pixel width of one line of text.
 * @returns The number of extra lines the word adds and the text left on its last line.
 */
const breakLongWord = (
  word: string,
  maxWidth: number,
  measure: MeasureText,
): { extraLines: number; lastLine: string } =>
  Array.from(word).reduce(
    ({ extraLines, lastLine }, char) => {
      const candidate = lastLine + char;
      return lastLine !== '' && measure(candidate) > maxWidth
        ? { extraLines: extraLines + 1, lastLine: char }
        : { extraLines, lastLine: candidate };
    },
    { extraLines: 0, lastLine: '' },
  );

/**
 * Counts the lines a text takes when rendered with `white-space: normal` and
 * `overflow-wrap: break-word` into a box `maxWidth` pixels wide.
 *
 * Lines are filled greedily word by word; a word wider than the box starts on a new line and is
 * broken between characters. Words are split only at the whitespace a browser breaks at, so
 * no-break spaces (such as the thousand separators of some locales) stay inside a word. Browsers may
 * also break after a hyphen, which this does not model; that only makes the count come out higher.
 * The count assumes the canvas font matches the rendered one: if the theme font falls back, or the
 * two disagree by a subpixel at an exact fit, it can come out a line short and the last line is
 * clipped.
 *
 * @param text - The text to lay out.
 * @param maxWidth - Width available for the text, in pixels.
 * @param measure - Measures the pixel width of one line of text.
 * @returns The number of lines, at least 1.
 */
export const countWrappedLines = (text: string, maxWidth: number, measure: MeasureText): number => {
  // `\s` would also match no-break spaces, which a browser never breaks a line at.
  const words = text.split(/[ \t\n\r\f]+/).filter((word) => word !== '');
  if (words.length === 0 || maxWidth <= 0 || measure(words.join(' ')) <= maxWidth) {
    return 1;
  }
  const { lines } = words.reduce(
    ({ lines, line }, word) => {
      const candidate = line === '' ? word : `${line} ${word}`;
      if (measure(candidate) <= maxWidth) {
        return { lines, line: candidate };
      }
      const linesBeforeWord = line === '' ? lines : lines + 1;
      if (measure(word) <= maxWidth) {
        return { lines: linesBeforeWord, line: word };
      }
      const { extraLines, lastLine } = breakLongWord(word, maxWidth, measure);
      return { lines: linesBeforeWord + extraLines, line: lastLine };
    },
    { lines: 1, line: '' },
  );
  return lines;
};

/**
 * Converts a line count into the height of a wrapped row or header, never below `minHeight`.
 *
 * @param lines - Number of text lines.
 * @param minHeight - Height the row or header has when nothing wraps.
 * @returns Height in pixels.
 */
export const wrappedLinesToHeight = (lines: number, minHeight: number): number =>
  Math.max(minHeight, lines * WRAPPED_LINE_HEIGHT + WRAPPED_CELL_VERTICAL_PADDING * 2);

/** One cell to lay out by {@link calcWrappedHeight}. */
export type WrappedCell = {
  /** Text the cell renders. */
  text: string;
  /** Width available for the text, in pixels. */
  textWidth: number;
  /** Whether the cell wraps. A cell that doesn't wrap (an HTML value, say) takes one line. */
  isWrappable: boolean;
};

/**
 * Calculates the height of a row (or of the header) whose cells wrap: the height of its tallest
 * cell, never below `minHeight`.
 *
 * @param cells - The cells of the row.
 * @param minHeight - Height of the row when nothing wraps.
 * @param measure - Measures the pixel width of one line of text.
 * @returns Height in pixels.
 */
export const calcWrappedHeight = (
  cells: readonly WrappedCell[],
  minHeight: number,
  measure: MeasureText,
): number => {
  const maxLines = cells.reduce(
    (max, { text, textWidth, isWrappable }) =>
      isWrappable ? Math.max(max, countWrappedLines(text, textWidth, measure)) : max,
    1,
  );
  return wrappedLinesToHeight(maxLines, minHeight);
};
