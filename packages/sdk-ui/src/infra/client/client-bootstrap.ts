import { createNotificationsCenter } from '@sisense/sdk-common';
import type { DataSource } from '@sisense/sdk-data';
import { PivotQueryClient } from '@sisense/sdk-pivot-query-client';
import { DimensionalQueryClient } from '@sisense/sdk-query-client';
import {
  type Authenticator,
  HttpClient,
  type HttpClientOptions,
  type HttpErrorEvent,
} from '@sisense/sdk-rest-client';
import isEqual from 'lodash-es/isEqual';
import { merge } from 'ts-deepmerge';

import { clearExecuteQueryCache } from '@/domains/query-execution/core/execute-query';
import { asNotificationInput } from '@/infra/notifications/as-notification-input';
import type { SisenseContextProviderProps } from '@/props';

import {
  createConnectionAuthenticator,
  getBaseUrl,
  getPackageEnv,
} from '../app/client-application';
import {
  isApiTelemetryEnabled,
  normalizeSystemSettings,
  prepareApiTelemetryHeaders,
  type SystemSettingsWire,
} from '../app/helpers';
import {
  warnOnUnknownPivotQueryTransport,
  withPivotQueryHttpClient,
} from '../app/pivot-query-client';
import {
  buildServerSettings,
  loadLegacyPalette,
  loadServerSettingsSources,
  mergeAppSettings,
  type ServerSettings,
  type ServerSettingsSources,
} from '../app/settings/settings';
import type { GlobalsObject } from '../app/settings/types';
import type { AppConfig, ClientApplication, SystemSettings } from '../app/types';
import { getPaletteName, type LegacyPalette } from '../themes/legacy-design-settings';
import type { SisenseClientConnection } from './types';

const PACKAGE_NAME = 'sdk-ui';

/**
 * What every application of one client shares: the authentication, the server data and the
 * pivot client with its socket.
 */
export type ClientBootstrap = {
  readonly url: string;
  readonly auth: Authenticator;
  /** Whether the client authenticates through Fusion. */
  readonly useFusionAuth: boolean | undefined;
  readonly systemSettings: SystemSettings | undefined;
  readonly serverSettings: ServerSettings;
  /** The responses the server settings were built from. */
  readonly serverSettingsSources: ServerSettingsSources;
  /** Loads the palette that globals name, with the same HTTP client as the first one. */
  readonly loadPalette: (globals: GlobalsObject) => Promise<LegacyPalette>;
  /** The pivot client over a WebSocket, shared by every application of the client. */
  readonly pivotQueryClient: PivotQueryClient;
  /**
   * How pivot data loads. With `'http'` an application takes the pivot client its provider keeps,
   * or else builds its own on its own HTTP client; the shared one above is never used, so it opens
   * no WebSocket.
   */
  readonly pivotQueryTransport: SisenseContextProviderProps['pivotQueryTransport'];
  /** Reports a request rejected as unauthorized, for the authentication that loaded this data. */
  readonly onUnauthorized: () => void;
};

/** Options of {@link bootstrapClient}. */
type BootstrapClientOptions = {
  /** Page-level settings of the client, used for the telemetry headers. */
  appConfig?: AppConfig;
  /** Called when a request is rejected as unauthorized. */
  onUnauthorized: () => void;
  /** Called for every request that fails, before its error reaches the caller. */
  onRequestError?: (event: HttpErrorEvent) => void;
  /** Returns the response of `api/globals` the host passed, so it is not requested again. */
  getGlobals?: () => GlobalsObject | undefined;
  /**
   * Returns true once the client no longer waits for this bootstrap (it was suspended, reset or
   * disposed), so the bootstrap sends no further requests.
   */
  isCancelled?: () => boolean;
};

/** Settings of one provider for {@link createClientApplicationFromBootstrap}. */
type ClientApplicationFromBootstrapParams = {
  /** Settings of the provider, already merged with the client ones. */
  appConfig?: AppConfig;
  /** Default data source of the provider. */
  defaultDataSource?: DataSource;
  /**
   * Over HTTP, the pivot client the provider keeps across its applications. Without it the
   * application gets a new one on its own HTTP client.
   */
  pivotQueryClient?: PivotQueryClient;
};

const reportUnauthorized =
  (onUnauthorized: () => void) =>
  (event: HttpErrorEvent): void => {
    if (event.kind === 'unauthorized') {
      onUnauthorized();
    }
  };

/**
 * Authenticates and loads the server data once for a client.
 *
 * Mirrors the bootstrap of `createClientApplication`: the same requests, sent with the same
 * telemetry headers.
 *
 * @param connection - The connection of the client.
 * @param options - The page-level settings of the client and the handler of unauthorized
 *   requests.
 * @returns The bootstrap data. Never settles while an SSO redirect is in flight, and rejects once
 *   the client no longer waits for it.
 */
