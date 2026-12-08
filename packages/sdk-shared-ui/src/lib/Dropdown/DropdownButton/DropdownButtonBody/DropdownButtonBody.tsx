import type { FC } from 'react';
import React from 'react';

import { DEPRECATED_Icon } from '../../../DEPRECATED_Icon';
import type { DropdownItem } from '../../types';
import style from '../DropdownButton.module.scss';

/**
 * Props of `DropdownButtonBody`: the selected item to show, a fixed width in pixels, the button
 * class names, and the placeholder shown when nothing is selected.
 */
export type DropdownButtonBodyProps = {
  selectedItem?: DropdownItem;
  width?: number;
  dropDownButtonClasses?: string;
  resolvedCaptionClassName?: string;
  selectedShowIcon?: boolean;
  placeholder?: string;
};

/**
 * Renders the button state of a dropdown trigger: the icon of the selected item (when
 * `selectedShowIcon` is set) and its caption, or the placeholder, followed by a down arrow.
 *
 * @param props - The selected item, width, class names and placeholder.
 * @returns The button body element.
 */
export const DropdownButtonBody: FC<DropdownButtonBodyProps> = (props) => {
  const {
    selectedItem,
    width,
    dropDownButtonClasses,
    selectedShowIcon = true,
    placeholder = '',
  } = props;
  const { caption, iconName } = selectedItem || {};
  const styles = width ? { width, minWidth: 'inherit' } : {};

  return (
    <div className={dropDownButtonClasses} title={caption} style={styles}>
      {selectedShowIcon && iconName && (
        <DEPRECATED_Icon className={style.selectedIcon} name={iconName} />
      )}
      <div className={style.chosenTitle}>{caption || placeholder}</div>
      <div className={style.clickIcon}>
        <DEPRECATED_Icon name={'general-arrow-down'} />
      </div>
    </div>
  );
};
