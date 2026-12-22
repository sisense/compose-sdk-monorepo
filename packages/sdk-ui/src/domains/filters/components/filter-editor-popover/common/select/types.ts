import { type ReactNode } from 'react';

/** Props of a select field that can be shown as focused. */
export type Focusable = {
  focus?: boolean;
};

/** Item of a select dropdown: its value, and an optional label and icon. */
export type SelectItem<Value> = {
  value: Value;
  displayValue?: string;
  icon?: ReactNode;
  /**
   * Whether the item is selected but inactive (e.g. a deactivated filter member).
   * An inactive item keeps its selection state and is rendered with a dimmed label.
   */
  inactive?: boolean;
};