export async function bootstrapClient(
  connection: SisenseClientConnection,
  options: BootstrapClientOptions,
): Promise<ClientBootstrap> {
  const { appConfig, onUnauthorized, onRequestError, getGlobals, isCancelled } = options;
  warnOnUnknownPivotQueryTransport(connection.pivotQueryTransport);
  const { url, auth } = createConnectionAuthenticator(connection);
  const env = getPackageEnv(PACKAGE_NAME);
  const httpClientOptions: HttpClientOptions = {
    onError: (event) => {
      reportUnauthorized(onUnauthorized)(event);
      onRequestError?.(event);
    },
  };
  // A suspend clears the globals, so a bootstrap that went on after it would request them
  // after a sign-out
  const stopIfCancelled = (): void => {
    if (isCancelled?.()) {
      throw new Error('The Sisense client no longer waits for this bootstrap');
    }
  };

  const httpClient = new HttpClient(url, auth, env, {}, httpClientOptions);
  const loginSuccess = await httpClient.login();

  // An SSO redirect is in flight and the browser is navigating away: stop here, as
  // `createClientApplication` does, so that no request re-triggers the authentication.
  if (!loginSuccess) {
    return new Promise<ClientBootstrap>(() => {});
  }

  stopIfCancelled();
  const systemSettings = normalizeSystemSettings(
    await httpClient.get<SystemSettingsWire>('api/v1/settings/system'),
  );
  stopIfCancelled();
  const settingsClient = isApiTelemetryEnabled(systemSettings)
    ? new HttpClient(
        url,
        auth,
        env,
        prepareApiTelemetryHeaders(PACKAGE_NAME, appConfig, connection.useFusionAuth),
        httpClientOptions,
      )
    : httpClient;
  const serverSettingsSources = await loadServerSettingsSources(
    settingsClient,
    connection.disableFusionPalette,
    getGlobals?.(),
    stopIfCancelled,
  );
  const serverSettings = buildServerSettings(serverSettingsSources, url);

  return {
    url,
    auth,
    useFusionAuth: connection.useFusionAuth,
    systemSettings,
    serverSettings,
    serverSettingsSources,
    loadPalette: (globals) =>
      loadLegacyPalette(globals, settingsClient, connection.disableFusionPalette),
    pivotQueryClient: new PivotQueryClient(getBaseUrl(url, serverSettings.user.tenant.name), auth),
    pivotQueryTransport: connection.pivotQueryTransport,
    onUnauthorized,
  };
}

/**
 * Rebuilds the server settings of a client from newer globals of the same user, such as after an
 * administrator changes the theme. Loads the palette again only when the globals name another one.
 *
 * @param bootstrap - The data of the client.
 * @param globals - The newer response of `api/globals`.
 * @returns The data with the new settings, or the same data when the settings did not change.
 */
export async function withGlobals(
  bootstrap: ClientBootstrap,
  globals: GlobalsObject,
): Promise<ClientBootstrap> {
  const sources = bootstrap.serverSettingsSources;
  const palette =
    getPaletteName(globals.designSettings) === getPaletteName(sources.globals.designSettings)
      ? sources.palette
      : await bootstrap.loadPalette(globals);
  const serverSettingsSources = { ...sources, globals, palette };
  const serverSettings = buildServerSettings(serverSettingsSources, bootstrap.url);
  return isEqual(serverSettings, bootstrap.serverSettings)
    ? bootstrap
    : { ...bootstrap, serverSettings, serverSettingsSources };
}

/**
 * Puts the page-level settings of a client under the settings of one provider.
 *
 * @param clientAppConfig - Settings of the client.
 * @param providerAppConfig - Settings of the provider, applied on top.
 * @returns The settings of the provider.
 */
export function withClientAppConfig(
  clientAppConfig: AppConfig | undefined,
  providerAppConfig: AppConfig | undefined,
): AppConfig | undefined {
  if (!clientAppConfig) return providerAppConfig;
  if (!providerAppConfig) return clientAppConfig;
  return merge.withOptions({ mergeArrays: false }, clientAppConfig, providerAppConfig);
}

/**
 * Builds the application of one provider from the data of its client, without any request.
 *
 * The application gets its own HTTP client, with its own telemetry headers and notifications, and
 * its own query client. It shares the authentication of the client and, over a WebSocket, its
 * pivot client; over HTTP it gets the pivot client its provider keeps, or else its own on its own
 * HTTP client. It reports unauthorized requests through the data.
 *
 * @param bootstrap - The data of the client.
 * @param params - The settings of the provider.
 * @returns The application.
 */
export function createClientApplicationFromBootstrap(
  bootstrap: ClientBootstrap,
  params: ClientApplicationFromBootstrapParams,
): ClientApplication {
  const { appConfig, defaultDataSource, pivotQueryClient: providerPivotQueryClient } = params;
  const notifications = createNotificationsCenter();
  const onUnauthorizedError = reportUnauthorized(bootstrap.onUnauthorized);
  const apiTelemetryEnabled = isApiTelemetryEnabled(bootstrap.systemSettings);
  const httpClient = new HttpClient(
    bootstrap.url,
    bootstrap.auth,
    getPackageEnv(PACKAGE_NAME),
    apiTelemetryEnabled
      ? prepareApiTelemetryHeaders(PACKAGE_NAME, appConfig, bootstrap.useFusionAuth)
      : {},
    {
      onError: (event: HttpErrorEvent) => {
        onUnauthorizedError(event);
        const input = asNotificationInput(event, appConfig?.notificationsConfig);
        if (input) {
          notifications.notify(input);
        }
      },
    },
  );

  const pivotQueryClient =
    bootstrap.pivotQueryTransport === 'http' && providerPivotQueryClient
      ? providerPivotQueryClient
      : withPivotQueryHttpClient(bootstrap, httpClient);

  return {
    httpClient,
    pivotQueryClient,
    pivotQueryTransport: bootstrap.pivotQueryTransport,
    queryClient: new DimensionalQueryClient(httpClient, pivotQueryClient),
    settings: mergeAppSettings(appConfig ?? {}, bootstrap.serverSettings, bootstrap.systemSettings),
    defaultDataSource,
    queryCache: { clear: clearExecuteQueryCache },
    notifications,
    apiTelemetryEnabled,
  };
}
