import { overrideWithCustomSettings } from '@/shared/utils/override-with-custom-settings';
import type { ThemeSettings } from '@/types';

import type { LegacyIndicatorChartOptions } from '../types.js';

/**
 * Overrides the indicator drawing options with the theme settings that the dictionary maps them
 * to. A theme setting that is missing or falsy (such as `0` or an empty string) leaves the option
 * as it is.
 *
 * @param themeSettings - The theme settings.
 * @param legacyOptionsToThemeSettingsDictionary - Maps each drawing option path to a theme
 *   settings path.
 * @param legacyChartOptions - The drawing options to override; they are not mutated.
 * @returns A copy of the drawing options with the theme settings applied.
 */
export function overrideWithThemeSettings(
  themeSettings: ThemeSettings,
  legacyOptionsToThemeSettingsDictionary: Record<string, string>,
  legacyChartOptions: LegacyIndicatorChartOptions,
): LegacyIndicatorChartOptions {
  return overrideWithCustomSettings(
    themeSettings,
    legacyOptionsToThemeSettingsDictionary,
    legacyChartOptions,
  );
}
