import type { FC } from 'react';
import React, { useRef } from 'react';

import classNames from 'classnames';

import type { DropdownInputProps, DropdownItem } from '../types';
import style from './DropdownButton.module.scss';
import { DropdownButtonBody } from './DropdownButtonBody';
import { DropdownButtonSearch } from './DropdownButtonSearch';
import { useDropdownButtonSearch } from './hooks';

/**
 * Props of `DropdownButton`: the dropdown items and the selected id, the open state, and display
 * options. With `searchInputProps`, an open dropdown shows a search input instead of the button.
 */
export type DropdownButtonProps = {
  items?: DropdownItem[];
  selectedShowIcon?: boolean;
  placeholder?: string;
  disabled?: boolean;
  selectedItemId?: string;
  width?: number;
  inlineVariant?: boolean;
  classNameDropdown?: string;
  classNameButton?: string;
  classNameSearch?: string;
  searchInputProps?: DropdownInputProps;
  isOpen?: boolean;
};

/**
 * Renders the trigger of a `Dropdown`. While the dropdown is open and enabled and has
 * `searchInputProps`, it renders a search input; otherwise it renders the caption of the selected
 * item (or the placeholder) with a down arrow.
 *
 * @param props - The items, selected id, open state, search input props and display options.
 * @returns The search input or the button body.
 */
export const DropdownButton: FC<DropdownButtonProps> = (props) => {
  const {
    items = [],
    selectedShowIcon = true,
    placeholder = '',
    disabled,
    selectedItemId,
    width,
    inlineVariant,
    classNameDropdown,
    classNameButton,
    classNameSearch,
    searchInputProps,
    isOpen = false,
  } = props;
  const selectedItem = items.find((item) => item.id === selectedItemId);
  const ref = useRef<HTMLDivElement>(null);

  const {
    inputProps,
    handlers: { handleOnSearchInputClick, handleOnSearchInputChange },
  } = useDropdownButtonSearch(isOpen, selectedItem, searchInputProps, ref);

  const dropDownButtonClasses = classNames(
    classNameButton,
    style.dropdownButton,
    {
      [style.disabled]: disabled,
      [style.open]: isOpen,
      [style.inlineVariant]: inlineVariant,
    },
    classNameDropdown,
  );

  return (
    <>
      {searchInputProps && isOpen && !disabled ? (
        <DropdownButtonSearch
          ref={ref}
          width={width}
          onClick={handleOnSearchInputClick}
          inputProps={{ ...inputProps, onChange: handleOnSearchInputChange }}
          className={classNameSearch}
        />
      ) : (
        <DropdownButtonBody
          selectedItem={selectedItem}
          width={width}
          placeholder={placeholder}
          selectedShowIcon={selectedShowIcon}
          dropDownButtonClasses={dropDownButtonClasses}
        />
      )}
    </>
  );
};
