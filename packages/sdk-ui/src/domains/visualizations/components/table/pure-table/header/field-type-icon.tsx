import React from 'react';

import { isBoolean, isDatetime, isNumber, isText } from '@sisense/sdk-data';
import classnames from 'classnames';

import styles from '../styles/field-type-icon.module.scss';

type Props = {
  columnType: string;
};

/**
 * Renders the small icon in a table column header that shows the column's data type: number,
 * date, text or boolean.
 *
 * @param props - The column's data type (`columnType`), which picks the icon.
 * @returns The icon element.
 */
export const FieldTypeIcon = (props: Props) => {
  const { columnType } = props;
  return (
    <div
      className={classnames(styles.icon, {
        [styles.numberIcon]: isNumber(columnType),
        [styles.dateIcon]: isDatetime(columnType),
        [styles.textIcon]: isText(columnType),
        [styles.booleanIcon]: isBoolean(columnType),
      })}
    />
  );
};
