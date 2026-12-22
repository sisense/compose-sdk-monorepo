import { useMemo } from 'react';

import { useThemeContext } from '@/infra/contexts/theme-provider/theme-context';

import { resolveBrowserTheme, type ResolvedBrowserTheme } from '../resolve-browser-theme';

/**
 * Resolves the browser theme from the surrounding theme context.
 *
 * @returns The browser theme, recomputed only when the theme settings change.
 */
export const useBrowserTheme = (): ResolvedBrowserTheme => {
  const { themeSettings } = useThemeContext();
  return useMemo(() => resolveBrowserTheme(themeSettings), [themeSettings]);
};
