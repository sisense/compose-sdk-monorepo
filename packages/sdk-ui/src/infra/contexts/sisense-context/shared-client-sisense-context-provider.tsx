import {
  type FunctionComponent,
  type PropsWithChildren,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { normalizeUrl } from '@sisense/sdk-common';
import { useSyncExternalStore } from 'use-sync-external-store/shim/index.js';

import type { SisenseContextProviderProps } from '../../../props';
import { useHttpPivotQueryClient } from '../../app/use-http-pivot-query-client';
import {
  createClientApplicationFromBootstrap,
  withClientAppConfig,
} from '../../client/client-bootstrap';
import { clearClientCaches } from '../../client/client-caches';
import {
  isCompatibleSisenseClient,
  type SisenseClientInternal,
  type SisenseClientState,
} from '../../client/create-sisense-client';
import type { SisenseClient } from '../../client/types';
import { TranslatableError } from '../../translation/translatable-error';
import { SisenseContextTree } from './sisense-context-tree';

type SharedClientSisenseContextProviderProps = PropsWithChildren<SisenseContextProviderProps> & {
  client: SisenseClient;
};

const UNUSABLE_STATE: SisenseClientState = { status: 'disposed' };
const subscribeToNothing = () => () => {};
const getUnusableState = () => UNUSABLE_STATE;

/**
 * Checks that the `url` prop names the instance the client connects to.
 *
 * @param url - The `url` prop.
 * @param client - The `client` prop.
 * @returns The error to show, or `undefined` when the URLs match.
 */
function getUrlError(url: string, client: SisenseClient): Error | undefined {
  try {
    const providerUrl = normalizeUrl(url);
    return providerUrl === client.url
      ? undefined
      : new TranslatableError('errors.sisenseClient.urlMismatch', {
          url: providerUrl,
          clientUrl: client.url,
        });
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
}

function getClientError(
  client: SisenseClient,
  usableClient: SisenseClientInternal | undefined,
  state: SisenseClientState,
): Error | undefined {
  if (!usableClient) {
    return new TranslatableError('errors.sisenseClient.incompatible', {
      clientVersion:
        'version' in client && typeof client.version === 'string' ? client.version : '?',
      version: __PACKAGE_VERSION__,
    });
  }
  if (state.status === 'disposed') {
    return new TranslatableError('errors.sisenseClient.disposed');
  }
  return state.status === 'error' ? state.error : undefined;
}

/**
 * The `SisenseContextProvider` of a provider that receives a `client`: it renders through the
 * client instead of connecting on its own.
 *
 * The provider builds its own application from the data the client loaded, without new requests,
 * so it keeps its own settings, request headers, notifications and error handling. Its children
 * wait while the client is suspended or connecting.
 *
 * @param props - Sisense context provider props with the client.
 * @returns The providers around the children.
 */
export const SharedClientSisenseContextProvider: FunctionComponent<
  SharedClientSisenseContextProviderProps
> = (props) => {
  const {
    client,
    url,
    defaultDataSource,
    appConfig,
    showRuntimeErrors = true,
    onError,
    plugins,
    modules,
    children,
  } = props;
  const urlError = useMemo(() => getUrlError(url, client), [url, client]);
  // A provider that names another instance must not render with the client's user
  const usableClient = !urlError && isCompatibleSisenseClient(client) ? client : undefined;
  // The shim keeps React 17 supported
  const state = useSyncExternalStore(
    usableClient?.subscribe ?? subscribeToNothing,
    usableClient?.getState ?? getUnusableState,
  );
  const { status } = state;

  // The caches of this copy of the package get the client's data, so the client clears them
  useEffect(() => {
    usableClient?.registerCacheClearer(clearClientCaches);
  }, [usableClient]);

  // The first provider that needs the client connects it, and a provider that mounts after a
  // failure retries
  useEffect(() => {
    usableClient?.connect();
  }, [usableClient]);

  // A client resumed while this provider is mounted waits for a provider to connect it
  useEffect(() => {
    if (status === 'idle') {
      usableClient?.connect();
    }
  }, [usableClient, status]);

  const effectiveAppConfig = useMemo(
    () => withClientAppConfig(usableClient?.appConfig, appConfig),
    [usableClient, appConfig],
  );

  const bootstrap = state.status === 'ready' ? state.bootstrap : undefined;
  // Over HTTP the pivot client outlives the applications rebuilt for a new appConfig object or
  // new globals, as the shared WebSocket one does: a pivot table does not reload for a new client
  const { pivotQueryClient: httpPivotQueryClient, setHttpClient } = useHttpPivotQueryClient({
    transport: bootstrap?.pivotQueryTransport,
    url: bootstrap?.url,
    auth: bootstrap?.auth,
  });
  const app = useMemo(
    () =>
      bootstrap
        ? createClientApplicationFromBootstrap(bootstrap, {
            appConfig: effectiveAppConfig,
            defaultDataSource,
            pivotQueryClient: httpPivotQueryClient,
          })
        : undefined,
    [bootstrap, effectiveAppConfig, defaultDataSource, httpPivotQueryClient],
  );
  useLayoutEffect(() => {
    // never cleared: an application captured earlier may still send a pivot query through it
    if (app) setHttpClient(app.httpClient);
  }, [app, setHttpClient]);

  // A provider that mounts into a failed client retries, so that failure is not its own to show
  const [mountState] = useState(state);
  const isRetriedFailure = state === mountState && state.status === 'error';
  const error = useMemo(
    () => urlError ?? (isRetriedFailure ? undefined : getClientError(client, usableClient, state)),
    [urlError, client, usableClient, state, isRetriedFailure],
  );

  const onErrorRef = useRef(onError);
  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    if (error) {
      onErrorRef.current?.(error);
      console.error(error);
    }
  }, [error]);

  const tracking = {
    // if tracking is configured in appConfig, use it
    // if none is set, default to true
    enabled: effectiveAppConfig?.trackingConfig?.enabled ?? true,
    onTrackingEvent: effectiveAppConfig?.trackingConfig?.onTrackingEvent,
    packageName: 'sdk-ui',
  };

  return (
    <SisenseContextTree
      app={app}
      error={error}
      loadingIndicatorConfig={effectiveAppConfig?.loadingIndicatorConfig}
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
