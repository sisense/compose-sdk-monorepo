import { createNotificationsCenter, normalizeUrl } from '@sisense/sdk-common';
import { DimensionalQueryClient } from '@sisense/sdk-query-client';
import {
  type Authenticator,
  getAuthenticator,
  HttpClient,
  type HttpClientOptions,
  type HttpErrorEvent,
} from '@sisense/sdk-rest-client';

import { clearExecuteQueryCache } from '@/domains/query-execution/core/execute-query';
import { asNotificationInput } from '@/infra/notifications/as-notification-input';
import type { SisenseContextProviderProps } from '@/props';
import { SYSTEM_TENANT_NAME } from '@/shared/const';

import { TranslatableError } from '../translation/translatable-error';
import {
  isApiTelemetryEnabled,
  normalizeSystemSettings,
  prepareApiTelemetryHeaders,
  type SystemSettingsWire,
} from './helpers';
import { createPivotQueryClient } from './pivot-query-client';
import { getAppSettings } from './settings/settings';
import { type ClientApplication } from './types';

/**
 * The props of a Sisense context provider that select the instance and how to authenticate to it.
 */
export type ConnectionParams = Pick<
  SisenseContextProviderProps,
  | 'url'
  | 'token'
  | 'wat'
  | 'ssoEnabled'
  | 'enableSilentPreAuth'
  | 'useFusionAuth'
  | 'alternativeSsoHost'
  | 'ssoMaxAuthRedirectAttempts'
  | 'ssoRedirectAttemptsTtlMs'
>;

type ClientApplicationParams = ConnectionParams &
  Pick<
    SisenseContextProviderProps,
    'appConfig' | 'defaultDataSource' | 'disableFusionPalette' | 'pivotQueryTransport'
  > & {
    /**
     * Name of the package making the requests.
     */
    packageName?: string;
  };

/**
 * Returns the URL the pivot client connects to: the instance URL without the tenant path.
 *
 * @param url - Normalized instance URL.
 * @param tenantName - Tenant of the current user.
 * @returns The URL without the tenant sub path.
 */
export function getBaseUrl(url: string, tenantName: string) {
  return tenantName === SYSTEM_TENANT_NAME ? url : url.replace(`/${tenantName}`, '');
}

/**
 * Returns the value of the `trc` query param that tags every request with the package and version.
 *
 * @param packageName - Name of the package making the requests.
 * @returns The tracking value.
 */
export function getPackageEnv(packageName: string) {
  return packageName + (__PACKAGE_VERSION__ ? `-${__PACKAGE_VERSION__}` : '');
}

let isErrorNormalizationInstalled = false;

function normalizeErrors() {
  // One listener per page: every application created afterwards would only log each rejection again
  if (isErrorNormalizationInstalled) {
    return;
  }
  isErrorNormalizationInstalled = true;
  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    // TODO: replace this with custom logger
    if (event.reason instanceof Error) {
      console.error(event.reason.message);
    } else {
      console.error(event.reason);
    }
  });
}

/**
 * Creates the authenticator for a connection.
 *
 * @param connection - The instance URL and the authentication props.
 * @returns The normalized instance URL and the authenticator.
 * @throws {@link TranslatableError} When the URL is missing or no authentication method is set.
 */
export function createConnectionAuthenticator(connection: ConnectionParams): {
  url: string;
  auth: Authenticator;
} {
  const {
    url: rawUrl,
    token,
    wat,
    ssoEnabled,
    enableSilentPreAuth,
    useFusionAuth,
    alternativeSsoHost,
    ssoMaxAuthRedirectAttempts,
    ssoRedirectAttemptsTtlMs,
  } = connection;
  if (rawUrl === undefined) {
    throw new TranslatableError('errors.sisenseContextNoAuthentication');
  }

  const auth = getAuthenticator({
    url: normalizeUrl(rawUrl, true),
    token,
    wat,
    ssoEnabled,
    enableSilentPreAuth,
    useFusionAuth,
    alternativeSsoHost,
    ssoMaxAuthRedirectAttempts,
    ssoRedirectAttemptsTtlMs,
  });

  if (!auth) {
    throw new TranslatableError('errors.sisenseContextNoAuthentication');
  }

  normalizeErrors();

  return { url: normalizeUrl(rawUrl), auth };
}

/**
 * Authenticates against the Sisense instance and creates the client application: HTTP, query and
 * pivot query clients, app settings and the notifications center.
 *
 * @param params - Connection and authentication props of the Sisense context, plus the name of the
 *   SDK package reported in the request headers (`sdk-ui` by default).
 * @returns Promise that resolves with the client application; it never resolves while an SSO
 *   redirect is in flight.
 * @internal
 */
export const createClientApplication = async (
  params: ClientApplicationParams,
): Promise<ClientApplication> => {
  const {
    defaultDataSource,
    appConfig,
    useFusionAuth,
    disableFusionPalette,
    pivotQueryTransport,
    packageName = 'sdk-ui',
    ...connection
  } = params;
  const { url, auth } = createConnectionAuthenticator({ ...connection, useFusionAuth });

  const env = getPackageEnv(packageName);

  const notifications = createNotificationsCenter();
  const httpClientOptions: HttpClientOptions = {
    onError: (event: HttpErrorEvent) => {
      const input = asNotificationInput(event, appConfig?.notificationsConfig);
      if (input) {
        notifications.notify(input);
      }
    },
  };

  let httpClient: HttpClient = new HttpClient(url, auth, env, {}, httpClientOptions);
  const loginSuccess = await httpClient.login();

  // SSO redirect is in flight — the browser is navigating away. Return a never-resolving
  // promise to stop here: any further API calls would 401 and re-trigger authenticate(),
  // burning through the redirect attempt counter before the page even navigates.
  if (!loginSuccess) {
    return new Promise<ClientApplication>(() => {});
  }

  const systemSettingsWire = await httpClient.get<SystemSettingsWire>('api/v1/settings/system');
  const systemSettings = normalizeSystemSettings(systemSettingsWire);
  const apiTelemetryEnabled = isApiTelemetryEnabled(systemSettings);
  if (apiTelemetryEnabled) {
    httpClient = new HttpClient(
      url,
      auth,
      env,
      prepareApiTelemetryHeaders(packageName, appConfig, useFusionAuth),
      httpClientOptions,
    );
  }

  const settings = await getAppSettings(
    appConfig || {},
    httpClient,
    disableFusionPalette,
    systemSettings,
  );

  const pivotQueryClient = createPivotQueryClient({
    transport: pivotQueryTransport,
    httpClient,
    auth,
    webSocketUrl: getBaseUrl(url, settings.user.tenant.name),
  });
  const queryClient = new DimensionalQueryClient(httpClient, pivotQueryClient);

  const queryCache = {
    clear: clearExecuteQueryCache,
  };

  return {
    httpClient,
    pivotQueryClient,
    pivotQueryTransport,
    queryClient,
    settings,
    // todo: make it optional (incorrect previous implementation)
    defaultDataSource: defaultDataSource,
    queryCache,
    notifications,
    apiTelemetryEnabled,
  };
};
