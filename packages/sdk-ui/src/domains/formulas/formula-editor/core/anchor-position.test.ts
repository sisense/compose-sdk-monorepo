import { describe, expect, it } from 'vitest';

import { insetRect, placeBeside, placeOnEdge, placeSubmenu } from './anchor-position';

/** The small editor, 720 × 560 beside its item on a 1440 × 900 screen, and its bounds 8px in. */
const bounds = insetRect({ top: 212, left: 249, right: 969, bottom: 772 });
/** A date column's row in its rail, at the frame's right edge, and the row's ⋮. */
const dateRow = { top: 616, bottom: 646, left: 723, right: 968 };
const dateKebab = { top: 619, bottom: 643, left: 936, right: 960 };
/** The ⋮ menu hangs from the row and lines up with the ⋮. */
const rowAnchor = { ...dateRow, left: dateKebab.left, right: dateKebab.right };
const dateMenu = { width: 222, height: 382 };
/** The screen the frame sits on, 8px in. */
const screen = insetRect({ top: 0, left: 0, right: 1440, bottom: 900 });

describe('insetRect', () => {
  it('moves every edge 8px in', () => {
    expect(bounds).toEqual({ top: 220, left: 257, right: 961, bottom: 764 });
  });
});

describe('placeOnEdge', () => {
  it('hangs a menu below its row, its right edge on the ⋮', () => {
    const highRow = { top: 300, bottom: 330, left: 936, right: 960 };
    expect(placeOnEdge(highRow, dateMenu, bounds, { align: 'end' })).toEqual({
      top: 330,
      left: 960 - 222,
    });
  });

  it("opens above the row, its bottom on the row's top edge, when the frame has no room below", () => {
    expect(placeOnEdge(rowAnchor, dateMenu, bounds, { align: 'end' })).toEqual({
      top: 616 - 382,
      left: 738,
    });
  });

  it('opens towards the roomier side and runs past the frame, uncut, when neither fits', () => {
    const midRow = { top: 450, bottom: 480, left: 936, right: 960 };
    expect(placeOnEdge(midRow, dateMenu, bounds, { align: 'end', screen })).toEqual({
      top: 480,
      left: 738,
    });
    const upperRow = { top: 520, bottom: 550, left: 936, right: 960 };
    expect(placeOnEdge(upperRow, dateMenu, bounds, { align: 'end', screen })).toEqual({
      top: 520 - 382,
      left: 738,
    });
  });

  it('is cut to the room only where the screen ends', () => {
    const lowScreen = insetRect({ top: 0, left: 0, right: 1440, bottom: 800 });
    const midRow = { top: 450, bottom: 480, left: 936, right: 960 };
    expect(placeOnEdge(midRow, dateMenu, bounds, { align: 'end', screen: lowScreen })).toEqual({
      top: 480,
      left: 738,
      maxHeight: 792 - 480,
    });
    const highScreen = insetRect({ top: 200, left: 0, right: 1440, bottom: 900 });
    const upperRow = { top: 520, bottom: 550, left: 936, right: 960 };
    expect(placeOnEdge(upperRow, dateMenu, bounds, { align: 'end', screen: highScreen })).toEqual({
      top: 208,
      left: 738,
      maxHeight: 520 - 208,
    });
  });

  it("hangs a card from its chip with a gap, its left edge on the chip's", () => {
    const chip = { top: 323, bottom: 343, left: 359, right: 490 };
    expect(
      placeOnEdge(chip, { width: 326, height: 140 }, bounds, { gap: 6, align: 'start' }),
    ).toEqual({ top: 349, left: 359 });
  });

  it('slides along only as far as the frame makes it', () => {
    const chip = { top: 323, bottom: 343, left: 900, right: 960 };
    expect(
      placeOnEdge(chip, { width: 326, height: 140 }, bounds, { gap: 6, align: 'start' }).left,
    ).toBe(961 - 326);
  });
});

describe('placeBeside', () => {
  const card = { width: 310, height: 200 };

  it('sits flush on the left of a row at the frame’s right edge, tops level', () => {
    // A function's row in the rail.
    const row = { top: 415, bottom: 445, left: 723, right: 968 };
    expect(placeBeside(row, card, bounds, screen)).toEqual({ top: 415, left: 723 - 310 });
  });

  it('sits on the right of the row when it fits inside the frame', () => {
    const row = { top: 300, bottom: 330, left: 300, right: 500 };
    expect(placeBeside(row, card, bounds).left).toBe(500);
  });

  it('pushes a card up so it ends inside the frame; a taller one runs past it, to the screen', () => {
    expect(placeBeside(dateRow, { width: 310, height: 300 }, bounds, screen).top).toBe(764 - 300);
    expect(placeBeside(dateRow, { width: 310, height: 600 }, bounds, screen)).toEqual({
      top: 220,
      left: 723 - 310,
    });
    const tall = placeBeside(dateRow, { width: 310, height: 900 }, bounds, screen);
    expect(tall.top).toBe(220);
    expect(tall.maxHeight).toBe(892 - 220);
  });
});

describe('placeSubmenu', () => {
  // The date menu above its row; Time sits 206px into it (a label, five levels, a divider, a label).
  const menu = { top: 234, bottom: 616, left: 738, right: 960 };
  const time = { top: 234 + 1 + 206, bottom: 234 + 1 + 235, left: 739, right: 959 };
  const submenu = { width: 174, height: 118 };

  it('opens on the left when the right has no room, its first entry level with Time', () => {
    const placed = placeSubmenu(time, menu, submenu, bounds);
    expect(placed.side).toBe('left');
    // Its border sits 1px above Time, inside the menu's 1px border: Time's own offset less one.
    expect(placed.top).toBe(206 - 1);
  });

  it('opens on the right when it fits there', () => {
    const left = { ...menu, left: 278, right: 500 };
    expect(placeSubmenu({ ...time, left: 279, right: 499 }, left, submenu, bounds).side).toBe(
      'right',
    );
  });

  it('ends level with its entry when the frame has no room below it', () => {
    const low = { ...time, top: 700, bottom: 729 };
    // Its bottom border 1px under the entry: its last entry is level with it.
    expect(placeSubmenu(low, menu, submenu, bounds).top).toBe(729 + 1 - 118 - (234 + 1));
  });

  it('slides only when it fits neither below nor above its entry', () => {
    const short = { top: 300, left: 257, right: 961, bottom: 400 };
    const entry = { ...time, top: 330, bottom: 359 };
    expect(placeSubmenu(entry, menu, submenu, short).top).toBe(300 - (234 + 1));
  });
});
