/**
 * Props of the grouped items browser: the groups to show, actions on groups and items, a callback
 * for when the list is scrolled to the bottom, and `collapseAll` to collapse every group.
 */
export type GroupedItemsBrowserProps = {
  groupedItems: ItemsGroup[];
  groupSecondaryActionConfig?: GroupSecondaryActionConfig;
  itemActionConfig?: ItemActionConfig;
  itemSecondaryActionConfig?: ItemSecondaryActionConfig;
  onScrolledToBottom?: () => void;
  collapseAll?: boolean;
};

/**
 * A group of items.
 */
export type ItemsGroup = {
  title: string;
  id: string;
  items: Item[];
  Icon?: React.ComponentType;
  description?: string;
};

/**
 * An item in the list of grouped items.
 */
export type Item = {
  id: string;
  title: string;
  Icon?: React.ComponentType;
  isDisabled?: boolean;
  hoverTooltip?: string;
  description?: string;
  /** The item picked before: marked, and scrolled into view when the list opens. */
  isSelected?: boolean;
  /** What was picked on the selected item, shown on its row — an aggregation, `Sum`. */
  selectedLabel?: string;
};

/**
 * Secondary action shown on a group header while it is hovered: the icon to render and the click
 * handler.
 */
export type GroupSecondaryActionConfig = {
  SecondaryActionButtonIcon: React.ComponentType<{
    group: ItemsGroup;
  }>;
  onClick(this: void, group: ItemsGroup): void;
};

/**
 * Primary action of an item row: the click handler and an optional label shown on the row while it
 * is hovered or focused.
 */
export type ItemActionConfig = {
  onClick(this: void, item: Item): void;
  getLabel?: (this: void, item: Item) => string;
};

/**
 * Secondary action shown on an item row: the icon to render and the click handler.
 */
export type ItemSecondaryActionConfig = {
  SecondaryActionButtonIcon: React.ComponentType<{ item: Item }>;
  /**
   * When true, the row keeps hover/focus style after the secondary action is clicked (e.g. while a menu is open).
   * The row is cleared when the consumer calls the `onSubmit` callback passed to `onClick`.
   */
  keepFocusedOnClick?: boolean;
  onClick(this: void, item: Item, event: React.MouseEvent, onSubmit: () => void): void;
};
