import type { Color } from '../../../../../types';
import { DEFAULT_PALETTE_COLORS } from './consts';

/**
 * Returns a color from the given palette colors array based on index.
 * If no custom palette supplied, returns a color from the default palette.
 *
 * @param customPaletteColors - Palette to pick from; empty entries are skipped.
 * @param index - Series or category index; it wraps around the palette.
 * @returns The palette color at `index`, or the default palette color when there is no custom
 *   color to use.
 */
export const getPaletteColor = (customPaletteColors: Color[] | undefined, index: number) => {
  const filteredCustomPaletteColors = customPaletteColors?.filter((c) => c) as string[];
  return (
    (filteredCustomPaletteColors &&
      filteredCustomPaletteColors[index % filteredCustomPaletteColors.length]) ??
    DEFAULT_PALETTE_COLORS[index % 10]
  );
};
