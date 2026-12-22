import { createHttpPivotQueryTransport, PivotQueryClient } from '@sisense/sdk-pivot-query-client';
import { DimensionalQueryClient } from '@sisense/sdk-query-client';
import { getAuthenticator, HttpClient, type HttpErrorEvent } from '@sisense/sdk-rest-client';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import {
  buildServerSettings,
  loadLegacyPalette,
  loadServerSettingsSources,
  type ServerSettings,
  type ServerSettingsSources,
} from '../app/settings/settings';
import type { GlobalsObject } from '../app/settings/types';
import type { LegacyPalette } from '../themes/legacy-design-settings';
import {
  bootstrapClient,
  type ClientBootstrap,
  createClientApplicationFromBootstrap,
  withClientAppConfig,
  withGlobals,
} from './client-bootstrap';

vi.mock('@sisense/sdk-rest-client', () => ({
  HttpClient: vi.fn(),
  getAuthenticator: vi.fn(),
}));

vi.mock('@sisense/sdk-query-client', () => ({
  DimensionalQueryClient: vi.fn(),
}));

vi.mock('@sisense/sdk-pivot-query-client', () => ({
  PivotQueryClient: vi.fn(),
  createHttpPivotQueryTransport: vi.fn((getHttpClient: () => unknown) => ({
    httpTransportOf: getHttpClient(),
  })),
}));

vi.mock('../app/settings/settings', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../app/settings/settings')>()),
  loadServerSettingsSources: vi.fn(),
  buildServerSettings: vi.fn(),
  loadLegacyPalette: vi.fn(),
}));

const serverSettings = {
  serverLanguage: 'en-US',
  user: { tenant: { name: 'system' } },
} as unknown as ServerSettings;

const serverSettingsSources = {
  globals: { user: { _id: 'u1' } },
} as unknown as ServerSettingsSources;

const unauthorizedEvent = {
  kind: 'unauthorized',
  status: 401,
  url: 'http://localhost/api/v1/things',
  method: 'GET',
  authType: 'fusion',
  error: new Error('unauthorized'),
} as unknown as HttpErrorEvent;

const forbiddenEvent = { ...unauthorizedEvent, kind: 'forbidden', status: 403 } as HttpErrorEvent;

