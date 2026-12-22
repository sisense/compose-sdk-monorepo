import { getDarkFactor, getSlightlyDifferentColor, toColor } from '@/shared/utils/color';
import type { CompleteThemeSettingsInternal, PivotTableStyleOptions } from '@/types';

const PIVOT_DEFAULT_BORDER_COLOR = '#cbced7';
const PIVOT_DEFAULT_HIGHLIGHT_COLOR = '#ffff9c';

/**
 * The styling settings the pivot renderer takes: font, text and background colors, the fill colors
 * and which fills are on, row height, and the highlight (selection) color.
 */
export type PivotStylingProps = {
  fontFamily?: string;
  fontSize?: number;
  textColor?: string;
  backgroundColor?: string;
  borderColor?: string;
  fillColor?: string;
  additionalFillColor?: string;
  alternatingRowsFillColor?: string;
  alternatingColumnsFillColor?: string;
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
 * Whether an alternating fill is on: the switch when it is set, else whether a fill color is set.
 *
 * @param isOn - The fill switch from the style options.
 * @param fillColor - The fill color from the style options.
 * @returns Whether the fill is on, or `undefined` when neither is set.
 */
const isAlternatingFillOn = (isOn?: boolean, fillColor?: string): boolean | undefined =>
  isOn ?? (fillColor !== undefined ? true : undefined);

/**
 * Builds the pivot renderer's styling settings from the pivot style options and the theme.
 *
 * Font, text color and table background come from the style options and fall back to the theme,
 * so a value set on the widget wins over the theme; an empty table background counts as unset. The two derived fill colors are computed from that
 * background, lightened on a dark background and darkened on a light one; they stay `undefined`
 * when there is no background. Alternate rows and columns take their own fill color when the
 * style options set one, else the derived color. The border color is a fixed default, and the
 * selection color falls back to a light yellow when `highlightColor` is not set.
 *
 * @param styleOptions - The pivot table style options.
 * @param themeSettings - The theme settings.
 * @returns The styling settings for the pivot renderer.
 */
export function preparePivotStylingProps(
  styleOptions?: PivotTableStyleOptions,
  themeSettings?: CompleteThemeSettingsInternal,
): PivotStylingProps {
  // `||`, not `??`: an empty table background, as a widget design without one saves, keeps the
  // theme background.
  const backgroundColor =
    styleOptions?.tableBackgroundColor || themeSettings?.chart?.backgroundColor;
  let fillColor;
  let additionalFillColor;
  if (backgroundColor) {
    try {
      const alternatingFactor = getDarkFactor(toColor(backgroundColor)) < 0.5 ? 0.07 : -0.07;
      fillColor = getSlightlyDifferentColor(backgroundColor, alternatingFactor);
      additionalFillColor = getSlightlyDifferentColor(backgroundColor, alternatingFactor * 1.5);
    } catch {
      // A background the color parser cannot read, such as `var(--x)`, still reaches the CSS;
      // the fills then take the renderer's defaults.
      fillColor = undefined;
      additionalFillColor = undefined;
    }
  }

  return {
    fontFamily: styleOptions?.fontFamily ?? themeSettings?.typography?.fontFamily,
    fontSize: styleOptions?.fontSize,
    textColor: styleOptions?.textColor ?? themeSettings?.chart?.textColor,
    backgroundColor,
    borderColor: PIVOT_DEFAULT_BORDER_COLOR,
    fillColor,
    additionalFillColor,
    alternatingRowsFillColor: styleOptions?.alternatingRowsFillColor,
    alternatingColumnsFillColor: styleOptions?.alternatingColumnsFillColor,
    fillOptions: {
      alternatingRows: isAlternatingFillOn(
        styleOptions?.alternatingRowsColor,
        styleOptions?.alternatingRowsFillColor,
      ),
      alternatingColumns: isAlternatingFillOn(
        styleOptions?.alternatingColumnsColor,
        styleOptions?.alternatingColumnsFillColor,
      ),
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
