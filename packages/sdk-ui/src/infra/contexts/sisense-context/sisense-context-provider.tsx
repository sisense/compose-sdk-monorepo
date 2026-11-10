import {
  type FunctionComponent,
  type PropsWithChildren,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { isAuthTokenPending } from '@sisense/sdk-rest-client';

import { DashboardModule } from '@/domains/dashboarding/dashboard-module/dashboard-module.js';
import { QueryModule } from '@/domains/query-execution/query-module/query-module.js';
import { CustomWidgetsProvider } from '@/infra/contexts/custom-widgets-provider';
import { EmotionCacheProvider } from '@/infra/contexts/emotion-cache-provider';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider';
import { ModalProvider } from '@/infra/contexts/modal-provider/modal-provider';

import type { SisenseContextProviderProps } from '../../../props';
import { createClientApplication } from '../../app/client-application';
import { type ClientApplication } from '../../app/types';
import { ErrorBoundary } from '../../error-boundary/error-boundary';
import { ModuleProvider } from '../../modules';
import { PluginRegistryMount } from '../../plugins/plugin-registry-mount';
import { EMPTY_PLUGINS } from '../../plugins/use-validated-plugins';
import { I18nProvider } from '../../translation/i18n-provider';
import { ThemeProvider } from '../theme-provider';
import { SisenseContext } from './sisense-context';
import { SisenseQueryClientProvider } from './sisense-query-client-provider';

/**
 * Sisense Context Provider Component allowing you to connect to
 * a Sisense instance and provide that context
 * to all Compose SDK components in your application.
 *
 * @example
 * Add SisenseContextProvider to the main component of your app as below and then wrap
 * other SDK components inside this component.
 *
 * ```tsx
 * import { Chart, SisenseContextProvider } from '@sisense/sdk-ui';
 * import * as DM from './sample-ecommerce';
 * import { measures } from '@sisense/sdk-data';
 *
 * function App() {
 *   return (
 *     <>
 *       <SisenseContextProvider
 *         url="<instance url>" // replace with the URL of your Sisense instance
 *         token="<api token>" // replace with the API token of your user account
 *       >
 *         <OtherComponent1/>
 *         <OtherComponent2/>
 *       </SisenseContextProvider>
 *     </>
 *   );
 * }
 *
 * export default App;
 * ```
 * @param props - Sisense context provider props.
 * @returns A Sisense Context Provider Component.
 * @group Contexts
 * @public
 */
export const SisenseContextProvider: FunctionComponent<
  PropsWithChildren<SisenseContextProviderProps>
> = ({
  defaultDataSource,
  url,
  token,
  wat,
  ssoEnabled,
  children,
  appConfig,
  showRuntimeErrors = true,
  enableSilentPreAuth = false,
  useFusionAuth = false,
  onError,
  alternativeSsoHost = '',
  ssoMaxAuthRedirectAttempts,
  ssoRedirectAttemptsTtlMs,
  disableFusionPalette = false,
  plugins,
  modules,
}) => {
  const tracking = {
    // if tracking is configured in appConfig, use it
    // if none is set, default to true
    enabled: appConfig?.trackingConfig?.enabled ?? true,
    onTrackingEvent: appConfig?.trackingConfig?.onTrackingEvent,
    packageName: 'sdk-ui',
  };
  const [app, setApp] = useState<ClientApplication | undefined>();

  const [clientApplicationError, setClientApplicationError] = useState<Error>();

  useEffect(() => {
    let ignore = false;

    // if the token is pending (not ready), wait for it to be set
    // instead of trying to create the client application and throw an error
    if (isAuthTokenPending(token, wat)) {
      console.debug('Waiting for the auth token to be set');
      return;
    }

    void createClientApplication({
      defaultDataSource,
      url,
      token,
      wat,
      ssoEnabled,
      appConfig,
      enableSilentPreAuth,
      useFusionAuth,
      alternativeSsoHost,
      ssoMaxAuthRedirectAttempts,
      ssoRedirectAttemptsTtlMs,
      disableFusionPalette,
    })
      .then((newApp) => {
        if (!ignore) {
          setApp(newApp);
        }
      })
      .catch((asyncError: Error) => {
        onError?.(asyncError);
        console.error(asyncError);
        // set error state to trigger rerender and throw synchronous error
        setClientApplicationError(asyncError);
      });
    return () => {
      ignore = true;
    };
  }, [
    defaultDataSource,
    url,
    token,
    wat,
    ssoEnabled,
    appConfig,
    enableSilentPreAuth,
    useFusionAuth,
    onError,
    alternativeSsoHost,
    ssoMaxAuthRedirectAttempts,
    ssoRedirectAttemptsTtlMs,
    disableFusionPalette,
  ]);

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
          error={clientApplicationError}
          onError={onError}
          isContainerComponent
          shouldRenderChildrenWithProvidedError={!!(clientApplicationError && !showRuntimeErrors)}
        >
          <SisenseContext.Provider
            value={{
              isInitialized: true,
              app,
              loadingIndicatorConfig: appConfig?.loadingIndicatorConfig,
              tracking,
              errorBoundary: { showErrorBox: showRuntimeErrors, onError },
            }}
          >
            <ThemeProvider skipTracking theme={app?.settings.serverThemeSettings}>
              <SisenseQueryClientProvider>
                <ModuleProvider modules={modulesWithDefaults}>
                  <PluginRegistryMount plugins={plugins ?? EMPTY_PLUGINS}>
                    <CustomWidgetsProvider>
                      <MenuProvider>
                        <ModalProvider>{children}</ModalProvider>
                      </MenuProvider>
                    </CustomWidgetsProvider>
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
