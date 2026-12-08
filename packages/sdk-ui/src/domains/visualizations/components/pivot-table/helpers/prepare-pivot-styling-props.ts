import { getDarkFactor, getSlightlyDifferentColor, toColor } from '@/shared/utils/color';
import type { CompleteThemeSettingsInternal, PivotTableStyleOptions } from '@/types';

const PIVOT_DEFAULT_BORDER_COLOR = '#cbced7';
const PIVOT_DEFAULT_HIGHLIGHT_COLOR = '#ffff9c';

/**
 * The styling settings the pivot renderer takes: theme colors and font, which fill options are on,
 * row height, and the highlight (selection) color.
 */
export type PivotStylingProps = {
  fontFamily?: string;
  textColor?: string;
  backgroundColor?: string;
  borderColor?: string;
  fillColor?: string;
  additionalFillColor?: string;
  fillOptions: {
    alternatingRows?: boolean;
    alternatingColumns?: boolean;
    columnsHeaders?: boolean;
    rowMembers?: boolean;
    totals?: boolean;
  };
  rowHeight?: number;
  isAutoHeight: boolean;
  navigationPrimaryColor?: string;
  navigationSecondaryColor?: string;
  selectionColor: string;
};

/**
 * Builds the pivot renderer's styling settings from the pivot style options and the theme.
 *
 * Font, text and background colors come from the theme. The two alternating fill colors are
 * derived from the theme's chart background, lightened on a dark background and darkened on a
 * light one; they stay `undefined` when the theme has no chart background. The border color is a
 * fixed default, and the selection color falls back to a light yellow when `highlightColor` is not
 * set.
 *
 * @param styleOptions - The pivot table style options.
 * @param themeSettings - The theme settings.
 * @returns The styling settings for the pivot renderer.
 */
export function preparePivotStylingProps(
  styleOptions?: PivotTableStyleOptions,
  themeSettings?: CompleteThemeSettingsInternal,
): PivotStylingProps {
  let fillColor;
  let additionalFillColor;
  if (themeSettings?.chart?.backgroundColor) {
    const alternatingFactor =
      getDarkFactor(toColor(themeSettings?.chart?.backgroundColor)) < 0.5 ? 0.07 : -0.07;
    fillColor = getSlightlyDifferentColor(themeSettings?.chart?.backgroundColor, alternatingFactor);
    additionalFillColor = getSlightlyDifferentColor(
      themeSettings?.chart?.backgroundColor,
      alternatingFactor * 1.5,
    );
  }

  return {
    fontFamily: themeSettings?.typography?.fontFamily,
    textColor: themeSettings?.chart?.textColor,
    backgroundColor: themeSettings?.chart?.backgroundColor,
    borderColor: PIVOT_DEFAULT_BORDER_COLOR,
    fillColor,
    additionalFillColor,
    fillOptions: {
      alternatingRows: styleOptions?.alternatingRowsColor,
      alternatingColumns: styleOptions?.alternatingColumnsColor,
      columnsHeaders: styleOptions?.headersColor,
      rowMembers: styleOptions?.membersColor,
      totals: styleOptions?.totalsColor,
    },
    rowHeight: styleOptions?.rowHeight,
    isAutoHeight: styleOptions?.isAutoHeight ?? false,
    navigationPrimaryColor: themeSettings?.typography?.primaryTextColor,
    navigationSecondaryColor: themeSettings?.typography?.secondaryTextColor,
    selectionColor: styleOptions?.highlightColor ?? PIVOT_DEFAULT_HIGHLIGHT_COLOR,
  };
}
