/**
 * Reads the border width of the global styles of pivot scripts as a number of pixels, which is what
 * the pivot measures its cells with. Pivot 2.0 scripts may give a CSS length such as `'2px'`.
 *
 * @param value - The width: a number of pixels, or a CSS length in pixels.
 * @param defaultWidth - The width to use for anything else.
 * @returns The width in pixels.
 */
export const toPixelBorderWidth = (value: unknown, defaultWidth: number): number => {
  let width = Number.NaN;
  if (typeof value === 'number') {
    width = value;
  } else if (typeof value === 'string') {
    const text = value.trim();
    const pixels = text.endsWith('px') ? text.slice(0, -2) : text;
    // digits and a point only: Number() alone would also read '0x10' or '1e3'
    const isDecimal =
      pixels !== '' && [...pixels].every((c) => (c >= '0' && c <= '9') || c === '.');
    width = isDecimal ? Number(pixels) : Number.NaN;
  }
  return Number.isFinite(width) && width >= 0 ? width : defaultWidth;
};
