import React from 'react';

import { DEPRECATED_Icon } from '../DEPRECATED_Icon';
import styles from './CheckableList.module.scss';

type Item = {
  name: string;
  value: string;
  checked: boolean;
  dataTestId?: string;
};

/**
 * Props of `CheckableList`: the items to list, a handler called with the `value` of the clicked
 * item, and an optional class name for the list container.
 */
export type CheckableListProps = {
  items: Item[];
  onChange: (value: string) => void;
  className?: string;
};

/**
 * Renders a list of rows, each with the item name and a check mark when the item is checked.
 * Clicking a row does not toggle it: it calls `onChange` with the row's `value`, and the caller is
 * expected to update `checked`.
 *
 * @param props - The items to render, the click handler and an optional container class name.
 * @returns The list container with one row per item.
 */
const CheckableList = (props: CheckableListProps) => {
  const { items, className, onChange } = props;
  return (
    <div className={className}>
      {items.map((item) => (
        <div
          key={item.value}
          className={styles.item}
          onClick={() => onChange(item.value)}
          data-testid={item.dataTestId}
        >
          <span className={styles.name}>{item.name}</span>
          {item.checked && (
            <DEPRECATED_Icon className={styles.icon} name="general-vi-small-white" />
          )}
        </div>
      ))}
    </div>
  );
};

export default CheckableList;
export { CheckableList };
