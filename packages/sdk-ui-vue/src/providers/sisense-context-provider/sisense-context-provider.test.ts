/** @vitest-environment jsdom */
import { createClientApplication, executeQuery } from '@sisense/sdk-ui-preact/internal';
import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';

import { useExecuteQuery } from '../../composables/use-execute-query';
import { getSisenseContext } from './sisense-context';
import { SisenseContextProvider } from './sisense-context-provider';

vi.mock('@sisense/sdk-ui-preact/internal', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@sisense/sdk-ui-preact/internal')>()),
  createClientApplication: vi.fn(),
  executeQuery: vi.fn(),
}));

vi.mock('../../composables/use-tracking', () => ({
  useTracking: vi.fn(() => ({ hasTrackedRef: ref(false) })),
}));

type App = Awaited<ReturnType<typeof createClientApplication>>;

/** Makes each `createClientApplication` call return a promise the test settles by hand. */
const deferAppCreation = () => {
  const calls: { resolve: (app: App) => void; reject: (error: Error) => void }[] = [];
  vi.mocked(createClientApplication).mockImplementation(
    () => new Promise<App>((resolve, reject) => calls.push({ resolve, reject })),
  );
  return calls;
};

const fakeApp = (name: string) => ({ name, settings: {} } as unknown as App);

const mountProvider = (props: Record<string, unknown>) => {
  let context: ReturnType<typeof getSisenseContext> | undefined;
  const Child = defineComponent({
    setup() {
      context = getSisenseContext();
      useExecuteQuery({ dataSource: 'Sample ECommerce', dimensions: [], measures: [] });
      return () => null;
    },
  });
  const wrapper = mount(SisenseContextProvider, {
    props: { url: 'http://test.com', ...props },
    slots: { default: () => h(Child) },
  });
  return { wrapper, context: () => context!.value };
};

