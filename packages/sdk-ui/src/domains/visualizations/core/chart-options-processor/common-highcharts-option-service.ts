import { merge } from 'ts-deepmerge';

import type { CompleteThemeSettingsInternal } from '@/types';

import type { HighchartsOptionsInternal } from './chart-options-service';

// Highcharts default is 1000ms
export const DEFAULT_ANIMATION_DURATION_MS_INIT = 600;

// Highcharts default is 500ms
export const DEFAULT_ANIMATION_DURATION_MS_UPDATE = 300;

/**
 * Applies the Highcharts options every chart shares: accessibility, the initial and redraw
 * animation durations from the theme (an `'auto'` duration uses the SDK defaults above), and
 * boost settings.
 *
 * @param chartOptions - The Highcharts options to extend. Not mutated.
 * @param themeSettings - The theme, for the animation durations.
 * @param accessibilityEnabled - Whether the Highcharts accessibility module is on.
 * @returns New Highcharts options with the common settings merged in.
 */
export const applyCommonHighchartsOptions = (
  chartOptions: HighchartsOptionsInternal,
  themeSettings: CompleteThemeSettingsInternal,
  accessibilityEnabled: boolean,
): HighchartsOptionsInternal => {
  const initAnimation = {
    duration:
      themeSettings.chart.animation.init.duration === 'auto'
        ? DEFAULT_ANIMATION_DURATION_MS_INIT
        : themeSettings.chart.animation.init.duration,
  };
  const updateAnimation = {
    duration:
      themeSettings.chart.animation.redraw.duration === 'auto'
        ? DEFAULT_ANIMATION_DURATION_MS_UPDATE
        : themeSettings.chart.animation.redraw.duration,
  };
  return merge(chartOptions, {
    accessibility: { enabled: accessibilityEnabled },
    chart: { animation: updateAnimation },
    plotOptions: {
      series: { animation: initAnimation },
    },
    boost: { useGPUTranslations: true, usePreAllocated: true },
  });
};

/**
 * Composable variant of applyCommonHighchartsOptions.
 * Returns a function that applies common highcharts options to the chart options.
 *
 * @param themeSettings - The theme settings to use.
 * @param accessibilityEnabled - Whether accessibility is enabled.
 * @returns A function that applies common highcharts options to the chart.
 */
export function withCommonHighchartsOptions(
  themeSettings: CompleteThemeSettingsInternal,
  accessibilityEnabled: boolean,
): (chartOptions: HighchartsOptionsInternal) => HighchartsOptionsInternal {
  return (chartOptions: HighchartsOptionsInternal) =>
    applyCommonHighchartsOptions(chartOptions, themeSettings, accessibilityEnabled);
}
