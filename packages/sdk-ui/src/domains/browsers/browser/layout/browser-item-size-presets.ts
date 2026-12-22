import type { BrowserItemSize } from '../types';

/** Pixel size of a browser card in the grid. */
export type BrowserItemDimensions = {
  readonly itemMinWidth: number;
  readonly itemHeight: number;
};

/** Card dimensions for each {@link BrowserItemSize}. A browser picks the table that fits its cards. */
export type BrowserItemSizePresets = Readonly<Record<BrowserItemSize, BrowserItemDimensions>>;

/**
 * Card dimensions for each {@link BrowserItemSize} preset.
 *
 * Every preset keeps the same height-to-width ratio (about 1.06), measured from the widget catalog
 * reference where a card is roughly square: a header of about 34px, a footer of 60 to 85px that
 * does not scale with the card, and a chart area that takes the rest.
 */
export const BROWSER_ITEM_SIZE_PRESETS: BrowserItemSizePresets = {
  compact: { itemMinWidth: 240, itemHeight: 255 },
  default: { itemMinWidth: 320, itemHeight: 340 },
  large: { itemMinWidth: 400, itemHeight: 425 },
};

/** Card dimensions used when no size is given. */
export const DEFAULT_BROWSER_ITEM_DIMENSIONS: BrowserItemDimensions =
  BROWSER_ITEM_SIZE_PRESETS.default;
