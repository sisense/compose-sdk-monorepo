/**
 * Which chips a chips row shows, and how it lays them out — a pure function of the measured
 * widths, so the rules can be tested without a browser.
 *
 * The rules are the common chips rules, shared by every chips filter:
 *
 * - **One line** while every chip fits, or while five chips and `+N` fit — then as many whole
 *   chips as fit, the rest behind `+N`, never fewer than two before it.
 * - **Wrap** when five chips and `+N` no longer fit one line: the chips wrap onto more lines at
 *   their own width, at most five and `+N` (a set of six shows all six).
 * - **Stack** at a content width of {@link CHIPS_STACK_WIDTH} or less — a 204px widget less its
 *   8px side padding: one chip under another, each the full width, at most five and `+N`.
 * - **A pick from `+N` takes the last visible slot.** The leading chips keep their places and
 *   the chip it displaces goes behind `+N`, so the row's left edge never reshuffles. A pick
 *   never widens the row: if the picked chip is wider than the one it displaces, one more
 *   leading chip goes behind `+N` instead.
 */

/** The gap between two chips, both ways. */
export const CHIPS_GAP = 4;

/** A chip is never wider than this; a longer label ends with an ellipsis. */
export const CHIP_MAX_WIDTH = 300;

/**
 * The content width at or below which the chips stack: a 204px widget less its 8px side padding.
 * A stacked chip is as wide as the content, so it is 188px at most.
 */
export const CHIPS_STACK_WIDTH = 188;

/** How many chips a wrapped or stacked row shows before `+N`. */
export const CHIPS_WRAP_COUNT = 5;

/** The fewest chips a one-line row shows before `+N`. */
export const CHIPS_MIN_BEFORE_MORE = 2;

/** How a chips row is laid out. */
export type ChipsLayoutMode = 'line' | 'wrap' | 'stack';

/** The chips a row shows, in the order it shows them, and the ones behind `+N`. */
export type ChipsLayout = {
  mode: ChipsLayoutMode;
  visible: string[];
  /** Behind `+N`, in the items' own order. Empty when there is no `+N` chip. */
  hidden: string[];
};

/** What {@link planChips} lays out. */
export type PlanChipsInput = {
  /** Every item's id, in order. */
  ids: readonly string[];
  /** Each item's measured width, already capped at {@link CHIP_MAX_WIDTH}. */
  widths: Readonly<Record<string, number>>;
  /** The `+N` chip's width. */
  moreWidth: number;
  /** The width the row has. */
  available: number;
  /** The selected item's id, or `null`. */
  selected: string | null;
};

/**
 * Puts the selected item into the last slot of `leading` when it is not already among them.
 * @param leading - The leading ids, in order.
 * @param selected - The selected id.
 * @returns The ids to show.
 */
function surface(leading: readonly string[], selected: string | null): string[] {
  /* `null`, not falsy: an empty-string value is a real item (value chips) and is surfaced too. */
  if (selected === null || leading.length === 0 || leading.includes(selected)) {
    return [...leading];
  }
  return [...leading.slice(0, -1), selected];
}

/**
 * Lays out a chips row.
 * @param input - The items, their widths, the room, and the selection; see {@link PlanChipsInput}.
 * @returns The mode, the chips to show and the chips behind `+N`.
 */
export function planChips(input: PlanChipsInput): ChipsLayout {
  const { ids, widths, moreWidth, available, selected } = input;
  const widthOf = (id: string) => widths[id] ?? 0;
  const rowWidth = (shown: readonly string[], withMore: boolean) =>
    shown.reduce((sum, id) => sum + widthOf(id), 0) +
    CHIPS_GAP * Math.max(0, shown.length - 1) +
    (withMore ? CHIPS_GAP + moreWidth : 0);
  const hiddenFrom = (shown: readonly string[]) => ids.filter((id) => !shown.includes(id));
  const capped = (mode: ChipsLayoutMode): ChipsLayout => {
    if (ids.length <= CHIPS_WRAP_COUNT + 1) {
      return { mode, visible: [...ids], hidden: [] };
    }
    const visible = surface(ids.slice(0, CHIPS_WRAP_COUNT), selected);
    return { mode, visible, hidden: hiddenFrom(visible) };
  };

  if (available <= CHIPS_STACK_WIDTH) {
    return capped('stack');
  }
  if (rowWidth(ids, false) <= available) {
    return { mode: 'line', visible: [...ids], hidden: [] };
  }
  const fiveAndMore = rowWidth(ids.slice(0, CHIPS_WRAP_COUNT), ids.length > CHIPS_WRAP_COUNT);
  if (ids.length <= CHIPS_WRAP_COUNT || fiveAndMore > available) {
    return capped('wrap');
  }

  /* One line: as many whole chips as fit beside `+N`, the pick surfaced into the last slot. */
  for (let count = ids.length - 1; count > CHIPS_MIN_BEFORE_MORE; count -= 1) {
    const visible = surface(ids.slice(0, count), selected);
    if (rowWidth(visible, true) <= available) {
      return { mode: 'line', visible, hidden: hiddenFrom(visible) };
    }
  }
  const visible = surface(ids.slice(0, CHIPS_MIN_BEFORE_MORE), selected);
  return { mode: 'line', visible, hidden: hiddenFrom(visible) };
}
