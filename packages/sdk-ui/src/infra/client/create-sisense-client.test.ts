import type { HttpErrorEvent, HttpErrorKind } from '@sisense/sdk-rest-client';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import type { GlobalsObject } from '../app/settings/types';
import { bootstrapClient, type ClientBootstrap, withGlobals } from './client-bootstrap';
import { createSisenseClient, isCompatibleSisenseClient } from './create-sisense-client';

vi.mock('./client-bootstrap', () => ({
  bootstrapClient: vi.fn(),
  withGlobals: vi.fn(),
}));

const connection = { url: 'http://localhost', useFusionAuth: true };
const bootstrapData = {
  url: 'http://localhost',
  serverSettingsSources: { globals: { user: { _id: 'u1' } } },
} as unknown as ClientBootstrap;

type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
};

const createDeferred = <T>(): Deferred<T> => {
  let resolvePromise!: (value: T) => void;
  let rejectPromise!: (error: unknown) => void;
  const promise = new Promise<T>((resolve, reject) => {
    resolvePromise = resolve;
    rejectPromise = reject;
  });
  return { promise, resolve: resolvePromise, reject: rejectPromise };
};

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Creates a client as its providers see it. */
const createClient = (options: Parameters<typeof createSisenseClient>[0] = connection) => {
  const client = createSisenseClient(options);
  if (!isCompatibleSisenseClient(client)) throw new Error('Not a compatible client');
  return client;
};

/** Returns the `onUnauthorized` the client passed to its latest bootstrap. */
const lastBootstrapUnauthorizedHandler = () =>
  (bootstrapClient as Mock).mock.calls.at(-1)?.[1].onUnauthorized as () => void;

/** Makes the next bootstrap fail the way a failed request of this kind fails it. */
const failNextBootstrap = (kind: HttpErrorKind): Error => {
  const error = new Error(`${kind} failure`);
  (bootstrapClient as Mock).mockImplementationOnce(
    (_connection: unknown, { onRequestError }: Parameters<typeof bootstrapClient>[1]) => {
      onRequestError?.({ kind, error } as unknown as HttpErrorEvent);
      return Promise.reject(error);
    },
  );
  return error;
};

