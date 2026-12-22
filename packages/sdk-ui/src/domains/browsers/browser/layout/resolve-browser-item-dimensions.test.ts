import { describe, expect, it } from 'vitest';

import { BROWSER_ITEM_SIZE_PRESETS } from './browser-item-size-presets';
import {
  mergeBrowserStyleOptions,
  resolveBrowserItemDimensions,
  resolveBrowserItemMaxHeight,
} from './resolve-browser-item-dimensions';

describe('resolveBrowserItemDimensions', () => {
  it('uses styleOptions explicit width and height when both set', () => {
    expect(
      resolveBrowserItemDimensions({
        styleOptions: { itemMinWidth: 100, itemHeight: 90 },
        itemSize: 'large',
      }),
    ).toEqual({ itemMinWidth: 100, itemHeight: 90 });
  });

  it('uses top-level itemMinWidth and itemHeight when both set', () => {
    expect(
      resolveBrowserItemDimensions({
        itemMinWidth: 200,
        itemHeight: 150,
        itemSize: 'compact',
      }),
    ).toEqual({ itemMinWidth: 200, itemHeight: 150 });
  });

  it('lets a style option win over the top-level prop for that dimension only', () => {
    expect(
      resolveBrowserItemDimensions({
        styleOptions: { itemMinWidth: 100 },
        itemMinWidth: 200,
        itemHeight: 150,
      }),
    ).toEqual({ itemMinWidth: 100, itemHeight: 150 });
    expect(
      resolveBrowserItemDimensions({ styleOptions: { itemMinWidth: 100 }, itemMinWidth: 200 }),
    ).toEqual({ itemMinWidth: 100, itemHeight: 340 });
  });

  it('applies compact preset', () => {
    expect(resolveBrowserItemDimensions({ itemSize: 'compact' })).toEqual({
      itemMinWidth: 240,
      itemHeight: 255,
    });
  });

  it('applies default preset', () => {
    expect(resolveBrowserItemDimensions({})).toEqual({
      itemMinWidth: 320,
      itemHeight: 340,
    });
  });

  it('applies large preset', () => {
    expect(resolveBrowserItemDimensions({ itemSize: 'large' })).toEqual({
      itemMinWidth: 400,
      itemHeight: 425,
    });
  });

  it('merges partial explicit values with preset', () => {
    expect(
      resolveBrowserItemDimensions({
        itemSize: 'large',
        itemMinWidth: 500,
      }),
    ).toEqual({ itemMinWidth: 500, itemHeight: 425 });
  });

  it('keeps explicit partial styleOptions over the default preset', () => {
    expect(resolveBrowserItemDimensions({ styleOptions: { itemHeight: 150 } })).toEqual({
      itemMinWidth: 320,
      itemHeight: 150,
    });
  });

  it('orders presets compact < default < large in both dimensions', () => {
    const { compact, default: regular, large } = BROWSER_ITEM_SIZE_PRESETS;
    expect(compact.itemMinWidth).toBeLessThan(regular.itemMinWidth);
    expect(regular.itemMinWidth).toBeLessThan(large.itemMinWidth);
    expect(compact.itemHeight).toBeLessThan(regular.itemHeight);
    expect(regular.itemHeight).toBeLessThan(large.itemHeight);
  });

  it('keeps cards taller than wide with the same proportions in every preset', () => {
    const ratios = Object.values(BROWSER_ITEM_SIZE_PRESETS).map(
      ({ itemMinWidth, itemHeight }) => itemHeight / itemMinWidth,
    );
    ratios.forEach((ratio) => {
      expect(ratio).toBeGreaterThan(1);
      expect(ratio).toBeCloseTo(ratios[0], 1);
    });
  });
});

describe('mergeBrowserStyleOptions', () => {
  it('returns resolved dimensions on the merged style options', () => {
    expect(mergeBrowserStyleOptions({ height: '100%' }, { itemSize: 'compact' })).toEqual({
      height: '100%',
      itemSize: 'compact',
      itemMinWidth: 240,
      itemHeight: 255,
      itemMaxHeight: 319,
    });
  });

  it('resolves against the given presets', () => {
    const presets = {
      compact: { itemMinWidth: 100, itemHeight: 50 },
      default: { itemMinWidth: 200, itemHeight: 100 },
      large: { itemMinWidth: 300, itemHeight: 160 },
    };
    expect(mergeBrowserStyleOptions({}, { itemSize: 'large' }, presets)).toEqual({
      itemSize: 'large',
      itemMinWidth: 300,
      itemHeight: 160,
      itemMaxHeight: 200,
    });
  });

  it('derives the max height from the resolved height and keeps an explicit one', () => {
    expect(mergeBrowserStyleOptions({}, { itemMinWidth: 200, itemHeight: 100 })).toMatchObject({
      itemMaxHeight: 125,
    });
    expect(mergeBrowserStyleOptions({ itemMaxHeight: 400 }, {})).toMatchObject({
      itemHeight: 340,
      itemMaxHeight: 400,
    });
    expect(mergeBrowserStyleOptions({ itemHeight: 300, itemMaxHeight: 100 }, {})).toMatchObject({
      itemMaxHeight: 300,
    });
  });
});

describe('resolveBrowserItemMaxHeight', () => {
  it('allows a quarter more than the item height by default', () => {
    expect(resolveBrowserItemMaxHeight(340)).toBe(425);
    expect(resolveBrowserItemMaxHeight(130)).toBe(163);
  });

  it('uses an explicit maximum, never below the item height', () => {
    expect(resolveBrowserItemMaxHeight(340, 500)).toBe(500);
    expect(resolveBrowserItemMaxHeight(340, 200)).toBe(340);
  });

  it('gives every preset room to grow', () => {
    Object.values(BROWSER_ITEM_SIZE_PRESETS).forEach(({ itemHeight }) => {
      expect(resolveBrowserItemMaxHeight(itemHeight)).toBeGreaterThan(itemHeight);
    });
  });
});
