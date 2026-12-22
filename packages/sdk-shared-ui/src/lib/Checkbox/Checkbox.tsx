import React, { forwardRef } from 'react';

import type { CheckboxProps as MuiCheckboxProps } from '@mui/material/Checkbox';
import MuiCheckbox from '@mui/material/Checkbox';
import ThemeProvider from '@mui/material/styles/ThemeProvider';

import { EmotionCacheProvider } from '../common/emotion-cache-provider';
import { type CheckboxTheme, checkboxTheme } from './themes';

/**
 * Props of `Checkbox`: MUI `Checkbox` props, a `dataTestId`, and an optional full MUI theme that
 * replaces (is not merged with) the default `checkboxTheme`. The other fields mirror
 * `DEPRECATED_Checkbox`; `Checkbox` does not interpret them and forwards them to MUI as they are.
 */
export type CheckboxProps = {
  dataTestId?: string;
  disabled?: boolean;
  inline?: boolean;
  onDescriptionClick?: () => void;
  text?: string;
  textClassName?: string;
  title?: string;
  transparent?: boolean;
  inputCheckboxClassName?: string;
} & MuiCheckboxProps & { theme?: CheckboxTheme };

const Checkbox = forwardRef<HTMLButtonElement, CheckboxProps>(function Checkbox(
  { theme = checkboxTheme, dataTestId, ...rest },
  ref,
) {
  return (
    <EmotionCacheProvider>
      <ThemeProvider theme={theme}>
        <MuiCheckbox data-testid={dataTestId} ref={ref} {...rest} />
      </ThemeProvider>
    </EmotionCacheProvider>
  );
});

export default Checkbox;
export { Checkbox };
