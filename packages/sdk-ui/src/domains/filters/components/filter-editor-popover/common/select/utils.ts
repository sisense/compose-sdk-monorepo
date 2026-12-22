import type { PopoverAnchorPosition } from '@/shared/components/popover';

import type { SelectItem } from './types.js';

/**
 * Places a popover below its anchor, or above it when the content does not fit below.
 *
 * @param anchorEl - The element the popover is anchored to.
 * @param contentHeight - The popover content height, in pixels.
 * @returns The anchor position: below the anchor when there is no anchor or height, or the
 *   content fits between the anchor and the bottom of the window; above it otherwise.
 */
export const calculatePopoverPosition = (
  anchorEl: HTMLDivElement | null,
  contentHeight?: number,
): PopoverAnchorPosition => {
  const positionBottom: PopoverAnchorPosition = {
    anchorEl: anchorEl as HTMLElement,
    anchorOrigin: { vertical: 'bottom', horizontal: 'center' },
    contentOrigin: {
      vertical: 'top',
      horizontal: 'center',
    },
  };
  const positionTop: PopoverAnchorPosition = {
    anchorEl: anchorEl as HTMLElement,
    anchorOrigin: { vertical: 'top', horizontal: 'center' },
    contentOrigin: {
      vertical: 'bottom',
      horizontal: 'center',
    },
  };

  if (!anchorEl || !contentHeight) {
    return positionBottom;
  }

  const shouldPlaceOnBottom =
    window.innerHeight - anchorEl.getBoundingClientRect().bottom > contentHeight;

  return shouldPlaceOnBottom ? positionBottom : positionTop;
};

const MAX_DISPLAY_ITEMS = 3;

/**
 * Builds the text a select field shows for its selected values.
 *
 * @param items - The select items, which supply the labels.
 * @param values - The selected values.
 * @returns The labels of the selected items, comma-separated, for up to three values, a
 *   `N selected` count for more, or `undefined` when none is selected.
 */
export function getSelectedItemsDisplayValue<Value>(
  items: SelectItem<Value>[],
  values: Value[],
): string | undefined {
  if (values.length === 0) {
    return undefined;
  }

  if (values.length > MAX_DISPLAY_ITEMS) {
    return `${values.length} selected`;
  }

  return items
    .filter((item) => values.includes(item.value))
    .map(({ value, displayValue }) => displayValue ?? value)
    .join(', ');
}

/**
 * Marks the items whose value is in `inactiveValues` as inactive.
 *
 * @param items - Select items to mark.
 * @param inactiveValues - Values of the items to render as inactive.
 * @returns New items, each with `inactive` set to whether its value is in `inactiveValues`.
 */
export function withInactiveItems<Value>(
  items: SelectItem<Value>[],
  inactiveValues: readonly Value[],
): SelectItem<Value>[] {
  return items.map((item) => ({ ...item, inactive: inactiveValues.includes(item.value) }));
}
