// import { CalcStyles, DesignSettings } from '@sbi/styleguide';
import { siColors } from '../../themes';

/**
 * Checkbox styles keyed by the `.MuiCheckbox-root` selector, or an empty object for no styles.
 */
export type MuiCheckbox =
  | {
      '.MuiCheckbox-root': {
        color: string;
        '&:hover': {
          color: string;
          borderRadius: string;
          backgroundColor: string;
        };
      };
    }
  | Record<string, never>;

/**
 * The design settings `calcStyles` reads.
 */
type CheckboxDesignSettings = {
  general: { primaryButtonTextColor: string };
  typography: { primaryTextColor: string };
};

/**
 * Builds checkbox styles from design settings: the primary button text color at rest, and on hover
 * the primary text color over a round, theme-agnostic background. Currently unused: its only call
 * site, in `checkboxTheme.ts`, is commented out.
 *
 * @param designSettings - Design settings; `general.primaryButtonTextColor` and
 * `typography.primaryTextColor` are read.
 * @returns The styles keyed by the `.MuiCheckbox-root` selector.
 */
export const calcStyles = (designSettings: CheckboxDesignSettings): MuiCheckbox => ({
  '.MuiCheckbox-root': {
    color: designSettings.general.primaryButtonTextColor,
    '&:hover': {
      color: designSettings.typography.primaryTextColor,
      borderRadius: '50%',
      backgroundColor: siColors.StBackgroundColors.themeAgnostic,
    },
  },
});
