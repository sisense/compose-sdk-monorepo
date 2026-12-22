import { createHttpPivotQueryTransport, PivotQueryClient } from '@sisense/sdk-pivot-query-client';
import { DimensionalQueryClient } from '@sisense/sdk-query-client';
import { getAuthenticator, HttpClient } from '@sisense/sdk-rest-client';
import type { Mock } from 'vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TranslatableError } from '../translation/translatable-error';
import { createClientApplication } from './client-application';
import { getAppSettings } from './settings/settings';

vi.mock('@sisense/sdk-rest-client', () => {
  return {
    HttpClient: vi.fn(),
    getAuthenticator: vi.fn(),
    isWatAuthenticator: vi.fn(),
  };
});

vi.mock('@sisense/sdk-query-client', () => ({
  DimensionalQueryClient: vi.fn(),
}));

vi.mock('@sisense/sdk-pivot-query-client', () => ({
  PivotQueryClient: vi.fn(),
  createHttpPivotQueryTransport: vi.fn((getHttpClient: () => unknown) => ({
    httpTransportOf: getHttpClient(),
  })),
}));

vi.mock('./settings/settings', () => ({
  getAppSettings: vi.fn(),
}));

vi.mock('@/domains/query-execution/core/execute-query', () => ({
  clearExecuteQueryCache: vi.fn(),
}));

type ClientApplicationParams = Parameters<typeof createClientApplication>[0];

