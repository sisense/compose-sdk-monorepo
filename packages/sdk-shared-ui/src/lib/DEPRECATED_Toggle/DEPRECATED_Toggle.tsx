import React from 'react';

import classnames from 'classnames';

/**
 * Props of `DEPRECATED_Toggle`: a controlled on/off switch with an optional text label.
 */
export type ToggleProps = {
  checked: boolean;
  className?: string;
  disabled?: boolean;
  inline?: boolean;
  onChange: (evt: React.ChangeEvent<HTMLInputElement>) => void;
  text?: string;
};

/**
 * Renders the legacy styleguide toggle switch: a native checkbox styled as a switch, followed by an
 * optional text label.
 *
 * @param props - The checked state, change handler, optional label and styling options.
 * @returns The toggle container element.
 */
// eslint-disable-next-line @typescript-eslint/naming-convention
const DEPRECATED_Toggle = (props: ToggleProps) => {
  const { checked, onChange, className = '', disabled = false, inline = false, text = '' } = props;
  const inputProps = {
    checked,
    disabled,
    onChange,
  };
  const cssPrefix = 'custom-togglebtn';
  const containerClass = classnames(
    cssPrefix,
    {
      [`${cssPrefix}--inline`]: inline,
    },
    className,
  );
  const checkboxClass = `${cssPrefix}__icon`;

  return (
    <div className={containerClass}>
      <label className={`${cssPrefix}__label`}>
        <input type="checkbox" className={`${cssPrefix}__input`} {...inputProps} />
        <span className={checkboxClass} />
        {text && <span className={`${cssPrefix}__text`}>{text}</span>}
      </label>
    </div>
  );
};

export default DEPRECATED_Toggle;
export { DEPRECATED_Toggle };