describe('SisenseContextProvider', () => {
  beforeEach(() => {
    vi.mocked(createClientApplication).mockReset();
    vi.mocked(executeQuery)
      .mockReset()
      .mockResolvedValue({ columns: [], rows: [] } as never);
  });

  it('provides the loading indicator settings of appConfig before the app exists', () => {
    deferAppCreation();
    const loadingIndicatorConfig = { initial: { delay: 1000 } };

    const { context } = mountProvider({ appConfig: { loadingIndicatorConfig } });

    expect(context().app).toBeUndefined();
    expect(context().loadingIndicatorConfig).toEqual(loadingIndicatorConfig);
  });

  it('recreates the app when the token changes, keeping the old app until the new one is ready', async () => {
    const calls = deferAppCreation();
    const { wrapper, context } = mountProvider({ token: 'first' });
    calls[0].resolve(fakeApp('first'));
    await flushPromises();
    expect(context().app).toEqual(fakeApp('first'));

    await wrapper.setProps({ token: 'second' });

    expect(createClientApplication).toHaveBeenLastCalledWith(
      expect.objectContaining({ token: 'second' }),
    );
    expect(context().app).toEqual(fakeApp('first'));
    calls[1].resolve(fakeApp('second'));
    await flushPromises();
    expect(context().app).toEqual(fakeApp('second'));
  });

  it('recreates the app when the url changes', async () => {
    deferAppCreation();
    const { wrapper } = mountProvider({});

    await wrapper.setProps({ url: 'http://other.com' });

    expect(createClientApplication).toHaveBeenCalledTimes(2);
    expect(createClientApplication).toHaveBeenLastCalledWith(
      expect.objectContaining({ url: 'http://other.com' }),
    );
  });

  it('passes how pivot data loads and recreates the app when it changes', async () => {
    deferAppCreation();
    const { wrapper } = mountProvider({ pivotQueryTransport: 'http' });
    expect(createClientApplication).toHaveBeenLastCalledWith(
      expect.objectContaining({ pivotQueryTransport: 'http' }),
    );

    await wrapper.setProps({ pivotQueryTransport: 'websocket' });

    expect(createClientApplication).toHaveBeenCalledTimes(2);
    expect(createClientApplication).toHaveBeenLastCalledWith(
      expect.objectContaining({ pivotQueryTransport: 'websocket' }),
    );
  });

  it('ignores an app that resolves after a newer one was requested', async () => {
    const calls = deferAppCreation();
    const { wrapper, context } = mountProvider({ token: 'first' });
    await wrapper.setProps({ token: 'second' });

    calls[1].resolve(fakeApp('second'));
    calls[0].resolve(fakeApp('first'));
    await flushPromises();

    expect(context().app).toEqual(fakeApp('second'));
  });

  it('waits for a pending token before creating the app', async () => {
    deferAppCreation();
    const { wrapper } = mountProvider({ token: null });
    expect(createClientApplication).not.toHaveBeenCalled();

    await wrapper.setProps({ token: 'ready' });

    expect(createClientApplication).toHaveBeenCalledWith(
      expect.objectContaining({ token: 'ready' }),
    );
  });

  it('recreates the app and updates the context when appConfig changes', async () => {
    deferAppCreation();
    const { wrapper, context } = mountProvider({
      appConfig: { loadingIndicatorConfig: { initial: { delay: 1000 } } },
    });

    await wrapper.setProps({
      appConfig: {
        loadingIndicatorConfig: { initial: { delay: 0 } },
        trackingConfig: { enabled: false },
      },
    });

    expect(createClientApplication).toHaveBeenCalledTimes(2);
    expect(context().loadingIndicatorConfig).toEqual({ initial: { delay: 0 } });
    expect(context().tracking.enabled).toBe(false);
  });

  it('updates the error box setting when showRuntimeErrors changes, without recreating the app', async () => {
    deferAppCreation();
    const { wrapper, context } = mountProvider({ showRuntimeErrors: true });

    await wrapper.setProps({ showRuntimeErrors: false });

    expect(context().errorBoundary.showErrorBox).toBe(false);
    expect(createClientApplication).toHaveBeenCalledTimes(1);
  });

  it('logs a failed app creation instead of leaving the rejection unhandled', async () => {
    const calls = deferAppCreation();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new Error('Unauthorized');
    const { context } = mountProvider({ token: 'bad' });

    calls[0].reject(error);
    await flushPromises();

    expect(consoleError).toHaveBeenCalledWith('Failed to create the Sisense app', error);
    expect(context().app).toBeUndefined();
    consoleError.mockRestore();
  });

  it('does not re-run queries when only showRuntimeErrors changes', async () => {
    const calls = deferAppCreation();
    const { wrapper } = mountProvider({ showRuntimeErrors: true });
    calls[0].resolve(fakeApp('first'));
    await flushPromises();
    expect(executeQuery).toHaveBeenCalledTimes(1);

    await wrapper.setProps({ showRuntimeErrors: false });
    await flushPromises();

    expect(executeQuery).toHaveBeenCalledTimes(1);
  });

  it('re-runs queries once, with the new app, when appConfig changes', async () => {
    const calls = deferAppCreation();
    const { wrapper } = mountProvider({ appConfig: { loadingIndicatorConfig: {} } });
    calls[0].resolve(fakeApp('first'));
    await flushPromises();

    await wrapper.setProps({ appConfig: { loadingIndicatorConfig: { initial: { delay: 0 } } } });
    await flushPromises();
    expect(executeQuery).toHaveBeenCalledTimes(1);

    calls[1].resolve(fakeApp('second'));
    await flushPromises();

    expect(executeQuery).toHaveBeenCalledTimes(2);
    expect(executeQuery).toHaveBeenLastCalledWith(
      expect.anything(),
      fakeApp('second'),
      expect.anything(),
    );
  });

  it('logs at debug level a failure of a superseded app creation', async () => {
    const calls = deferAppCreation();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const consoleDebug = vi.spyOn(console, 'debug').mockImplementation(() => {});
    const error = new Error('Unauthorized');
    const { wrapper } = mountProvider({ token: 'first' });
    await wrapper.setProps({ token: 'second' });

    calls[0].reject(error);
    await flushPromises();

    expect(consoleError).not.toHaveBeenCalled();
    expect(consoleDebug).toHaveBeenCalledWith(
      'Ignoring a failed Sisense app creation that was superseded',
      error,
    );
    consoleError.mockRestore();
    consoleDebug.mockRestore();
  });

  it('ignores an app that resolves after the provider unmounts', async () => {
    const calls = deferAppCreation();
    const { wrapper, context } = mountProvider({});

    wrapper.unmount();
    calls[0].resolve(fakeApp('late'));
    await flushPromises();

    expect(context().app).toBeUndefined();
  });
});
