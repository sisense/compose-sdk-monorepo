import type { BrowserItemSize, BrowserStyleOptions } from '../types';
import type { BrowserItemDimensions, BrowserItemSizePresets } from './browser-item-size-presets';
import { BROWSER_ITEM_SIZE_PRESETS } from './browser-item-size-presets';

/** Sizing inputs a browser receives, from its style options and top-level props. */
export type ResolveBrowserItemDimensionsInput = {
  readonly styleOptions?: BrowserStyleOptions;
  readonly itemSize?: BrowserItemSize;
  readonly itemMinWidth?: number;
  readonly itemHeight?: number;
};

/**
 * Resolves browser card grid dimensions from explicit sizes, presets, and defaults.
 *
 * @param input - Style options and top-level sizing props.
 * @param presets - Dimensions of each size preset. Defaults to {@link BROWSER_ITEM_SIZE_PRESETS}.
 * @returns The item min width and height to lay out the grid with.
 */
export const resolveBrowserItemDimensions = (
  input: ResolveBrowserItemDimensionsInput,
  presets: BrowserItemSizePresets = BROWSER_ITEM_SIZE_PRESETS,
): BrowserItemDimensions => {
  const { styleOptions, itemSize, itemMinWidth, itemHeight } = input;

  // One rule for each dimension: the style option, else the top-level prop, else the preset.
  const explicitMinWidth = styleOptions?.itemMinWidth ?? itemMinWidth;
  const explicitHeight = styleOptions?.itemHeight ?? itemHeight;
  const presetKey = itemSize ?? styleOptions?.itemSize ?? 'default';
  const preset = presets[presetKey] ?? presets.default;

  return {
    itemMinWidth: explicitMinWidth ?? preset.itemMinWidth,
    itemHeight: explicitHeight ?? preset.itemHeight,
  };
};

/** How much taller than its preset height a card may grow to fit its content. */
const ITEM_MAX_HEIGHT_RATIO = 1.25;

/**
 * Resolves the height a card may grow to when its content needs more than `itemHeight`.
 *
 * @param itemHeight - Resolved card height in pixels.
 * @param explicitMaxHeight - `itemMaxHeight` style option, when set.
 * @returns The explicit maximum, or 1.25 times the card height when none is set, and never less
 * than `itemHeight`.
 */
export const resolveBrowserItemMaxHeight = (
  itemHeight: number,
  explicitMaxHeight?: number,
): number =>
  Math.max(itemHeight, explicitMaxHeight ?? Math.round(itemHeight * ITEM_MAX_HEIGHT_RATIO));

/**
 * Merges top-level sizing props into {@link BrowserStyleOptions} with resolved dimensions.
 *
 * @param styleOptions - Style options passed to the browser.
 * @param sizing - Top-level `itemSize`, `itemMinWidth` and `itemHeight` props.
 * @param presets - Dimensions of each size preset. Defaults to {@link BROWSER_ITEM_SIZE_PRESETS}.
 * @returns Style options with resolved `itemMinWidth`, `itemHeight` and `itemMaxHeight`.
 */
export const mergeBrowserStyleOptions = (
  styleOptions: BrowserStyleOptions | undefined,
  sizing: Pick<ResolveBrowserItemDimensionsInput, 'itemSize' | 'itemMinWidth' | 'itemHeight'>,
  presets: BrowserItemSizePresets = BROWSER_ITEM_SIZE_PRESETS,
): BrowserStyleOptions => {
  const resolved = resolveBrowserItemDimensions({ styleOptions, ...sizing }, presets);
  return {
    ...styleOptions,
    ...(sizing.itemSize !== undefined ? { itemSize: sizing.itemSize } : {}),
    itemMinWidth: resolved.itemMinWidth,
    itemHeight: resolved.itemHeight,
    itemMaxHeight: resolveBrowserItemMaxHeight(resolved.itemHeight, styleOptions?.itemMaxHeight),
  };
};
