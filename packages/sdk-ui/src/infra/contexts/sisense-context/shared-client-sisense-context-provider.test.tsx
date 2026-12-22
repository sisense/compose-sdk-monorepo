import type { PivotQueryClient } from '@sisense/sdk-pivot-query-client';
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { defined } from '@/__test-helpers__/defined';

import type { ClientApplication } from '../../app/types';
import {
  bootstrapClient,
  type ClientBootstrap,
  createClientApplicationFromBootstrap,
} from '../../client/client-bootstrap';
import { clearClientCaches } from '../../client/client-caches';
import { createSisenseClient } from '../../client/create-sisense-client';
import type { SisenseClient } from '../../client/types';
import { useSisenseContext } from './sisense-context';
import { SisenseContextProvider } from './sisense-context-provider';

vi.mock('../../client/client-bootstrap', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../client/client-bootstrap')>()),
  bootstrapClient: vi.fn(),
  createClientApplicationFromBootstrap: vi.fn(),
}));

vi.mock('../../client/client-caches', () => ({
  clearClientCaches: vi.fn(),
}));

const bootstrapData = {
  url: 'http://localhost/',
  serverSettingsSources: { globals: {} },
} as unknown as ClientBootstrap;

const createApp = (name: string) =>
  ({
    name,
    settings: {
      translationConfig: { language: 'en-US', customTranslations: [] },
      serverThemeSettings: undefined,
    },
  } as unknown as ClientApplication);

const Probe = ({ id }: { id: string }) => {
  const { app } = useSisenseContext();
  return <div data-testid={id}>{app ? (app as unknown as { name: string }).name : 'waiting'}</div>;
};

const renderProvider = (client: SisenseClient, id = 'probe', onError = vi.fn()) =>
  render(
    <SisenseContextProvider client={client} url={client.url} onError={onError}>
      <Probe id={id} />
    </SisenseContextProvider>,
  );

