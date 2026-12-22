import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import { useFontsLoader } from '@/infra/contexts/theme-provider/fonts-loader/use-fonts-loader';
import type { ThemeSettingsFont } from '@/types';

const FontLoaderContext = createContext<{
  loadedFonts: string[];
}>({
  loadedFonts: [],
});

/** Props of {@link FontsLoader}. */
type FontsLoaderProps = {
  /** Fonts to load; defaults to the fonts of the theme's `typography.fontsLoader`. */
  fonts?: ThemeSettingsFont[];
  /** Content to render once the fonts are loaded. */
  children?: ReactNode;
};

/**
 * Loads fonts that no ancestor `FontsLoader` has loaded, and renders its children once they are
 * loaded, or as soon as one of them fails to load (others may still be loading then). Once
 * rendered, the children stay rendered while a later change of `fonts` loads more fonts.
 *
 * @param props - The fonts to load and the children.
 * @returns The children once the fonts are loaded or one failed, inside the context of loaded
 *   fonts.
 */
export const FontsLoader = (props: FontsLoaderProps) => {
  const { fonts, children } = props;
  const { loadedFonts: prevLoadedFonts } = useContext(FontLoaderContext);
  const { themeSettings } = useThemeContext();
  const { loadedFonts, areAllFontsLoaded } = useFontsLoader(
    fonts || themeSettings.typography.fontsLoader?.fonts || [],
    prevLoadedFonts,
  );

  return (
    <FontLoaderContext.Provider value={{ loadedFonts: [...prevLoadedFonts, ...loadedFonts] }}>
      {areAllFontsLoaded && children}
    </FontLoaderContext.Provider>
  );
};
