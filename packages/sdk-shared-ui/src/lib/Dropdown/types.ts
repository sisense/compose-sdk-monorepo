import type React from 'react';

import type { Input } from '../Input';

/**
 * The `Input` props a `Dropdown` passes to its search input.
 */
export type DropdownInputProps = Pick<
  React.ComponentProps<typeof Input>,
  'onChange' | 'value' | 'search' | 'onClicked'
>;

/**
 * One option of a `Dropdown`: its id, its caption, and an optional icon, tooltip and disabled
 * state. When the caption is empty, the menu shows the id instead, but the button shows the
 * placeholder while that item is selected.
 */
export type DropdownItem = {
  id: string;
  caption: string;
  iconName?: string;
  iconClass?: string;
  tooltip?: string | React.ReactNode;
  disabled?: boolean;
};
