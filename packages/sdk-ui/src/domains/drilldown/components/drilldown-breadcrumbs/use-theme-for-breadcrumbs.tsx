import { useThemeContext } from '@/infra/contexts/theme-provider';
import { scaleBrightness } from '@/shared/utils/color';

/**
 * Derives the colors and font used by the drilldown breadcrumbs from the current theme.
 *
 * @returns The breadcrumbs theme properties, including the active drill background colors.
 */
export const useThemeForBreadcrumbs = () => {
  const {
    themeSettings: {
      typography: { primaryTextColor, secondaryTextColor, fontFamily },
      general: { backgroundColor, brandColor, primaryButtonTextColor },
      chart: { backgroundColor: chartBackgroundColor },
    },
  } = useThemeContext();

  const activeDrillBackgroundColor: string = scaleBrightness(chartBackgroundColor, -0.02);
  const activeDrillHoverBackgroundColor = scaleBrightness(activeDrillBackgroundColor, -0.05);
  return {
    primaryTextColor,
    secondaryTextColor,
    fontFamily,
    backgroundColor,
    brandColor,
    primaryButtonTextColor,
    chartBackgroundColor,
    activeDrillBackgroundColor,
    activeDrillHoverBackgroundColor,
  };
};
