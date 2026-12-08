import { type ReactNode } from 'react';

export type Focusable = {
  focus?: boolean;
};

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