describe('createClientApplication', () => {
  const defaultParams: ClientApplicationParams = {
    defaultDataSource: undefined,
    url: 'http://test-url/',
    token: 'test-token',
    wat: null,
    ssoEnabled: false,
    appConfig: {},
    enableSilentPreAuth: false,
    useFusionAuth: false,
    alternativeSsoHost: '',
    ssoMaxAuthRedirectAttempts: undefined,
    ssoRedirectAttemptsTtlMs: undefined,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should throw an error if url is undefined', async () => {
    await expect(
      createClientApplication({
        ...defaultParams,
        url: undefined,
      } as unknown as ClientApplicationParams),
    ).rejects.toThrow(TranslatableError);
  });

  it('should throw an error if no authenticator is returned', async () => {
    (getAuthenticator as Mock).mockReturnValue(null);

    await expect(createClientApplication(defaultParams)).rejects.toThrow(TranslatableError);
    expect(getAuthenticator).toHaveBeenCalledWith({
      url: defaultParams.url,
      token: defaultParams.token,
      wat: defaultParams.wat,
      ssoEnabled: defaultParams.ssoEnabled,
      enableSilentPreAuth: defaultParams.enableSilentPreAuth,
      useFusionAuth: defaultParams.useFusionAuth,
      alternativeSsoHost: defaultParams.alternativeSsoHost,
      ssoMaxAuthRedirectAttempts: undefined,
      ssoRedirectAttemptsTtlMs: undefined,
    });
  });

  it('should forward ssoMaxAuthRedirectAttempts and ssoRedirectAttemptsTtlMs to getAuthenticator', async () => {
    (getAuthenticator as Mock).mockReturnValue({});
    (HttpClient as Mock).mockImplementation(function () {
      return {
        login: vi.fn().mockResolvedValue(true),
        get: vi.fn().mockResolvedValue({ tracking: { apiTelemetry: false } }),
      };
    });
    (getAppSettings as Mock).mockResolvedValue({ user: { tenant: { name: 'system' } } });

    await createClientApplication({
      ...defaultParams,
      ssoMaxAuthRedirectAttempts: 7,
      ssoRedirectAttemptsTtlMs: 999,
    });

    expect(getAuthenticator).toHaveBeenCalledWith(
      expect.objectContaining({
        ssoMaxAuthRedirectAttempts: 7,
        ssoRedirectAttemptsTtlMs: 999,
      }),
    );
  });

  it('should create HttpClient, PivotQueryClient, and QueryClient instances', async () => {
    const authMock = {};
    const getMock = vi.fn().mockResolvedValue({ tracking: { apiTelemetry: false } });
    (HttpClient as Mock).mockImplementation(function () {
      return {
        login: vi.fn().mockResolvedValue(true),
        get: getMock,
      };
    });
    (getAppSettings as Mock).mockResolvedValue({ user: { tenant: { name: 'system' } } });
    (getAuthenticator as Mock).mockReturnValue(authMock);

    const clientApp = await createClientApplication(defaultParams);

    expect(HttpClient).toHaveBeenCalledWith(
      defaultParams.url,
      authMock,
      expect.stringContaining('sdk-ui'),
      {},
      expect.objectContaining({ onError: expect.any(Function) }),
    );
    expect(getMock).toHaveBeenCalledWith('api/v1/settings/system');
    expect(getAppSettings).toHaveBeenCalledWith(
      defaultParams.appConfig,
      expect.anything(),
      undefined,
      { tracking: { apiTelemetry: false } },
    );
    expect(PivotQueryClient).toHaveBeenCalledWith(
      expect.stringContaining(defaultParams.url),
      authMock,
    );
    expect(DimensionalQueryClient).toHaveBeenCalledWith(expect.anything(), expect.anything());
    expect(clientApp).toHaveProperty('httpClient');
    expect(clientApp).toHaveProperty('pivotQueryClient');
    expect(clientApp).toHaveProperty('queryClient');
    expect(clientApp).toHaveProperty('notifications');
    expect(clientApp.notifications.getSnapshot()).toEqual([]);
    expect(clientApp.apiTelemetryEnabled).toBe(false);
  });

  it('should pass normalized displayNameConfig into getAppSettings for AppSettings merge', async () => {
    const displayNameConfig = { enabled: true, useNewSearchByDisplayNameApi: true };
    // Wire JSON still uses `displayName`; bootstrap normalizes to displayNameConfig.
    (HttpClient as Mock).mockImplementation(function () {
      return {
        login: vi.fn().mockResolvedValue(true),
        get: vi.fn().mockResolvedValue({
          tracking: { apiTelemetry: false },
          displayName: displayNameConfig,
        }),
      };
    });
    (getAppSettings as Mock).mockResolvedValue({
      user: { tenant: { name: 'system' } },
      displayNameConfig,
    });
    (getAuthenticator as Mock).mockReturnValue({});

    const clientApp = await createClientApplication(defaultParams);

    expect(getAppSettings).toHaveBeenCalledWith(
      defaultParams.appConfig,
      expect.anything(),
      undefined,
      { tracking: { apiTelemetry: false }, displayNameConfig },
    );
    expect(clientApp.settings.displayNameConfig).toEqual(displayNameConfig);
  });

  it('should create PivotClient with URL without tenant sub path', async () => {
    const tenantName = 'tenant1';
    const authMock = {};
    (HttpClient as Mock).mockImplementation(function () {
      return {
        login: vi.fn().mockResolvedValue(true),
        get: vi.fn().mockResolvedValue({ tracking: { apiTelemetry: false } }),
      };
    });
    (getAppSettings as Mock).mockResolvedValue({ user: { tenant: { name: tenantName } } });
    (getAuthenticator as Mock).mockReturnValue(authMock);

    await createClientApplication({ ...defaultParams, url: `${defaultParams.url}${tenantName}/` });

    expect(PivotQueryClient).toHaveBeenCalledWith(defaultParams.url, authMock);
  });

  it("builds the pivot client over HTTP on the final HTTP client and the tenant URL for 'http'", async () => {
    const authMock = {};
    const tenantName = 'tenant1';
    (HttpClient as Mock).mockImplementation(function (url: string) {
      return {
        url,
        login: vi.fn().mockResolvedValue(true),
        get: vi.fn().mockResolvedValue({ tracking: { apiTelemetry: true } }),
      };
    });
    (getAppSettings as Mock).mockResolvedValue({ user: { tenant: { name: tenantName } } });
    (getAuthenticator as Mock).mockReturnValue(authMock);
    const tenantUrl = `${defaultParams.url}${tenantName}/`;

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const app = await createClientApplication({
      ...defaultParams,
      url: tenantUrl,
      pivotQueryTransport: 'http',
    });
    // a known value: no warning about the transport
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('pivotQueryTransport'));
    warn.mockRestore();

    // the telemetry client replaced the login one; pivot requests keep the tenant, as JAQL does
    const finalHttpClient = (HttpClient as Mock).mock.results.at(-1)?.value;
    expect(app.httpClient).toBe(finalHttpClient);
    expect(createHttpPivotQueryTransport).toHaveBeenCalledWith(expect.any(Function));
    expect(PivotQueryClient).toHaveBeenCalledWith(tenantUrl, authMock, {
      transport: { httpTransportOf: finalHttpClient },
    });
    expect(app.pivotQueryTransport).toBe('http');
  });

  it("builds the WebSocket pivot client, without a transport, for 'websocket'", async () => {
    const authMock = {};
    (HttpClient as Mock).mockImplementation(function () {
      return {
        login: vi.fn().mockResolvedValue(true),
        get: vi.fn().mockResolvedValue({ tracking: { apiTelemetry: false } }),
      };
    });
    (getAppSettings as Mock).mockResolvedValue({ user: { tenant: { name: 'system' } } });
    (getAuthenticator as Mock).mockReturnValue(authMock);

    await createClientApplication({ ...defaultParams, pivotQueryTransport: 'websocket' });

    expect(PivotQueryClient).toHaveBeenCalledWith(defaultParams.url, authMock);
    expect(createHttpPivotQueryTransport).not.toHaveBeenCalled();
  });

  it.each([
    ['a misspelled value', 'HTTP'],
    ['an object without a prototype', Object.create(null)],
  ])(
    'warns about %s, without logging it, and builds the WebSocket pivot client',
    async (_case, value) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      (HttpClient as Mock).mockImplementation(function () {
        return {
          login: vi.fn().mockResolvedValue(true),
          get: vi.fn().mockResolvedValue({ tracking: { apiTelemetry: false } }),
        };
      });
      (getAppSettings as Mock).mockResolvedValue({ user: { tenant: { name: 'system' } } });
      (getAuthenticator as Mock).mockReturnValue({});

      await createClientApplication({
        ...defaultParams,
        pivotQueryTransport: value,
      });

      expect(warn).toHaveBeenCalledWith(expect.stringContaining('Unknown pivotQueryTransport'));
      expect(String(warn.mock.calls[0][0])).not.toContain('HTTP');
      expect(createHttpPivotQueryTransport).not.toHaveBeenCalled();
      expect(PivotQueryClient).toHaveBeenCalledWith(defaultParams.url, expect.anything());
      warn.mockRestore();
    },
  );

  describe('notifications wiring', () => {
    const forbiddenEvent = {
      kind: 'forbidden',
      status: 403,
      url: 'http://test-url/api/v1/things',
      method: 'GET',
      authType: 'bearer',
      error: new Error('forbidden'),
    } as const;

    const setupApp = async (appConfig: ClientApplicationParams['appConfig']) => {
      (HttpClient as Mock).mockImplementation(function () {
        return {
          login: vi.fn().mockResolvedValue(true),
          get: vi.fn().mockResolvedValue({ tracking: { apiTelemetry: false } }),
        };
      });
      (getAppSettings as Mock).mockResolvedValue({ user: { tenant: { name: 'system' } } });
      (getAuthenticator as Mock).mockReturnValue({});

      const clientApp = await createClientApplication({ ...defaultParams, appConfig });
      const options = (HttpClient as Mock).mock.calls[0][4] as {
        onError: (event: typeof forbiddenEvent) => void;
      };
      return { clientApp, onError: options.onError };
    };

    it('pushes a notification into app.notifications when HttpClient reports a failure', async () => {
      const { clientApp, onError } = await setupApp({});

      onError(forbiddenEvent);

      expect(clientApp.notifications.getSnapshot()).toMatchObject([
        { code: 'permission.forbidden', category: 'permission', severity: 'error' },
      ]);
    });

    it('dedupes repeated failures of the same kind', async () => {
      const { clientApp, onError } = await setupApp({});

      onError(forbiddenEvent);
      onError(forbiddenEvent);

      expect(clientApp.notifications.getSnapshot()).toHaveLength(1);
    });

    it('respects notificationsConfig.categories from appConfig', async () => {
      const { clientApp, onError } = await setupApp({
        notificationsConfig: { categories: { permission: false } },
      });

      onError(forbiddenEvent);

      expect(clientApp.notifications.getSnapshot()).toEqual([]);
    });

    it('passes the same options to the telemetry-enabled HttpClient', async () => {
      (HttpClient as Mock).mockImplementation(function () {
        return {
          login: vi.fn().mockResolvedValue(true),
          get: vi.fn().mockResolvedValue({ tracking: { apiTelemetry: true } }),
        };
      });
      (getAppSettings as Mock).mockResolvedValue({ user: { tenant: { name: 'system' } } });
      (getAuthenticator as Mock).mockReturnValue({});

      const clientApp = await createClientApplication(defaultParams);

      expect(clientApp.apiTelemetryEnabled).toBe(true);
      expect(HttpClient).toHaveBeenCalledTimes(2);
      const [firstOptions, secondOptions] = (HttpClient as Mock).mock.calls.map((call) => call[4]);
      expect(secondOptions).toBe(firstOptions);
    });
  });
});
