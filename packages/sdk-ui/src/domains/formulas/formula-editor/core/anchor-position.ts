/**
 * Placement math for everything that floats over the formula editor: cards, menus, submenus.
 *
 * Every popup opens into the editor's frame: the caller measures the anchor and passes the frame's
 * {@link Bounds}, and the side a popup opens on is the one the frame has room on, so the small
 * editor beside its item behaves like the large one. A popup the frame cannot hold runs past it,
 * rather than shrinking into it; only the screen's edge cuts it.
 *
 * Pure: no DOM access — the caller measures the anchor, the frame, the screen and the popup.
 */

/**
 * How far inside the editor's frame every popup stays, in px.
 */
export const FRAME_EDGE = 8;

/**
 * A viewport rectangle: the element a popup opens from, or the area it must stay inside.
 */
export interface AnchorRect {
  top: number;
  left: number;
  right: number;
  bottom: number;
}

/**
 * The viewport area a popup must stay inside: the editor's frame, {@link FRAME_EDGE} in.
 */
export type Bounds = AnchorRect;

/**
 * Width/height of a rendered popup, borders included, in px.
 */
export interface Size {
  width: number;
  height: number;
}

/**
 * Where a popup sits, in viewport (fixed-position) coordinates, and — when the screen had too little
 * room for it — the most height it may take; it scrolls past that.
 */
export interface Placement {
  top: number;
  left: number;
  maxHeight?: number;
}

/**
 * A rectangle moved in by `by` on every side.
 *
 * @param rect - The editor's frame, as the browser measures it.
 * @param by - How far in, in px.
 * @returns The area popups stay inside.
 */
export const insetRect = (rect: AnchorRect, by = FRAME_EDGE): Bounds => ({
  top: rect.top + by,
  left: rect.left + by,
  right: rect.right - by,
  bottom: rect.bottom - by,
});

/**
 * Clamps `value` into `[min, max]`; pins to `min` when the range is inverted (the popup is larger
 * than the bounds).
 *
 * @param value - The coordinate to clamp.
 * @param min - The lowest allowed coordinate; it wins when it exceeds `max`.
 * @param max - The highest allowed coordinate.
 * @returns The coordinate limited to the range, or `min` when the range is inverted.
 */
const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(value, max));

/**
 * Options of {@link placeOnEdge}.
 */
export interface EdgeOptions {
  /** Which of the anchor's vertical edges the popup lines up with: its left (`start`) or right (`end`). */
  align: 'start' | 'end';
  /** Space between the anchor's edge and the popup, in px. */
  gap?: number;
  /** The screen, 8px in: the one edge that cuts a popup. Without it nothing cuts it. */
  screen?: Bounds;
}

/**
 * Hangs a popup from an element's edge — a column's ⋮ menu from its row, the token card from its
 * chip, the card's menu from its Aggregation button: its top on the anchor's bottom edge, or, when
 * the bounds have no room below, its bottom on the anchor's top edge. With no room on either side it
 * opens towards the roomier one and runs past the bounds, cut (`maxHeight`; it scrolls) only where
 * the screen ends. Its left or right edge lines up with the anchor's, and slides along only as far
 * as the bounds make it.
 *
 * @param anchor - Viewport rectangle the popup hangs from. For a row's menu pass the row's top and
 *   bottom with the menu button's left and right, so the menu sits on the row and lines up with
 *   the button.
 * @param size - The popup's rendered size, borders included.
 * @param bounds - The area the popup must stay inside.
 * @param options - Which edge it lines up with, the gap from the anchor, and the screen.
 * @returns The popup's placement.
 */
export function placeOnEdge(
  anchor: AnchorRect,
  size: Size,
  bounds: Bounds,
  options: EdgeOptions,
): Placement {
  const gap = options.gap ?? 0;
  const left = clamp(
    options.align === 'start' ? anchor.left : anchor.right - size.width,
    bounds.left,
    bounds.right - size.width,
  );
  const below = anchor.bottom + gap;
  const above = anchor.top - gap;
  if (below + size.height <= bounds.bottom) return { top: below, left };
  if (above - size.height >= bounds.top) return { top: above - size.height, left };

  const { screen } = options;
  if (bounds.bottom - below >= above - bounds.top) {
    const room = screen ? screen.bottom - below : Infinity;
    return size.height > room
      ? { top: below, left, maxHeight: Math.max(0, room) }
      : { top: below, left };
  }
  const room = screen ? above - screen.top : Infinity;
  return size.height > room
    ? { top: above - Math.max(0, room), left, maxHeight: Math.max(0, room) }
    : { top: above - size.height, left };
}

/**
 * Places a card beside the row it describes, flush with it and its top level with the row's: on
 * the right when it fits inside the bounds, otherwise on the left — always the left inside the
 * editor, whose rail sits at the frame's right edge. Slid up as far as the bounds make it; one
 * taller than they are runs past their foot, cut only where the screen ends.
 *
 * @param row - The hovered row's viewport rectangle.
 * @param size - The card's rendered size, borders included.
 * @param bounds - The area the card opens into.
 * @param screen - The screen, 8px in; without it nothing cuts the card.
 * @returns The card's placement.
 */
export function placeBeside(
  row: AnchorRect,
  size: Size,
  bounds: Bounds,
  screen?: Bounds,
): Placement {
  const fitsRight = row.right + size.width <= bounds.right;
  const top = clamp(row.top, bounds.top, bounds.bottom - size.height);
  const left = Math.max(bounds.left, fitsRight ? row.right : row.left - size.width);
  const room = screen ? screen.bottom - top : Infinity;
  return size.height > room ? { top, left, maxHeight: Math.max(0, room) } : { top, left };
}

/**
 * Where a submenu opens beside its menu: edge to edge, the two sharing one border line, with its
 * first entry level with the entry that opened it — or, when the bounds have no room below, its
 * last entry level with it. On the right of the menu, or on its left when the bounds have no room
 * on the right. Only a submenu that fits neither way slides, as far as the bounds make it.
 *
 * @param entry - Viewport rectangle of the menu entry that opens the submenu.
 * @param menu - Viewport rectangle of the menu, borders included.
 * @param size - The submenu's size, borders included.
 * @param bounds - The area the submenu must stay inside.
 * @returns Which side it opens on, and its top relative to the menu's padding box (inside the
 *   menu's 1px border), for `position: absolute` inside the menu.
 */
export function placeSubmenu(
  entry: AnchorRect,
  menu: AnchorRect,
  size: Size,
  bounds: Bounds,
): { side: 'left' | 'right'; top: number } {
  // The submenu's border lies over the menu's, so it reaches one px less than its width.
  const side = menu.right - 1 + size.width <= bounds.right ? 'right' : 'left';
  // Its border sits one px outside the entry, so its first — or last — entry is level with it.
  const down = entry.top - 1;
  const up = entry.bottom + 1 - size.height;
  let top = clamp(down, bounds.top, bounds.bottom - size.height);
  if (down + size.height <= bounds.bottom) top = down;
  else if (up >= bounds.top) top = up;
  return { side, top: top - (menu.top + 1) };
}
