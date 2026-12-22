import { type FunctionComponent, type PropsWithChildren, useEffect, useState } from 'react';

import { isAuthTokenPending } from '@sisense/sdk-rest-client';

import type { SisenseContextProviderProps } from '../../../props';
import { createClientApplication } from '../../app/client-application';
import { type ClientApplication } from '../../app/types';
import { SharedClientSisenseContextProvider } from './shared-client-sisense-context-provider';
import { SisenseContextTree } from './sisense-context-tree';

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
> = (props) =>
  props.client ? (
    <SharedClientSisenseContextProvider {...props} client={props.client} />
  ) : (
    <StandaloneSisenseContextProvider {...props} />
  );

/**
 * The `SisenseContextProvider` of a provider without a `client`: it connects on its own.
 *
 * @param props - Sisense context provider props.
 * @returns The providers around the children.
 */
const StandaloneSisenseContextProvider: FunctionComponent<
  PropsWithChildren<SisenseContextProviderProps>
> = (props) => {
  const {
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
    pivotQueryTransport,
    plugins,
    modules,
  } = props;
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
      pivotQueryTransport,
    })
      .then((newApp) => {
        if (!ignore) {
          setApp(newApp);
        }
      })
      .catch((asyncError: Error) => {
        // a creation superseded by newer props (a new token, a new transport) reports nothing
        if (ignore) return;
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
    pivotQueryTransport,
  ]);

  return (
    <SisenseContextTree
      app={app}
      error={clientApplicationError}
      loadingIndicatorConfig={appConfig?.loadingIndicatorConfig}
      tracking={tracking}
      showRuntimeErrors={showRuntimeErrors}
      onError={onError}
      plugins={plugins}
      modules={modules}
    >
      {children}
    </SisenseContextTree>
  );
};
