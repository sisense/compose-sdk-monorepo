import { type FunctionComponent, type PropsWithChildren, useMemo } from 'react';

import { DashboardModule } from '@/domains/dashboarding/dashboard-module/dashboard-module.js';
import { QueryModule } from '@/domains/query-execution/query-module/query-module.js';
import { EmotionCacheProvider } from '@/infra/contexts/emotion-cache-provider/emotion-cache-provider';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider';
import { ModalProvider } from '@/infra/contexts/modal-provider/modal-provider';

import type { SisenseContextProviderProps } from '../../../props';
import type { LoadingIndicatorConfig } from '../../../types';
import type { ClientApplication } from '../../app/types';
import { ErrorBoundary } from '../../error-boundary/error-boundary';
import { ModuleProvider } from '../../modules/module-provider';
import { PluginRegistryMount } from '../../plugins/plugin-registry-mount';
import { EMPTY_PLUGINS } from '../../plugins/use-validated-plugins';
import { I18nProvider } from '../../translation/i18n-provider';
import { ThemeProvider } from '../theme-provider/theme-provider';
import { SisenseContext, type SisenseContextPayload } from './sisense-context';
import { SisenseQueryClientProvider } from './sisense-query-client-provider';

type SisenseContextTreeProps = Pick<
  SisenseContextProviderProps,
  'onError' | 'modules' | 'plugins'
> &
  Required<Pick<SisenseContextProviderProps, 'showRuntimeErrors'>> & {
    /** The application, once it is ready. */
    app: ClientApplication | undefined;
    /** An error that prevents the application from being created. */
    error: Error | undefined;
    /** From `appConfig`, so loaders follow it while `app` is still being created. */
    loadingIndicatorConfig: LoadingIndicatorConfig | undefined;
    tracking: SisenseContextPayload['tracking'];
  };

/**
 * The providers every Sisense context provider renders around its children.
 *
 * @param props - The application or its error, and the provider props the tree uses.
 * @returns The providers around the children.
 */
export const SisenseContextTree: FunctionComponent<PropsWithChildren<SisenseContextTreeProps>> = (
  props,
) => {
  const {
    app,
    error,
    loadingIndicatorConfig,
    tracking,
    showRuntimeErrors,
    onError,
    plugins,
    modules,
    children,
  } = props;
  const userLanguage = app?.settings.translationConfig.language;
  const customTranslations = app?.settings.translationConfig.customTranslations;

  // Built-in modules. `CoreModule` is added by the module registry itself;
  const modulesWithDefaults = useMemo(
    () => [DashboardModule, QueryModule, ...(modules ?? [])],
    [modules],
  );

  return (
    <EmotionCacheProvider>
      <I18nProvider userLanguage={userLanguage} customTranslations={customTranslations}>
        <ErrorBoundary
          showErrorBox={showRuntimeErrors}
          error={error}
          onError={onError}
          isContainerComponent
          shouldRenderChildrenWithProvidedError={!!(error && !showRuntimeErrors)}
        >
          <SisenseContext.Provider
            value={{
              isInitialized: true,
              app,
              loadingIndicatorConfig,
              tracking,
              errorBoundary: { showErrorBox: showRuntimeErrors, onError },
            }}
          >
            <ThemeProvider skipTracking theme={app?.settings.serverThemeSettings}>
              <SisenseQueryClientProvider>
                <ModuleProvider modules={modulesWithDefaults}>
                  <PluginRegistryMount plugins={plugins ?? EMPTY_PLUGINS}>
                    <MenuProvider>
                      <ModalProvider>{children}</ModalProvider>
                    </MenuProvider>
                  </PluginRegistryMount>
                </ModuleProvider>
              </SisenseQueryClientProvider>
            </ThemeProvider>
          </SisenseContext.Provider>
        </ErrorBoundary>
      </I18nProvider>
    </EmotionCacheProvider>
  );
};
