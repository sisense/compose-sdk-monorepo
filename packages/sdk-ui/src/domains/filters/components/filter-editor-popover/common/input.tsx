import type { DetailedHTMLProps, InputHTMLAttributes } from 'react';
import { useEffect, useRef } from 'react';

import styled from '@emotion/styled';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';
import { getElementStateColor } from '@/infra/contexts/theme-provider/utils';
import { ERROR_COLOR } from '@/shared/const';
import { ElementStates } from '@/types';

const InputContainer = styled.span`
  display: inline-flex;
  position: relative;
`;

const InputErrorLabel = styled.span`
  position: absolute;
  bottom: -19px;
  left: 0;
  color: ${ERROR_COLOR};
  font-size: 11px;
  white-space: nowrap;
`;

type BaseInputStyleProps = {
  /** Paints the border in the error color, in every state. */
  hasError?: boolean;
};

export const BaseInput = styled('input', {
  shouldForwardProp: (prop) => prop !== 'hasError',
})<Themable & BaseInputStyleProps>`
  box-sizing: border-box;
  border-radius: 4px;
  outline: none;
  background: ${({ theme }) => theme.general.popover.input.backgroundColor};
  color: ${({ theme }) => theme.general.popover.input.textColor};
  line-height: 28px;
  height: 28px;
  border: none;
  text-indent: 8px;
  font-family: inherit;
  padding-right: 8px;
  border: 1px solid
    ${({ theme }) =>
      getElementStateColor(theme.general.popover.input.borderColor, ElementStates.DEFAULT)};

  &:hover {
    border: 1px solid
      ${({ theme }) =>
        getElementStateColor(theme.general.popover.input.borderColor, ElementStates.HOVER)};
  }

  &:focus {
    border: 1px solid
      ${({ theme }) =>
        getElementStateColor(theme.general.popover.input.borderColor, ElementStates.FOCUS)};
  }

  &::placeholder {
    color: inherit;
    opacity: 0.5;
  }

  ${({ hasError }) =>
    hasError &&
    `
    &,
    &:hover,
    &:focus {
      border-color: ${ERROR_COLOR};
    }
  `}

  &[type='number'] {
    padding-right: 0;
  }
`;

type InputProps = DetailedHTMLProps<InputHTMLAttributes<HTMLInputElement>, HTMLInputElement> & {
  error?: boolean | string;
  inputRef?: (input: HTMLInputElement) => void;
};

/**
 * Themed text input with error state support.
 *
 * `className` — and so `styled(Input)` — styles the `<input>` element itself.
 *
 * @param props - Native input attributes, plus `error` (a message, or `true` for the error
 *   border only) and `inputRef`, which receives the mounted input element.
 * @returns The input, with the error message below it when `error` is a non-empty string.
 */
export function Input(props: InputProps) {
  const { themeSettings } = useThemeContext();
  const { error, inputRef, ...baseInputProps } = props;

  const inputElRef = useRef(null);

  useEffect(() => {
    if (inputElRef.current) {
      inputRef?.(inputElRef.current);
    }
  }, [inputRef]);

  return (
    <InputContainer>
      <BaseInput
        theme={themeSettings}
        ref={inputElRef}
        hasError={Boolean(error)}
        {...baseInputProps}
      />
      {error && <InputErrorLabel>{error}</InputErrorLabel>}
    </InputContainer>
  );
}