describe('createSisenseClient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (bootstrapClient as Mock).mockResolvedValue(bootstrapData);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts idle and does not connect until a provider asks', () => {
    const client = createClient();

    expect(client.getState().status).toBe('idle');
    expect(bootstrapClient).not.toHaveBeenCalled();
  });

  it('starts suspended when not active', () => {
    const client = createClient({ ...connection, active: false });
    client.connect();

    expect(client.getState().status).toBe('suspended');
    expect(bootstrapClient).not.toHaveBeenCalled();
  });

  it('connects once for concurrent providers', async () => {
    const client = createClient();

    client.connect();
    client.connect();
    expect(client.getState().status).toBe('loading');
    await flushPromises();

    expect(bootstrapClient).toHaveBeenCalledTimes(1);
    expect(client.getState()).toEqual({ status: 'ready', bootstrap: bootstrapData });
  });

  it('passes how pivot data loads to the bootstrap with the connection', async () => {
    const client = createClient({ ...connection, pivotQueryTransport: 'http' });

    client.connect();
    await flushPromises();

    expect(bootstrapClient).toHaveBeenCalledWith(
      expect.objectContaining({ pivotQueryTransport: 'http' }),
      expect.anything(),
    );
  });

  it('passes the connection and the client settings to the bootstrap', async () => {
    const appConfig = { translationConfig: { language: 'fr-FR' } };
    const client = createClient({ ...connection, appConfig });

    client.connect();
    await flushPromises();

    expect(bootstrapClient).toHaveBeenCalledWith(connection, {
      appConfig,
      onUnauthorized: expect.any(Function),
      onRequestError: expect.any(Function),
      getGlobals: expect.any(Function),
      isCancelled: expect.any(Function),
    });
  });

  it('tells its bootstrap to stop once it no longer waits for it', () => {
    const client = createClient();
    client.connect();
    const isCancelled = (bootstrapClient as Mock).mock.calls[0][1].isCancelled as () => boolean;

    expect(isCancelled()).toBe(false);
    client.suspend();
    expect(isCancelled()).toBe(true);
  });

  it('notifies subscribers on every status change', async () => {
    const client = createClient();
    const statuses: string[] = [];
    client.subscribe(() => statuses.push(client.getState().status));

    client.connect();
    await flushPromises();
    client.suspend();
    client.resume();

    expect(statuses).toEqual(['loading', 'ready', 'suspended', 'idle']);
  });

  it('stops notifying a listener after it unsubscribes', () => {
    const client = createClient();
    const listener = vi.fn();
    const unsubscribe = client.subscribe(listener);

    unsubscribe();
    client.suspend();

    expect(listener).not.toHaveBeenCalled();
  });

  it('fails with the bootstrap error and retries on the next connect', async () => {
    const error = new Error('globals failed');
    (bootstrapClient as Mock).mockRejectedValueOnce(error);
    const client = createClient();

    client.connect();
    await flushPromises();
    expect(client.getState()).toEqual({ status: 'error', error });

    client.connect();
    await flushPromises();
    expect(client.getState().status).toBe('ready');
    expect(bootstrapClient).toHaveBeenCalledTimes(2);
  });

  it('wraps a non-error rejection into an error', async () => {
    (bootstrapClient as Mock).mockRejectedValueOnce('boom');
    const client = createClient();

    client.connect();
    await flushPromises();

    const state = client.getState();
    expect(state.status === 'error' && state.error.message).toBe('boom');
  });

  describe('retry', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    it('retries a network or server failure after each pause, the last one repeated, while loading', async () => {
      failNextBootstrap('network');
      failNextBootstrap('server');
      failNextBootstrap('server');
      const client = createClient({ ...connection, retry: { count: 3, delay: [1000, 2000] } });
      const statuses: string[] = [];
      client.subscribe(() => statuses.push(client.getState().status));

      client.connect();
      await vi.advanceTimersByTimeAsync(999);
      expect(bootstrapClient).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(bootstrapClient).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(2000);
      expect(bootstrapClient).toHaveBeenCalledTimes(3);
      await vi.advanceTimersByTimeAsync(1999);
      expect(bootstrapClient).toHaveBeenCalledTimes(3);
      await vi.advanceTimersByTimeAsync(1);

      expect(bootstrapClient).toHaveBeenCalledTimes(4);
      expect(statuses).toEqual(['loading', 'ready']);
    });

    it('fails once no retry is left, and reports the error with the kind of the failed request', async () => {
      failNextBootstrap('server');
      const error = failNextBootstrap('server');
      const onError = vi.fn();
      const client = createClient({ ...connection, retry: { count: 1, delay: 500 }, onError });

      client.connect();
      await vi.advanceTimersByTimeAsync(500);

      expect(bootstrapClient).toHaveBeenCalledTimes(2);
      expect(client.getState()).toEqual({ status: 'error', error });
      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError).toHaveBeenCalledWith(error, 'server');
    });

    it('does not retry a failure that a retry cannot fix, nor without the option', async () => {
      const forbidden = failNextBootstrap('forbidden');
      const onError = vi.fn();
      const client = createClient({ ...connection, retry: { count: 3, delay: 0 }, onError });
      client.connect();
      await vi.advanceTimersByTimeAsync(0);

      expect(client.getState()).toEqual({ status: 'error', error: forbidden });
      expect(onError).toHaveBeenCalledWith(forbidden, 'forbidden');

      failNextBootstrap('server');
      const clientWithoutRetry = createClient();
      clientWithoutRetry.connect();
      await vi.advanceTimersByTimeAsync(0);

      expect(clientWithoutRetry.getState().status).toBe('error');
      expect(bootstrapClient).toHaveBeenCalledTimes(2);
    });

    it('stops retrying once suspended, even when it connects again', async () => {
      failNextBootstrap('network');
      const client = createClient({ ...connection, retry: { count: 3, delay: 1000 } });
      client.connect();
      await vi.advanceTimersByTimeAsync(500);

      client.suspend();
      (bootstrapClient as Mock).mockReturnValueOnce(new Promise(() => {}));
      client.resume();
      client.connect();
      await vi.advanceTimersByTimeAsync(1000);

      expect(bootstrapClient).toHaveBeenCalledTimes(2);
      expect(client.getState().status).toBe('loading');
    });

    it('rejects a retry option that is not valid', () => {
      const invalid = [
        { count: -1, delay: 1000 },
        { count: 1.5, delay: 1000 },
        { count: 3, delay: -1 },
        { count: 3, delay: [] },
        { count: 3, delay: [1000, Number.NaN] },
        { count: 3, delay: '1000' },
      ] as unknown as NonNullable<Parameters<typeof createSisenseClient>[0]['retry']>[];

      invalid.forEach((retry) => {
        expect(() => createSisenseClient({ ...connection, retry })).toThrow('retry option');
      });
    });
  });

  it('suspends: clears the caches, drops the data and does not connect', async () => {
    const client = createClient();
    const clearCaches = vi.fn();
    client.registerCacheClearer(clearCaches);
    client.connect();
    await flushPromises();

    client.suspend();
    client.connect();

    expect(clearCaches).toHaveBeenCalledTimes(1);
    expect(client.getState()).toEqual({ status: 'suspended' });
    expect(bootstrapClient).toHaveBeenCalledTimes(1);
  });

  it('clears the caches of every copy that registered, once each', () => {
    const client = createClient();
    const clearOwnCaches = vi.fn();
    const clearOtherCopyCaches = vi.fn();
    client.registerCacheClearer(clearOwnCaches);
    client.registerCacheClearer(clearOwnCaches);
    client.registerCacheClearer(clearOtherCopyCaches);

    client.suspend();

    expect(clearOwnCaches).toHaveBeenCalledTimes(1);
    expect(clearOtherCopyCaches).toHaveBeenCalledTimes(1);
  });

  it('ignores a bootstrap that completes after a suspend', async () => {
    const deferred = createDeferred<ClientBootstrap>();
    (bootstrapClient as Mock).mockReturnValueOnce(deferred.promise);
    const client = createClient();
    client.connect();

    client.suspend();
    deferred.resolve(bootstrapData);
    await flushPromises();

    expect(client.getState().status).toBe('suspended');
  });

  it('ignores a bootstrap of the previous user that completes while the next one connects', async () => {
    const previous = createDeferred<ClientBootstrap>();
    const next = createDeferred<ClientBootstrap>();
    (bootstrapClient as Mock)
      .mockReturnValueOnce(previous.promise)
      .mockReturnValueOnce(next.promise);
    const client = createClient();
    client.connect();

    client.reset();
    client.connect();
    previous.resolve(bootstrapData);
    await flushPromises();
    expect(client.getState().status).toBe('loading');

    const nextData = { url: 'http://localhost' } as ClientBootstrap;
    next.resolve(nextData);
    await flushPromises();
    expect(client.getState()).toEqual({ status: 'ready', bootstrap: nextData });
  });

  it('ignores a failed bootstrap of the previous user while the next one connects', async () => {
    const previous = createDeferred<ClientBootstrap>();
    (bootstrapClient as Mock)
      .mockReturnValueOnce(previous.promise)
      .mockReturnValueOnce(createDeferred<ClientBootstrap>().promise);
    const client = createClient();
    client.connect();

    client.reset();
    client.connect();
    previous.reject(new Error('Unauthorized'));
    await flushPromises();

    expect(client.getState().status).toBe('loading');
  });

  it('resumes only a suspended client', async () => {
    const client = createClient();
    client.connect();
    await flushPromises();

    client.resume();
    expect(client.getState().status).toBe('ready');

    client.suspend();
    client.resume();
    expect(client.getState().status).toBe('idle');
  });

  it('resets: drops the data of the previous user and connects again on demand', async () => {
    const client = createClient();
    const clearCaches = vi.fn();
    client.registerCacheClearer(clearCaches);
    client.connect();
    await flushPromises();

    client.reset();
    expect(client.getState().status).toBe('idle');
    expect(clearCaches).toHaveBeenCalledTimes(1);

    client.connect();
    await flushPromises();
    expect(bootstrapClient).toHaveBeenCalledTimes(2);
    expect(client.getState().status).toBe('ready');
  });

  it('disposes for good', () => {
    const client = createClient();
    const listener = vi.fn();
    const clearCaches = vi.fn();
    client.subscribe(listener);
    client.registerCacheClearer(clearCaches);

    client.dispose();
    client.resume();
    client.reset();
    client.connect();
    client.dispose();

    expect(client.getState().status).toBe('disposed');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(clearCaches).toHaveBeenCalledTimes(1);
    expect(bootstrapClient).not.toHaveBeenCalled();
  });

  it('exposes the settings and the version of the client to its providers', () => {
    const appConfig = { queryCacheConfig: { enabled: true } };
    const client = createClient({ ...connection, appConfig });

    expect(client.appConfig).toBe(appConfig);
    expect(client.version).toBe(__PACKAGE_VERSION__);
  });

  it('keeps the normalized instance URL', () => {
    const client = createSisenseClient({ url: 'http://localhost:8081/tenant?x=1', wat: 'w' });

    expect(client.url).toBe('http://localhost:8081/tenant/');
  });

  it('rejects a URL that is not valid', () => {
    expect(() => createSisenseClient({ url: 'not a url', useFusionAuth: true })).toThrow(
      'is not a valid URL',
    );
  });

  it('keeps clearing and working when a cache fails to clear', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const client = createClient();
    const clearOtherCaches = vi.fn();
    client.registerCacheClearer(() => {
      throw new Error('broken cache');
    });
    client.registerCacheClearer(clearOtherCaches);

    client.suspend();

    expect(client.getState().status).toBe('suspended');
    expect(clearOtherCaches).toHaveBeenCalledTimes(1);
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });

  describe('onUnauthorized', () => {
    it('is called once per authentication', async () => {
      const onUnauthorized = vi.fn();
      const client = createClient({ ...connection, onUnauthorized });
      client.connect();
      await flushPromises();

      lastBootstrapUnauthorizedHandler()();
      lastBootstrapUnauthorizedHandler()();
      expect(onUnauthorized).toHaveBeenCalledTimes(1);

      client.reset();
      client.connect();
      await flushPromises();
      lastBootstrapUnauthorizedHandler()();

      expect(onUnauthorized).toHaveBeenCalledTimes(2);
    });

    it('ignores requests of a previous authentication', async () => {
      const onUnauthorized = vi.fn();
      const client = createClient({ ...connection, onUnauthorized });
      client.connect();
      await flushPromises();
      const previousHandler = lastBootstrapUnauthorizedHandler();

      client.suspend();
      previousHandler();
      expect(onUnauthorized).not.toHaveBeenCalled();

      client.resume();
      client.connect();
      await flushPromises();
      previousHandler();
      expect(onUnauthorized).not.toHaveBeenCalled();
    });

    it('keeps the client working when the handler throws', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      const client = createClient({
        ...connection,
        onUnauthorized: () => {
          throw new Error('handler failed');
        },
      });
      client.connect();
      await flushPromises();

      expect(() => lastBootstrapUnauthorizedHandler()()).not.toThrow();
      expect(consoleError).toHaveBeenCalled();
      consoleError.mockRestore();
    });
  });

  describe('setGlobals', () => {
    const loadedGlobals = { user: { _id: 'u1' }, language: 'en-US' } as unknown as GlobalsObject;
    const loadedData = {
      url: 'http://localhost',
      serverSettingsSources: { globals: loadedGlobals },
    } as unknown as ClientBootstrap;
    const frenchGlobals = { user: { _id: 'u1' }, language: 'fr-FR' } as unknown as GlobalsObject;
    const updatedData = { ...loadedData, url: 'updated' } as ClientBootstrap;

    /** Returns the globals the latest bootstrap would read. */
    const globalsOfLastBootstrap = () =>
      ((bootstrapClient as Mock).mock.calls.at(-1)?.[1].getGlobals as () => unknown)();

    beforeEach(() => {
      (bootstrapClient as Mock).mockResolvedValue(loadedData);
      (withGlobals as Mock).mockResolvedValue(updatedData);
    });

    it('gives the bootstrap the latest globals instead of requesting them', () => {
      const client = createClient();

      client.setGlobals(loadedGlobals);
      client.connect();

      expect(globalsOfLastBootstrap()).toBe(loadedGlobals);
    });

    it('updates the data for the same user without connecting again', async () => {
      const client = createClient();
      client.connect();
      await flushPromises();

      client.setGlobals(frenchGlobals);
      await flushPromises();

      expect(withGlobals).toHaveBeenCalledWith(loadedData, frenchGlobals);
      expect(client.getState()).toEqual({ status: 'ready', bootstrap: updatedData });
      expect(bootstrapClient).toHaveBeenCalledTimes(1);
    });

    it('notifies nobody when the settings did not change', async () => {
      (withGlobals as Mock).mockResolvedValue(loadedData);
      const client = createClient();
      client.connect();
      await flushPromises();
      const listener = vi.fn();
      client.subscribe(listener);

      client.setGlobals(frenchGlobals);
      await flushPromises();

      expect(listener).not.toHaveBeenCalled();
    });

    it('keeps the globals of another user for the next connection', async () => {
      const client = createClient();
      client.connect();
      await flushPromises();
      const otherUser = { user: { _id: 'u2' } } as unknown as GlobalsObject;

      client.setGlobals(otherUser);
      client.reset();
      client.connect();

      expect(withGlobals).not.toHaveBeenCalled();
      expect(globalsOfLastBootstrap()).toBe(otherUser);
    });

    it('requests the globals again after a reset when the host passes none', async () => {
      const client = createClient();
      client.setGlobals(loadedGlobals);
      client.connect();
      await flushPromises();

      // The host switches to another user but has no globals for that user yet
      client.reset();
      client.connect();

      expect(globalsOfLastBootstrap()).toBeUndefined();
    });

    it('applies globals passed while loading once the client is ready', async () => {
      const deferred = createDeferred<ClientBootstrap>();
      (bootstrapClient as Mock).mockReturnValueOnce(deferred.promise);
      const client = createClient();
      client.connect();

      client.setGlobals(frenchGlobals);
      expect(withGlobals).not.toHaveBeenCalled();
      deferred.resolve(loadedData);
      await flushPromises();

      expect(withGlobals).toHaveBeenCalledWith(loadedData, frenchGlobals);
      expect(client.getState()).toEqual({ status: 'ready', bootstrap: updatedData });
    });

    it('keeps the latest globals when an older update finishes last', async () => {
      const germanGlobals = { user: { _id: 'u1' }, language: 'de-DE' } as unknown as GlobalsObject;
      const germanData = { ...loadedData, url: 'german' } as ClientBootstrap;
      const french = createDeferred<ClientBootstrap>();
      (withGlobals as Mock).mockReturnValueOnce(french.promise).mockResolvedValueOnce(germanData);
      const client = createClient();
      client.connect();
      await flushPromises();

      client.setGlobals(frenchGlobals);
      client.setGlobals(germanGlobals);
      await flushPromises();
      french.resolve(updatedData);
      await flushPromises();

      expect(client.getState()).toEqual({ status: 'ready', bootstrap: germanData });
    });

    it('drops an update that finishes after a suspend', async () => {
      const deferred = createDeferred<ClientBootstrap>();
      (withGlobals as Mock).mockReturnValueOnce(deferred.promise);
      const client = createClient();
      client.connect();
      await flushPromises();

      client.setGlobals(frenchGlobals);
      client.suspend();
      deferred.resolve(updatedData);
      await flushPromises();

      expect(client.getState()).toEqual({ status: 'suspended' });
    });

    it('drops an update of the previous authentication even when the host passes the same globals again', async () => {
      const deferred = createDeferred<ClientBootstrap>();
      (withGlobals as Mock).mockReturnValueOnce(deferred.promise);
      const client = createClient();
      client.connect();
      await flushPromises();

      client.setGlobals(frenchGlobals);
      client.reset();
      // The host passes the globals of the environment on every update
      client.setGlobals(frenchGlobals);
      deferred.resolve(updatedData);
      await flushPromises();

      expect(client.getState()).toEqual({ status: 'idle' });
    });

    it('keeps the data and logs when an update fails', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      (withGlobals as Mock).mockRejectedValueOnce(new Error('palette failed'));
      const client = createClient();
      client.connect();
      await flushPromises();

      client.setGlobals(frenchGlobals);
      await flushPromises();

      expect(client.getState()).toEqual({ status: 'ready', bootstrap: loadedData });
      expect(consoleError).toHaveBeenCalled();
      consoleError.mockRestore();
    });

    it('ignores what is not an object, and logs only its type', () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      const client = createClient();

      client.setGlobals(null as unknown as GlobalsObject);
      // A serialized response holds the whole user document
      client.setGlobals(JSON.stringify(loadedGlobals) as unknown as GlobalsObject);
      client.connect();

      expect(globalsOfLastBootstrap()).toBeUndefined();
      expect(consoleError.mock.calls.map(([, type]: unknown[]) => type)).toEqual([
        'null',
        'string',
      ]);
      consoleError.mockRestore();
    });
  });

  describe('isCompatibleSisenseClient', () => {
    it('accepts a client of this version, even from another copy of the package', () => {
      const client = createSisenseClient(connection);

      expect(isCompatibleSisenseClient(client)).toBe(true);
      expect(isCompatibleSisenseClient({ ...client })).toBe(true);
    });

    it('rejects a client of another version, or an object without one', () => {
      const client = createSisenseClient(connection);
      const otherVersion = { ...client, version: '1.0.0' };
      const noop = () => {};
      const handMade = {
        url: client.url,
        suspend: noop,
        resume: noop,
        reset: noop,
        dispose: noop,
        setGlobals: noop,
      };

      expect(isCompatibleSisenseClient(otherVersion)).toBe(false);
      expect(isCompatibleSisenseClient(handMade)).toBe(false);
    });
  });
});
