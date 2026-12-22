import type { PropsWithChildren } from 'react';
import { type FunctionComponent } from 'react';

import { DashboardModule } from '@/domains/dashboarding/dashboard-module/dashboard-module.js';
import { EmotionCacheProvider } from '@/infra/contexts/emotion-cache-provider';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider';
import { ModalProvider } from '@/infra/contexts/modal-provider/modal-provider';
import { ModuleProvider } from '@/infra/modules';

import type { CustomContextProviderProps } from '../../../types';
import { ErrorBoundary } from '../../error-boundary/error-boundary';
import { I18nProvider } from '../../translation/i18n-provider';
import { ThemeProvider } from '../theme-provider';
import type { SisenseContextPayload } from './sisense-context';
import { SisenseContext } from './sisense-context';
import { SisenseQueryClientProvider } from './sisense-query-client-provider';

/** @internal */
export type CustomSisenseContext = SisenseContextPayload;

/** @internal */
export type CustomSisenseContextProviderProps = CustomContextProviderProps<CustomSisenseContext>;

/**
 * Custom Sisense Context Provider component that allows passing external context.
 *
 * Note: it specifically designed to serve as a bridge for passing context between an external wrapper and child React components.
 *
 * @param props - The external Sisense context, an optional error to show, and children.
 * @returns The children, wrapped in the Sisense context and the providers it needs.
 * @internal
 */
export const CustomSisenseContextProvider: FunctionComponent<
  PropsWithChildren<CustomSisenseContextProviderProps>
> = (props) => {
  const { context, error, children } = props;
  if (!context)
    return (
      <EmotionCacheProvider>
        <I18nProvider>
          <ErrorBoundary showErrorBox={true} error={error}>
            <ThemeProvider>{children}</ThemeProvider>
          </ErrorBoundary>
        </I18nProvider>
      </EmotionCacheProvider>
    );

  const userLanguage = context?.app?.settings.translationConfig.language;
  const customTranslations = context.app?.settings.translationConfig.customTranslations;

  return (
    <EmotionCacheProvider>
      <I18nProvider userLanguage={userLanguage} customTranslations={customTranslations}>
        <ErrorBoundary showErrorBox={context?.errorBoundary.showErrorBox} error={error}>
          {context && (
            <SisenseContext.Provider value={context}>
              <ThemeProvider skipTracking theme={context.app?.settings.serverThemeSettings}>
                <SisenseQueryClientProvider>
                  <ModuleProvider modules={[DashboardModule]}>
                    <MenuProvider>
                      <ModalProvider>{children}</ModalProvider>
                    </MenuProvider>
                  </ModuleProvider>
                </SisenseQueryClientProvider>
              </ThemeProvider>
            </SisenseContext.Provider>
          )}
        </ErrorBoundary>
      </I18nProvider>
    </EmotionCacheProvider>
  );
};
