/**
 * Grid widths, in pixels, from which the browser lays its cards out in one more column: two from
 * 512, three from 896, four from 1280.
 */
export const BROWSER_COLUMN_BREAKPOINTS = [512, 896, 1280] as const;

/**
 * Number of card columns for a grid of the given width, when no item size was asked for.
 *
 * @param width - The grid's width in pixels; `0` before it has been measured.
 * @returns 1 to 4 columns; 2 while the width is not known yet, so the first paint is not one long
 * column.
 */
export const resolveBrowserColumnCount = (width: number): number =>
  width <= 0
    ? 2
    : 1 + BROWSER_COLUMN_BREAKPOINTS.filter((breakpoint) => width >= breakpoint).length;
