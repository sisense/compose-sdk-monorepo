import type { FunctionComponent, InputHTMLAttributes } from 'react';

import styled from '@emotion/styled';

type RadioProps = { label?: string } & InputHTMLAttributes<HTMLInputElement>;

/**
 * Radio button followed by its label.
 *
 * @param props - Label, plus the native input attributes passed through to the radio input.
 * @returns The rendered component.
 */
export const Radio: FunctionComponent<RadioProps> = (props) => {
  return (
    <label>
      <input
        {...props}
        className={
          'csdk-accent-UI-default csdk-text-UI-default  csdk-w-radio csdk-h-radio csdk-m-radio ' +
          props.className
        }
        type={'radio'}
      />
      {props.label}
    </label>
  );
};

const StyledDiv = styled('div')({
  '::-webkit-scrollbar': {
    width: '8px',
    height: '8px',
  },
  '::-webkit-scrollbar-track': {
    backgroundColor: 'transparent',
  },
  '::-webkit-scrollbar-thumb': {
    backgroundColor: '#c2c2c2',
    borderRadius: '4px',
    border: `1px solid transparent`,
    backgroundClip: 'content-box',
    minHeight: '20px',
    minWidth: '20px',
  },
  '::-webkit-scrollbar-thumb:hover': {
    backgroundColor: '#7d7d7d',
    border: `none`,
  },
});

/** Props of {@link RadioGroup}. */
export type RadioGroupProps = {
  items: string[];
  currentSelection?: string;
  title?: string;
  className?: string;
} & InputHTMLAttributes<HTMLInputElement>;

/**
 * Titled, scrollable group of radio buttons, one per item, with the current selection
 * checked.
 *
 * @param props - Items, current selection, title and class name, plus the native input attributes
 *   passed to every radio button.
 * @returns The rendered component.
 */
export const RadioGroup: FunctionComponent<RadioGroupProps> = (props) => {
  const { items, currentSelection, title, className, ...radioProps } = props;
  return (
    <StyledDiv className={className}>
      <div className="csdk-ml-1.5">{title}</div>
      {items.map((item, i) => (
        <Radio
          key={i}
          value={item}
          label={item}
          checked={item === currentSelection}
          {...radioProps}
        />
      ))}
    </StyledDiv>
  );
};
