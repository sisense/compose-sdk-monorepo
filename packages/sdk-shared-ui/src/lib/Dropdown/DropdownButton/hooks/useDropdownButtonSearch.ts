import type { RefObject, SyntheticEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

import type { DropdownInputProps, DropdownItem } from '../../types';

/**
 * Manages the search input of a dropdown trigger. Each time the dropdown opens, it resets the input
 * to the caption of the selected item and selects the text. While the dropdown is closed, including
 * on mount, it calls `searchInputProps.onChange('')` to clear the search.
 *
 * @param isOpen - Whether the dropdown is open.
 * @param selectedItem - The selected item, whose caption seeds the input.
 * @param searchInputProps - The caller's search input props; `onChange` receives each search term.
 * @param ref - The element that contains the search `input`, used to select its text.
 * @returns The current input props, and the handlers: `handleOnSearchInputClick` stops the click
 * from propagating, and `handleOnSearchInputChange` reports and stores the new term.
 */
export const useDropdownButtonSearch = (
  isOpen: boolean,
  selectedItem?: DropdownItem,
  searchInputProps?: DropdownInputProps,
  ref?: RefObject<HTMLDivElement | null>,
) => {
  const [inputProps, setInputProps] = useState({
    ...searchInputProps,
    value: selectedItem?.caption,
  });

  const handleOnSearchInputClick = (event: SyntheticEvent): void => {
    event.stopPropagation();
  };

  const handleOnSearchInputChange = (value: string): void => {
    searchInputProps?.onChange(value);
    setInputProps({ ...searchInputProps, value });
  };

  const selectInputValue = useCallback((): void => {
    const inputElement = ref?.current?.getElementsByTagName('input')[0];
    inputElement?.select();
  }, [ref]);

  useEffect(() => {
    if (isOpen) {
      setInputProps({ ...searchInputProps, value: selectedItem?.caption });
      selectInputValue();
    } else {
      searchInputProps?.onChange('');
    }
  }, [isOpen, searchInputProps, selectedItem?.caption, selectInputValue]);

  useEffect(() => {
    if (isOpen && inputProps.value !== searchInputProps?.value) {
      selectInputValue();
    }
  }, [inputProps.value, isOpen, searchInputProps?.value, selectInputValue]);

  const handlers = {
    handleOnSearchInputClick,
    handleOnSearchInputChange,
  };

  return { handlers, inputProps };
};