describe('bootstrapClient', () => {
  const auth = { type: 'fusion' };
  let login: Mock;
  let get: Mock;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('__PACKAGE_VERSION__', '2.0.0');
    login = vi.fn().mockResolvedValue(true);
    get = vi.fn().mockResolvedValue({ tracking: { apiTelemetry: false } });
    (HttpClient as Mock).mockImplementation(function (this: object) {
      return Object.assign(this, { login, get, url: 'http://localhost/' });
    });
    (getAuthenticator as Mock).mockReturnValue(auth);
    (loadServerSettingsSources as Mock).mockResolvedValue(serverSettingsSources);
    (buildServerSettings as Mock).mockReturnValue(serverSettings);
  });

  it('authenticates, then loads the system and server settings once', async () => {
    const onUnauthorized = vi.fn();
    const data = await bootstrapClient(
      { url: 'http://localhost', useFusionAuth: true, disableFusionPalette: true },
      { onUnauthorized },
    );

    expect(getAuthenticator).toHaveBeenCalledWith(
      expect.objectContaining({ url: 'http://localhost/', useFusionAuth: true }),
    );
    expect(login).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('api/v1/settings/system');
    expect(loadServerSettingsSources).toHaveBeenCalledWith(
      expect.anything(),
      true,
      undefined,
      expect.any(Function),
    );
    expect(buildServerSettings).toHaveBeenCalledWith(serverSettingsSources, 'http://localhost/');
    expect(PivotQueryClient).toHaveBeenCalledWith('http://localhost/', auth);
    expect(data).toMatchObject({
      url: 'http://localhost/',
      auth,
      useFusionAuth: true,
      serverSettings,
      serverSettingsSources,
      onUnauthorized,
    });
  });

  it('takes the globals the host passed instead of requesting them', async () => {
    const globals = { user: { _id: 'u1' } } as unknown as GlobalsObject;

    await bootstrapClient(
      { url: 'http://localhost', useFusionAuth: true },
      { onUnauthorized: vi.fn(), getGlobals: () => globals },
    );

    expect(loadServerSettingsSources).toHaveBeenCalledWith(
      expect.anything(),
      undefined,
      globals,
      expect.any(Function),
    );
  });

  it('loads later palettes the way it loaded the first one', async () => {
    const globals = { user: { _id: 'u1' } } as unknown as GlobalsObject;
    const data = await bootstrapClient(
      { url: 'http://localhost', useFusionAuth: true, disableFusionPalette: true },
      { onUnauthorized: vi.fn() },
    );

    await data.loadPalette(globals);

    expect(loadLegacyPalette).toHaveBeenCalledWith(
      globals,
      (HttpClient as Mock).mock.instances[0],
      true,
    );
  });

  it('sends the settings requests with the telemetry headers when telemetry is on', async () => {
    get.mockResolvedValue({ tracking: { apiTelemetry: true } });

    await bootstrapClient(
      { url: 'http://localhost', useFusionAuth: true },
      { appConfig: {}, onUnauthorized: vi.fn() },
    );

    expect(HttpClient).toHaveBeenCalledTimes(2);
    expect((HttpClient as Mock).mock.calls[1][3]).toEqual({
      'x-sisense-sdk': 'csdk-sdk-ui',
      'x-sisense-origin': 'fusion-ui',
    });
    expect(loadServerSettingsSources).toHaveBeenCalledWith(
      (HttpClient as Mock).mock.instances[1],
      undefined,
      undefined,
      expect.any(Function),
    );
  });

  it('connects the pivot client to the URL without the tenant path', async () => {
    (buildServerSettings as Mock).mockReturnValue({
      ...serverSettings,
      user: { tenant: { name: 'tenant1' } },
    });

    await bootstrapClient(
      { url: 'http://localhost/tenant1', token: 't' },
      { onUnauthorized: vi.fn() },
    );

    expect(PivotQueryClient).toHaveBeenCalledWith('http://localhost/', auth);
  });

  it('warns about an unknown pivot query transport', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await bootstrapClient(
      { url: 'http://localhost', token: 't', pivotQueryTransport: 'HTTP' as unknown as 'http' },
      { onUnauthorized: vi.fn() },
    );

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Unknown pivotQueryTransport:'));
    warn.mockRestore();
  });

  it('keeps how pivot data loads for the applications', async () => {
    const http = await bootstrapClient(
      { url: 'http://localhost', token: 't', pivotQueryTransport: 'http' },
      { onUnauthorized: vi.fn() },
    );
    const websocket = await bootstrapClient(
      { url: 'http://localhost', token: 't' },
      { onUnauthorized: vi.fn() },
    );

    expect(http.pivotQueryTransport).toBe('http');
    expect(websocket.pivotQueryTransport).toBeUndefined();
    expect(createHttpPivotQueryTransport).not.toHaveBeenCalled();
  });

  it('reports unauthorized requests to onUnauthorized, and every failed request to onRequestError', async () => {
    const onUnauthorized = vi.fn();
    const onRequestError = vi.fn();
    await bootstrapClient(
      { url: 'http://localhost', token: 't' },
      { onUnauthorized, onRequestError },
    );
    const { onError } = (HttpClient as Mock).mock.calls[0][4] as {
      onError: (event: HttpErrorEvent) => void;
    };

    onError(forbiddenEvent);
    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(onRequestError).toHaveBeenLastCalledWith(forbiddenEvent);

    onError(unauthorizedEvent);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    expect(onRequestError).toHaveBeenLastCalledWith(unauthorizedEvent);
  });

  it('fails when no authentication method is set', async () => {
    (getAuthenticator as Mock).mockReturnValue(null);

    await expect(
      bootstrapClient({ url: 'http://localhost' }, { onUnauthorized: vi.fn() }),
    ).rejects.toThrow('Authentication method is not specified');
  });

  it('never settles while an SSO redirect is in flight', async () => {
    login.mockResolvedValue(false);
    const settled = vi.fn();

    void bootstrapClient(
      { url: 'http://localhost', ssoEnabled: true },
      { onUnauthorized: vi.fn() },
    ).then(settled, settled);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(settled).not.toHaveBeenCalled();
    expect(get).not.toHaveBeenCalled();
  });

  it('sends no further request once the client no longer waits for it', async () => {
    let cancelled = false;
    get.mockImplementationOnce(() => {
      cancelled = true;
      return Promise.resolve({ tracking: { apiTelemetry: false } });
    });

    await expect(
      bootstrapClient(
        { url: 'http://localhost', useFusionAuth: true },
        { onUnauthorized: vi.fn(), isCancelled: () => cancelled },
      ),
    ).rejects.toThrow('no longer waits');

    expect(loadServerSettingsSources).not.toHaveBeenCalled();
  });

  it('passes its stop check to the server settings requests', async () => {
    let cancelled = false;
    await bootstrapClient(
      { url: 'http://localhost', useFusionAuth: true },
      { onUnauthorized: vi.fn(), isCancelled: () => cancelled },
    );
    const stopIfCancelled = (loadServerSettingsSources as Mock).mock.calls[0][3];

    expect(stopIfCancelled).not.toThrow();
    cancelled = true;
    expect(stopIfCancelled).toThrow('no longer waits');
  });

  it('does not request the system settings when the client stopped waiting while it signed in', async () => {
    await expect(
      bootstrapClient(
        { url: 'http://localhost', useFusionAuth: true },
        { onUnauthorized: vi.fn(), isCancelled: () => true },
      ),
    ).rejects.toThrow('no longer waits');

    expect(get).not.toHaveBeenCalled();
  });
});

