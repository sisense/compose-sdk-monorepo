import type { sfColors } from '../colors';

/**
 * Sisense-specific colors that the MUI theme carries under `theme.sisense`, declared by the module
 * augmentation in `checkboxTheme.ts`.
 */
export type SisenseTheme = {
  gray: string;
  brand: string;
  faded: string;
  border: string;
  grayText: string;
  shadow: string;
  shadowHover: string;
  sf: typeof sfColors;
};
