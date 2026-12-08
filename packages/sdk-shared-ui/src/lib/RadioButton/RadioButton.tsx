import React from 'react';

import classnames from 'classnames';

import style from './RadioButton.module.scss';

/**
 * Props of `RadioButton`: a controlled native radio input with a text label.
 */
export type RadioButtonProps = {
  checked: boolean;
  value: string;
  text: string;
  disabled?: boolean;
  inline?: boolean;
  name?: string;
  onChange: (evt: React.ChangeEvent<HTMLInputElement>) => void;
  preventClick?: boolean;
  title?: string;
  inputRadioButtonClassName?: string;
  className?: string;
  textClassName?: string;
  dataTestId?: string;
};

/**
 * Renders the styleguide radio button: a native radio input with a custom indicator and a text
 * label. With `preventClick`, change events are cancelled and stopped, and `onChange` is not
 * called; menu items use this to handle the click themselves.
 *
 * @param props - The checked state, value, label, change handler and styling options.
 * @returns The radio button container element.
 */
const RadioButton = (props: RadioButtonProps) => {
  const {
    checked,
    text,
    disabled = false,
    inline = false,
    title = '',
    name = '',
    value,
    onChange,
    preventClick,
    inputRadioButtonClassName,
    className,
    textClassName,
    dataTestId = undefined,
  } = props;
  const inputProps = {
    disabled,
    name,
    value,
    ...(title && !disabled && { title }),
  };
  const handleChange = (evt: React.ChangeEvent<HTMLInputElement>) => {
    if (preventClick) {
      evt.preventDefault();
      evt.stopPropagation();
      return;
    }

    onChange(evt);
  };

  const radioButtonClasses = classnames(
    'custom-radiobtn',
    {
      'custom-radiobtn--inline': inline,
      [style.disabled]: disabled,
    },
    className,
  );

  return (
    <div className={radioButtonClasses}>
      <label className="custom-radiobtn__label">
        <div
          className={classnames(
            style.sharedComponentsInputRadioButton,
            inputRadioButtonClassName,
            {},
          )}
        >
          <input
            className="custom-radiobtn__input"
            type="radio"
            onChange={handleChange}
            checked={checked}
            data-testid={dataTestId}
            {...inputProps}
          />
          <span className="custom-radiobtn__icon" />
        </div>
        <span className={classnames('custom-radiobtn__text', textClassName)}>{text}</span>
      </label>
    </div>
  );
};

export default RadioButton;
export { RadioButton };