describe('createClientApplicationFromBootstrap', () => {
  const pivotQueryClient = {} as PivotQueryClient;
  const bootstrap: ClientBootstrap = {
    url: 'http://localhost/',
    auth: { type: 'fusion' } as ClientBootstrap['auth'],
    useFusionAuth: true,
    systemSettings: { tracking: { apiTelemetry: true } },
    serverSettings,
    serverSettingsSources,
    loadPalette: vi.fn(),
    pivotQueryClient,
    pivotQueryTransport: undefined,
    onUnauthorized: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('__PACKAGE_VERSION__', '2.0.0');
    (HttpClient as Mock).mockImplementation(function (this: object) {
      return this;
    });
  });

  it('builds an application without requests, sharing the auth and the pivot client', () => {
    const app = createClientApplicationFromBootstrap(bootstrap, {
      appConfig: { apiTelemetryHeaders: { 'x-sisense-embed': 'iframe' } },
    });

    expect(HttpClient).toHaveBeenCalledWith(
      'http://localhost/',
      bootstrap.auth,
      'sdk-ui-2.0.0',
      {
        'x-sisense-sdk': 'csdk-sdk-ui',
        'x-sisense-origin': 'fusion-ui',
        'x-sisense-embed': 'iframe',
      },
      { onError: expect.any(Function) },
    );
    expect(DimensionalQueryClient).toHaveBeenCalledWith(app.httpClient, pivotQueryClient);
    expect(app.pivotQueryClient).toBe(pivotQueryClient);
    expect(app.settings.serverLanguage).toBe('en-US');
    expect(app.notifications.getSnapshot()).toEqual([]);
  });

  it('gives every application its own pivot client on its own HTTP client over HTTP', () => {
    vi.mocked(PivotQueryClient).mockImplementation(function (this: object) {
      return this;
    });
    const httpBootstrap: ClientBootstrap = { ...bootstrap, pivotQueryTransport: 'http' };

    const first = createClientApplicationFromBootstrap(httpBootstrap, {});
    const second = createClientApplicationFromBootstrap(httpBootstrap, {});

    expect(first.pivotQueryClient).not.toBe(pivotQueryClient);
    expect(first.pivotQueryClient).not.toBe(second.pivotQueryClient);
    expect(vi.mocked(createHttpPivotQueryTransport).mock.results.map((r) => r.value)).toEqual([
      { httpTransportOf: first.httpClient },
      { httpTransportOf: second.httpClient },
    ]);
    expect(DimensionalQueryClient).toHaveBeenCalledWith(first.httpClient, first.pivotQueryClient);
    expect(first.pivotQueryTransport).toBe('http');
  });

  it('takes over HTTP the pivot client its provider keeps', () => {
    const kept = {} as PivotQueryClient;
    const httpBootstrap: ClientBootstrap = { ...bootstrap, pivotQueryTransport: 'http' };

    const app = createClientApplicationFromBootstrap(httpBootstrap, { pivotQueryClient: kept });

    expect(app.pivotQueryClient).toBe(kept);
    expect(DimensionalQueryClient).toHaveBeenCalledWith(app.httpClient, kept);
    expect(createHttpPivotQueryTransport).not.toHaveBeenCalled();
  });

  it('merges the settings of the provider over the server settings', () => {
    const app = createClientApplicationFromBootstrap(bootstrap, {
      appConfig: { queryCacheConfig: { enabled: true } },
    });

    expect(app.settings.queryCacheConfig).toEqual({ enabled: true });
    expect(app.settings.translationConfig.language).toBe('en-US');
  });

  it('carries the default data source of the provider', () => {
    const app = createClientApplicationFromBootstrap(bootstrap, {
      defaultDataSource: 'Sample ECommerce',
    });

    expect(app.defaultDataSource).toBe('Sample ECommerce');
  });

  it('gives every application its own notifications and reports unauthorized requests', () => {
    const first = createClientApplicationFromBootstrap(bootstrap, {});
    const second = createClientApplicationFromBootstrap(bootstrap, {});
    const { onError } = (HttpClient as Mock).mock.calls[0][4] as {
      onError: (event: HttpErrorEvent) => void;
    };

    onError(forbiddenEvent);
    onError(unauthorizedEvent);

    expect(first.notifications.getSnapshot()).toHaveLength(2);
    expect(second.notifications.getSnapshot()).toEqual([]);
    expect(bootstrap.onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('respects the notification categories of the provider', () => {
    const app = createClientApplicationFromBootstrap(bootstrap, {
      appConfig: { notificationsConfig: { categories: { permission: false } } },
    });
    const { onError } = (HttpClient as Mock).mock.calls[0][4] as {
      onError: (event: HttpErrorEvent) => void;
    };

    onError(forbiddenEvent);

    expect(app.notifications.getSnapshot()).toEqual([]);
  });

  it('sends no telemetry headers when telemetry is off', () => {
    createClientApplicationFromBootstrap({ ...bootstrap, systemSettings: undefined }, {});

    expect((HttpClient as Mock).mock.calls[0][3]).toEqual({});
  });
});

describe('withGlobals', () => {
  const globals = {
    user: { _id: 'u1' },
    language: 'en-US',
    designSettings: { dashboards: { colorPaletteName: 'Vivid' } },
  } as unknown as GlobalsObject;
  const palette = { colors: ['red'] } as LegacyPalette;
  const loadPalette = vi.fn();
  const bootstrap = {
    url: 'http://localhost/',
    serverSettings: { serverLanguage: 'en-US', colors: ['red'] },
    serverSettingsSources: { globals, palette },
    loadPalette,
  } as unknown as ClientBootstrap;

  beforeEach(() => {
    vi.clearAllMocks();
    (buildServerSettings as Mock).mockImplementation((sources: ServerSettingsSources) => ({
      serverLanguage: sources.globals.language,
      colors: sources.palette.colors,
    }));
  });

  it('keeps the data when the settings do not change', async () => {
    await expect(withGlobals(bootstrap, { ...globals })).resolves.toBe(bootstrap);
    expect(loadPalette).not.toHaveBeenCalled();
  });

  it('rebuilds the settings with the loaded palette while the palette stays', async () => {
    const french = { ...globals, language: 'fr-FR' };

    const updated = await withGlobals(bootstrap, french);

    expect(loadPalette).not.toHaveBeenCalled();
    expect(buildServerSettings).toHaveBeenCalledWith(
      { globals: french, palette },
      'http://localhost/',
    );
    expect(updated).toMatchObject({
      serverSettings: { serverLanguage: 'fr-FR', colors: ['red'] },
      serverSettingsSources: { globals: french, palette },
    });
  });

  it('loads the palette the new globals name', async () => {
    loadPalette.mockResolvedValue({ colors: ['blue'] });
    const otherPalette = {
      ...globals,
      designSettings: { dashboards: { colorPaletteName: 'Corporate' } },
    } as unknown as GlobalsObject;

    const updated = await withGlobals(bootstrap, otherPalette);

    expect(loadPalette).toHaveBeenCalledWith(otherPalette);
    expect(updated.serverSettings).toEqual({ serverLanguage: 'en-US', colors: ['blue'] });
  });
});

describe('withClientAppConfig', () => {
  it('applies the settings of the provider over the session ones', () => {
    expect(
      withClientAppConfig(
        { translationConfig: { language: 'fr-FR' }, queryCacheConfig: { enabled: false } },
        { queryCacheConfig: { enabled: true } },
      ),
    ).toEqual({ translationConfig: { language: 'fr-FR' }, queryCacheConfig: { enabled: true } });
  });

  it('replaces arrays instead of concatenating them', () => {
    const sessionTranslations = [{ language: 'fr-FR', resources: { a: 'a' } }];
    const providerTranslations = [{ language: 'fr-FR', resources: { b: 'b' } }];

    expect(
      withClientAppConfig(
        { translationConfig: { customTranslations: sessionTranslations } },
        { translationConfig: { customTranslations: providerTranslations } },
      )?.translationConfig?.customTranslations,
    ).toEqual(providerTranslations);
  });

  it('returns either side when the other is missing', () => {
    const appConfig = { queryLimit: 10 };

    expect(withClientAppConfig(undefined, appConfig)).toBe(appConfig);
    expect(withClientAppConfig(appConfig, undefined)).toBe(appConfig);
  });
});
