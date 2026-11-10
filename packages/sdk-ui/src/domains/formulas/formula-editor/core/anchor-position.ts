/**
 * Placement math for the menus inside the formula editor.
 *
 * Pure: no DOM access — the caller measures the anchor and the viewport and passes them in.
 */

/**
 * Minimum distance kept between a menu and the viewport edges, in px (the legacy Fusion editor's
 * `toOutBound`).
 */
export const VIEWPORT_MARGIN = 15;

/**
 * Viewport-relative rectangle of the element a menu opens from.
 */
export interface AnchorRect {
  top: number;
  left: number;
  right: number;
  bottom: number;
}

/**
 * Width/height of a rendered menu, in px.
 */
export interface Size {
  width: number;
  height: number;
}

/**
 * Usable viewport dimensions, in px.
 */
export interface Viewport {
  width: number;
  height: number;
}

/**
 * Top-left corner of a menu, in viewport (fixed-position) coordinates.
 */
export interface Position {
  left: number;
  top: number;
}

/**
 * Clamps `value` into `[min, max]`; pins to `min` when the range is inverted (the menu is larger
 * than the viewport).
 *
 * @param value - The coordinate to clamp.
 * @param min - The lowest allowed coordinate; it wins when it exceeds `max`.
 * @param max - The highest allowed coordinate.
 * @returns The coordinate limited to the range, or `min` when the range is inverted.
 */
const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(value, max));

/** Gap between a row's menu button and its menu. */
const ROW_MENU_GAP = 2;

/**
 * Places a row's ⋯/⋮ menu: directly BELOW the button and right-aligned to it, so the menu hangs
 * down-and-left from the affordance that opened it. Flips above the button when there is no room
 * below, and is clamped into the viewport.
 *
 * Shared by the shared-formula row menu and the column aggregation menu so the two behave
 * identically — the design board specifies right-of-row for columns, but consistency between the
 * two lists was chosen over that.
 *
 * @param button - Viewport rectangle of the menu button that opened the menu. The menu starts
 * just below its bottom edge (or ends just above its top edge when flipped) and aligns to its
 * right edge.
 * @param size - The menu's rendered size.
 * @param viewport - The usable viewport dimensions.
 * @returns The menu's top-left corner, in viewport (fixed-position) coordinates.
 */
export function placeRowMenu(button: AnchorRect, size: Size, viewport: Viewport): Position {
  const below = button.bottom + ROW_MENU_GAP;
  const fitsBelow = below + size.height <= viewport.height - VIEWPORT_MARGIN;
  const top = fitsBelow
    ? below
    : Math.max(VIEWPORT_MARGIN, button.top - ROW_MENU_GAP - size.height);

  return {
    top,
    left: clamp(
      button.right - size.width,
      VIEWPORT_MARGIN,
      viewport.width - size.width - VIEWPORT_MARGIN,
    ),
  };
}

/**
 * How far above the row the menu starts: its 1px border, so the first item sits level with the row.
 * Where used and Delete take the same spot.
 */
const BESIDE_ROW_LIFT = 1;

/**
 * Places what a row's ⋯ menu opens — the menu itself, and the Where used and Delete popovers it
 * leads to — in one spot, so picking an action never moves it: RIGHT of the ⋯ button, as close to it
 * as {@link placeRowMenu} hangs a menu below it (over the editor's edge, which the button sits just
 * inside of), with the menu's first item level with the row — when that fits before the viewport's
 * right edge (beside a small editor with room around it); otherwise below the button, exactly as
 * {@link placeRowMenu} places a menu.
 *
 * @param row - Viewport rectangle of the row the menu belongs to.
 * @param button - Viewport rectangle of the ⋯ button that opened the menu.
 * @param size - The menu's or popover's rendered size.
 * @param viewport - The usable viewport dimensions.
 * @param reach - How far right of its left edge the menu can reach — wider than `size` when a
 *   submenu opens past its right edge. Defaults to the menu's width.
 * @returns The top-left corner, in viewport (fixed-position) coordinates.
 */
export function placeBesideRow(
  row: AnchorRect,
  button: AnchorRect,
  size: Size,
  viewport: Viewport,
  reach = size.width,
): Position {
  const left = button.right + ROW_MENU_GAP;
  if (left + reach > viewport.width - VIEWPORT_MARGIN) {
    return placeRowMenu(button, size, viewport);
  }
  return {
    left,
    top: clamp(
      row.top - BESIDE_ROW_LIFT,
      VIEWPORT_MARGIN,
      viewport.height - size.height - VIEWPORT_MARGIN,
    ),
  };
}
