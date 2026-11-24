import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { useThemeContext } from '@/infra/contexts/theme-provider/theme-context';
import { useDateFormatter } from '@/shared/hooks/useDateFormatter.js';

import type { BuildContext, HighchartBasedChartTypes } from '../types.js';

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
