import type { ForwardedRef } from 'react';
import React from 'react';

import ThemeProvider from '@mui/material/styles/ThemeProvider';
import MuiTypography, {
  type TypographyProps as MuiTypographyProps,
} from '@mui/material/Typography';

import { EmotionCacheProvider } from '../common/emotion-cache-provider';
import { type TypographyTheme, typographyTheme } from './themes';

/**
 * Props of `Typography`: MUI `Typography` props and `span` attributes, a `dataTestId`, and an
 * optional full MUI theme that replaces (is not merged with) the default `typographyTheme`, which
 * defines the styleguide variants such as `bodyUI`.
 */
export type TypographyProps = MuiTypographyProps & {
  theme?: TypographyTheme;
  dataTestId?: string;
} & React.HTMLAttributes<HTMLSpanElement>;

const Typography = React.forwardRef(function Typography(
  { children, theme = typographyTheme, dataTestId, ...rest }: TypographyProps,
  ref: ForwardedRef<HTMLSpanElement>,
) {
  return (
    <EmotionCacheProvider>
      <ThemeProvider theme={theme}>
        <MuiTypography ref={ref} {...rest} data-testid={dataTestId}>
          {children}
        </MuiTypography>
      </ThemeProvider>
    </EmotionCacheProvider>
  );
});

export default Typography;
export { Typography };
