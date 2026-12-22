import { type FunctionComponent, type InputHTMLAttributes, useEffect, useRef } from 'react';

import classNames from 'classnames';

type CheckboxProps = {
  label?: string;
  isLabelInactive?: boolean;
  wrapperClassName?: string;
  indeterminate?: boolean;
  labelProps?: React.HTMLProps<HTMLLabelElement>;
} & InputHTMLAttributes<HTMLInputElement>;

/**
 * Checkbox with an optional label, which can be shown as inactive, and support for the
 * indeterminate state.
 *
 * @param props - Label, wrapper and label element props, the indeterminate flag, plus the native
 *   input attributes passed through to the checkbox.
 * @returns The rendered component.
 */
export const Checkbox: FunctionComponent<CheckboxProps> = (props) => {
  const {
    wrapperClassName,
    label,
    isLabelInactive,
    indeterminate,
    className,
    labelProps,
    ...checkboxProps
  } = props;
  const labelClassnames = ['csdk-border-l', 'csdk-pl-3'];

  const cbRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cbRef.current) cbRef.current.indeterminate = indeterminate ?? false;
  }, [cbRef, indeterminate]);

  if (isLabelInactive) labelClassnames.push('csdk-opacity-50');

  return (
    <label
      {...labelProps}
      className={classNames(
        'csdk-my-[2px] csdk-flex csdk-items-center csdk-leading-4 csdk-text-[13px]',
        wrapperClassName,
        {
          'csdk-cursor-pointer': !props.disabled,
        },
        className,
        labelProps?.className,
      )}
    >
      <input
        {...checkboxProps}
        ref={cbRef}
        type="checkbox"
        className={classNames(
          'csdk-accent-UI-default csdk-h-checkbox csdk-w-checkbox csdk-m-checkbox',
          {
            'csdk-cursor-pointer': !props.disabled,
          },
        )}
      />
      {label && <span className={labelClassnames.join(' ')}>{label}</span>}
    </label>
  );
};
