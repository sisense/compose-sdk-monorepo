import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { useThemeContext } from '@/infra/contexts/theme-provider/theme-context';
import { useDateFormatter } from '@/shared/hooks/useDateFormatter.js';

import type { BuildContext, HighchartBasedChartTypes } from '../types.js';

/**
 * Collects the app-level settings every Highcharts options builder reads.
 *
 * @returns The `extraConfig` of the build context: the translate function, the theme settings,
 *   the date formatter, whether accessibility is enabled (default `false`) and whether default
 *   number formatting is enabled (default `true`). Memoized, so it changes only when one of
 *   them does.
 */
export function useExtraConfig(): BuildContext<HighchartBasedChartTypes>['extraConfig'] {
  const { app } = useSisenseContext();
  const { t: translate } = useTranslation();
  const { themeSettings } = useThemeContext();
  const dateFormatter = useDateFormatter();

  return useMemo(
    () => ({
      translate,
      themeSettings,
      dateFormatter,
      accessibilityEnabled: app?.settings?.accessibilityConfig?.enabled || false,
      defaultNumberFormattingEnabled:
        app?.settings?.chartConfig?.defaultNumberFormatting?.enabled ?? true,
    }),
    [
      translate,
      themeSettings,
      dateFormatter,
      app?.settings?.accessibilityConfig?.enabled,
      app?.settings?.chartConfig?.defaultNumberFormatting?.enabled,
    ],
  );
}
