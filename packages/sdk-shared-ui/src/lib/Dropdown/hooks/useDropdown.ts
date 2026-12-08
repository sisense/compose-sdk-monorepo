import { useState } from 'react';

import type { MenuItemConfig } from '../../Menu';

/**
 * Holds the open state of a `Dropdown`.
 *
 * @param onSelectItem - Called with the menu item the user selects.
 * @param open - The initial open state; later changes are ignored.
 * @param disabled - Whether the dropdown is disabled; clicks then do not toggle it.
 * @returns The current `isOpen` state, and the handlers: `handleDropdownClick` toggles the
 * dropdown, and `handleOnSelectItem` calls `onSelectItem` and then toggles it closed.
 */
export const useDropdown = (
  onSelectItem: (item: MenuItemConfig) => void,
  open: boolean,
  disabled: boolean,
) => {
  const [isOpen, setIsOpen] = useState(open);

  const handleDropdownClick = () => {
    if (!disabled) {
      setIsOpen(!isOpen);
    }
  };

  const handleOnSelectItem = (item: MenuItemConfig) => {
    onSelectItem(item);
    handleDropdownClick();
  };

  const handlers = {
    handleOnSelectItem,
    handleDropdownClick,
  };

  return { handlers, isOpen };
};
