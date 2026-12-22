import React, { type ForwardedRef, forwardRef } from 'react';

import type { ButtonProps as MuiButtonProps } from '@mui/material/Button';
import MuiButton from '@mui/material/Button';
import { ThemeProvider } from '@mui/material/styles';
import { deepmerge } from '@mui/utils';

import { EmotionCacheProvider } from '../common/emotion-cache-provider';
import { type ButtonsTheme, buttonsTheme } from './themes';

/**
 * Props of `Button`: MUI `Button` props and native button attributes, plus an optional `MuiButton`
 * theme override that is deep-merged over the default `buttonsTheme`.
 */
export type ButtonProps = {
  theme?: ButtonsTheme;
} & MuiButtonProps &
  React.ButtonHTMLAttributes<HTMLButtonElement>;

const Button = forwardRef(function Button(
  props: ButtonProps,
  ref: ForwardedRef<HTMLButtonElement>,
) {
  const { children, theme, ...rest } = props;

  const appliedButtonTheme = theme
    ? deepmerge(buttonsTheme, {
        components: {
          MuiButton: theme,
        },
      })
    : buttonsTheme;

  return (
    <EmotionCacheProvider>
      <ThemeProvider theme={appliedButtonTheme}>
        <MuiButton {...rest} ref={ref}>
          {children}
        </MuiButton>
      </ThemeProvider>
    </EmotionCacheProvider>
  );
});

export default Button;
export { Button };
