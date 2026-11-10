import { describe, expect, it } from 'vitest';

import { placeBesideRow, placeRowMenu, VIEWPORT_MARGIN } from './anchor-position';

const viewport = { width: 1440, height: 900 };
const menu = { width: 208, height: 90 };

/** A shared formula's row in the small editor's rail, beside a panel on the left. */
const smallRow = { top: 212, bottom: 242, left: 724, right: 970 };
const smallButton = { top: 215, bottom: 239, left: 938, right: 962 };
/** The same row in the large editor, whose rail sits 40px off the screen's right edge. */
const largeRow = { top: 180, bottom: 210, left: 1100, right: 1399 };
const largeButton = { top: 183, bottom: 207, left: 1367, right: 1391 };

describe('placeRowMenu', () => {
  it('hangs the menu below the button, right-aligned to it', () => {
    expect(placeRowMenu(largeButton, menu, viewport)).toEqual({
      top: largeButton.bottom + 2,
      left: largeButton.right - menu.width,
    });
  });

  it('flips above the button when there is no room below', () => {
    const low = { ...largeButton, top: 850, bottom: 874 };
    expect(placeRowMenu(low, menu, viewport).top).toBe(850 - 2 - menu.height);
  });
});

describe('placeBesideRow', () => {
  it('opens 2px right of the button, its first item level with the row, when there is room', () => {
    expect(placeBesideRow(smallRow, smallButton, menu, viewport)).toEqual({
      left: smallButton.right + 2,
      top: smallRow.top - 1,
    });
  });

  it('falls back to below the button when the right side has no room', () => {
    expect(placeBesideRow(largeRow, largeButton, menu, viewport)).toEqual(
      placeRowMenu(largeButton, menu, viewport),
    );
  });

  it('keeps a tall popover inside the viewport', () => {
    const tall = { width: 308, height: 500 };
    const lowRow = { ...smallRow, top: 700, bottom: 730 };
    expect(placeBesideRow(lowRow, smallButton, tall, viewport).top).toBe(
      viewport.height - tall.height - VIEWPORT_MARGIN,
    );
  });
});
