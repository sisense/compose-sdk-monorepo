import type { PivotHeaderFilterColors } from '@sisense/sdk-pivot-ui';

import {
  contrastRatio,
  GRAPHICS_MIN_CONTRAST_RATIO,
  toColor,
  toString,
} from '@/shared/utils/color';
import type { CompleteThemeSettingsInternal, PivotTableStyleOptions } from '@/types';

import { preparePivotStylingProps } from '../helpers/prepare-pivot-styling-props';

/**
 * Returns a CSS color as hex, to measure its contrast, or `undefined` when it can't be parsed
 * (a CSS variable, say).
 *
 * @param color - A CSS color.
 * @returns The color as hex.
 */
const toHex = (color: string): string | undefined => {
  try {
    return toString(toColor(color));
  } catch {
    return undefined;
  }
};

/**
 * Returns the colors of the pivot's header filter buttons, from the theme.
 *
 * - No filter: a funnel outline in the theme's secondary text color.
 * - Filtered: the funnel filled with the theme's brand color, outlined in it when it reads on the
 *   header, else in the theme's primary text color.
 *
 * An outline color must have a contrast of at least 3:1 (WCAG 1.4.11) with every header background
 * it is drawn on (the pivot background, and the header fill when `headersColor` is on); a color
 * that has too little falls back to the next one, ending at the pivot's text color. A color whose
 * contrast can't be measured (a CSS variable, say) is kept.
 *
 * @param themeSettings - The theme settings.
 * @param styleOptions - The pivot style options.
 * @returns The colors of the buttons.
 */
export function getHeaderFilterColors(
  themeSettings: CompleteThemeSettingsInternal | undefined,
  styleOptions: PivotTableStyleOptions | undefined,
): PivotHeaderFilterColors {
  const styling = preparePivotStylingProps(styleOptions, themeSettings);
  const backgrounds = [
    styling.backgroundColor,
    styling.fillOptions.columnsHeaders ? styling.fillColor : undefined,
  ]
    .filter((color): color is string => !!color)
    .map(toHex);

  const isLegible = (color: string) =>
    backgrounds.every(
      (background) =>
        (contrastRatio(toHex(color), background) ?? GRAPHICS_MIN_CONTRAST_RATIO) >=
        GRAPHICS_MIN_CONTRAST_RATIO,
    );
  const firstLegible = (...colors: Array<string | undefined>) => {
    const candidates = colors.filter((color): color is string => !!color);
    return candidates.find(isLegible) ?? styling.textColor;
  };

  const brandColor = themeSettings?.general?.brandColor;
  const primaryTextColor = themeSettings?.typography?.primaryTextColor;
  return {
    icon: firstLegible(themeSettings?.typography?.secondaryTextColor, primaryTextColor),
    activeFill: brandColor ?? firstLegible(primaryTextColor),
    activeStroke: firstLegible(brandColor, primaryTextColor),
  };
}