describe('SisenseContextProvider with a client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('__PACKAGE_VERSION__', '2.0.0');
    (bootstrapClient as Mock).mockResolvedValue(bootstrapData);
    (createClientApplicationFromBootstrap as Mock).mockImplementation(() => createApp('app'));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('connects once and gives every provider its own application', async () => {
    let count = 0;
    (createClientApplicationFromBootstrap as Mock).mockImplementation(() =>
      createApp(`app-${++count}`),
    );
    const client = createSisenseClient({ url: 'http://localhost', useFusionAuth: true });

    render(
      <>
        <SisenseContextProvider client={client} url={client.url}>
          <Probe id="first" />
        </SisenseContextProvider>
        <SisenseContextProvider client={client} url={client.url}>
          <Probe id="second" />
        </SisenseContextProvider>
      </>,
    );

    await waitFor(() => expect(screen.getByTestId('first').textContent).toMatch(/^app-/));
    expect(screen.getByTestId('second').textContent).toMatch(/^app-/);
    expect(screen.getByTestId('first').textContent).not.toBe(
      screen.getByTestId('second').textContent,
    );
    expect(bootstrapClient).toHaveBeenCalledTimes(1);
  });

  it('applies the settings of the provider over the client ones', async () => {
    const client = createSisenseClient({
      url: 'http://localhost',
      appConfig: { translationConfig: { language: 'fr-FR' } },
    });

    render(
      <SisenseContextProvider
        client={client}
        url={client.url}
        appConfig={{ queryCacheConfig: { enabled: true } }}
      >
        <Probe id="probe" />
      </SisenseContextProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('probe').textContent).toBe('app'));
    expect(createClientApplicationFromBootstrap).toHaveBeenCalledWith(
      bootstrapData,
      expect.objectContaining({
        appConfig: {
          translationConfig: { language: 'fr-FR' },
          queryCacheConfig: { enabled: true },
        },
      }),
    );
  });

  describe('over HTTP', () => {
    type FakeHttpClient = { url: string; auth: object; postStream: Mock; post: Mock };
    const fakeHttpClient = (url: string, auth: object): FakeHttpClient => ({
      url,
      auth,
      postStream: vi.fn(() => Promise.reject(new Error('not under test'))),
      post: vi.fn(() => Promise.resolve()),
    });
    const httpBootstrap = (auth: object) =>
      ({ ...bootstrapData, auth, pivotQueryTransport: 'http' } as unknown as ClientBootstrap);
    const createdApps: Array<ClientApplication & { httpClient: FakeHttpClient }> = [];

    beforeEach(() => {
      createdApps.length = 0;
      // As the real one: the application takes the pivot client its provider keeps
      (createClientApplicationFromBootstrap as Mock).mockImplementation(
        (bootstrap: ClientBootstrap, params: { pivotQueryClient?: unknown }) => {
          const app = {
            ...createApp(`app-${createdApps.length + 1}`),
            httpClient: fakeHttpClient(bootstrap.url, bootstrap.auth),
            pivotQueryClient: params.pivotQueryClient,
          } as unknown as ClientApplication & { httpClient: FakeHttpClient };
          createdApps.push(app);
          return app;
        },
      );
    });

    const pivotClientOf = (call: number) =>
      (createClientApplicationFromBootstrap as Mock).mock.calls[call][1].pivotQueryClient as
        | PivotQueryClient
        | undefined;

    const sendPivotQuery = (pivotQueryClient: PivotQueryClient | undefined) =>
      defined(pivotQueryClient, 'pivot client').socketBuilder.socket.send('pivot', {
        queryGuid: 'q1',
        metadata: [],
      });

    it('keeps one pivot client across the applications it builds, sending through the last one', async () => {
      const auth = {};
      (bootstrapClient as Mock).mockResolvedValue(httpBootstrap(auth));
      const client = createSisenseClient({ url: 'http://localhost', token: 't' });
      const tree = (appConfig: object) => (
        <SisenseContextProvider client={client} url={client.url} appConfig={appConfig}>
          <Probe id="probe" />
        </SisenseContextProvider>
      );
      const { rerender } = render(tree({ queryCacheConfig: { enabled: true } }));
      await waitFor(() => expect(screen.getByTestId('probe').textContent).toBe('app-1'));

      // a new appConfig object builds a new application, as an inline object does on every render
      rerender(tree({ queryCacheConfig: { enabled: true } }));
      await waitFor(() => expect(screen.getByTestId('probe').textContent).toBe('app-2'));

      expect(pivotClientOf(0)).toBeDefined();
      expect(pivotClientOf(1)).toBe(pivotClientOf(0));
      sendPivotQuery(pivotClientOf(1));
      await waitFor(() => expect(createdApps[1].httpClient.postStream).toHaveBeenCalledTimes(1));
      expect(createdApps[0].httpClient.postStream).not.toHaveBeenCalled();
    });

    it('keeps no pivot client of its own over a WebSocket', async () => {
      const client = createSisenseClient({ url: 'http://localhost', token: 't' });
      renderProvider(client);
      await waitFor(() => expect(screen.getByTestId('probe').textContent).toBe('app-1'));

      expect(pivotClientOf(0)).toBeUndefined();
    });
  });

  it('builds the application with the default data source of the provider', async () => {
    const client = createSisenseClient({ url: 'http://localhost' });

    render(
      <SisenseContextProvider client={client} url={client.url} defaultDataSource="Sample ECommerce">
        <Probe id="probe" />
      </SisenseContextProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('probe').textContent).toBe('app'));
    expect(createClientApplicationFromBootstrap).toHaveBeenCalledWith(
      bootstrapData,
      expect.objectContaining({ defaultDataSource: 'Sample ECommerce' }),
    );
  });

  it('follows the tracking and loading indicator settings of the client', async () => {
    const SettingsProbe = () => {
      const { app, tracking, loadingIndicatorConfig } = useSisenseContext();
      return (
        <div data-testid="settings">
          {app
            ? `tracking: ${tracking.enabled}, loading indicator: ${loadingIndicatorConfig?.enabled}`
            : 'waiting'}
        </div>
      );
    };
    const client = createSisenseClient({
      url: 'http://localhost',
      appConfig: { trackingConfig: { enabled: false }, loadingIndicatorConfig: { enabled: false } },
    });

    render(
      <SisenseContextProvider client={client} url={client.url}>
        <SettingsProbe />
      </SisenseContextProvider>,
    );

    await waitFor(() =>
      expect(screen.getByTestId('settings').textContent).toBe(
        'tracking: false, loading indicator: false',
      ),
    );
  });

  it('waits while the client is suspended and connects once it resumes', async () => {
    const client = createSisenseClient({ url: 'http://localhost', active: false });

    renderProvider(client);
    await waitFor(() => expect(screen.getByTestId('probe').textContent).toBe('waiting'));
    expect(bootstrapClient).not.toHaveBeenCalled();

    act(() => client.resume());

    await waitFor(() => expect(screen.getByTestId('probe').textContent).toBe('app'));
    expect(bootstrapClient).toHaveBeenCalledTimes(1);
  });

  it('has the client clear the caches of its copy of the package when the user may change', async () => {
    const client = createSisenseClient({ url: 'http://localhost' });
    renderProvider(client);
    await waitFor(() => expect(screen.getByTestId('probe').textContent).toBe('app'));
    expect(clearClientCaches).not.toHaveBeenCalled();

    act(() => client.suspend());

    expect(clearClientCaches).toHaveBeenCalledTimes(1);
  });

  it('renders through a client from another copy of the same version', async () => {
    const client = createSisenseClient({ url: 'http://localhost' });
    const copy = { ...client };

    renderProvider(copy);

    await waitFor(() => expect(screen.getByTestId('probe').textContent).toBe('app'));
  });

  it('drops the application on suspend and builds a new one after a reset', async () => {
    const client = createSisenseClient({ url: 'http://localhost' });
    renderProvider(client);
    await waitFor(() => expect(screen.getByTestId('probe').textContent).toBe('app'));

    act(() => client.suspend());
    expect(screen.getByTestId('probe').textContent).toBe('waiting');

    (createClientApplicationFromBootstrap as Mock).mockImplementation(() =>
      createApp('next-user-app'),
    );
    act(() => client.reset());

    await waitFor(() => expect(screen.getByTestId('probe').textContent).toBe('next-user-app'));
    expect(bootstrapClient).toHaveBeenCalledTimes(2);
  });

  it('shows a connection failure and reports it', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new Error('globals failed');
    (bootstrapClient as Mock).mockRejectedValue(error);
    const onError = vi.fn();
    const client = createSisenseClient({ url: 'http://localhost' });

    renderProvider(client, 'probe', onError);

    await waitFor(() => expect(onError).toHaveBeenCalledWith(error));
    expect(screen.queryByTestId('probe')).toBeNull();
    consoleError.mockRestore();
  });

  it('retries a failed client when a provider mounts, without reporting the old failure', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    (bootstrapClient as Mock).mockRejectedValueOnce(new Error('globals failed'));
    const client = createSisenseClient({ url: 'http://localhost' });
    const firstOnError = vi.fn();
    renderProvider(client, 'first', firstOnError);
    await waitFor(() => expect(firstOnError).toHaveBeenCalled());

    const secondOnError = vi.fn();
    renderProvider(client, 'second', secondOnError);

    await waitFor(() => expect(screen.getByTestId('second').textContent).toBe('app'));
    expect(screen.getByTestId('first').textContent).toBe('app');
    expect(secondOnError).not.toHaveBeenCalled();
    expect(bootstrapClient).toHaveBeenCalledTimes(2);
    consoleError.mockRestore();
  });

  it('accepts a url that names the instance of the client in another form', async () => {
    const client = createSisenseClient({ url: 'http://localhost' });

    render(
      <SisenseContextProvider client={client} url="http://localhost/?trc=1">
        <Probe id="probe" />
      </SisenseContextProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('probe').textContent).toBe('app'));
  });

  it('shows an error and does not connect when the url names another instance', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onError = vi.fn();
    const client = createSisenseClient({ url: 'http://localhost' });

    render(
      <SisenseContextProvider client={client} url="http://other-host/" onError={onError}>
        <Probe id="probe" />
      </SisenseContextProvider>,
    );

    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({
          key: 'errors.sisenseClient.urlMismatch',
          message:
            'The url prop (http://other-host/) does not match the URL of the Sisense client (http://localhost/)',
        }),
      ),
    );
    expect(screen.queryByTestId('probe')).toBeNull();
    expect(bootstrapClient).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('fails for a client it cannot use', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onError = vi.fn();
    const client = createSisenseClient({ url: 'http://localhost' });
    const otherVersion = { ...client, version: '1.0.0' };

    renderProvider(otherVersion, 'foreign', onError);
    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({
          key: 'errors.sisenseClient.incompatible',
          message: 'Sisense client was created by Compose SDK 1.0.0, but the provider runs 2.0.0',
        }),
      ),
    );

    act(() => client.dispose());
    renderProvider(client, 'disposed', onError);
    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ key: 'errors.sisenseClient.disposed' }),
      ),
    );
    expect(bootstrapClient).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
