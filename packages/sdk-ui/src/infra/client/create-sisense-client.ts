import { normalizeUrl } from '@sisense/sdk-common';
import type { HttpErrorKind } from '@sisense/sdk-rest-client';

import type { GlobalsObject } from '../app/settings/types';
import type { AppConfig } from '../app/types';
import { bootstrapClient, type ClientBootstrap, withGlobals } from './client-bootstrap';
import type { SisenseClient, SisenseClientOptions, SisenseClientStatus } from './types';

/**
 * Immutable state of a client, replaced on every status change.
 */
export type SisenseClientState =
  | { readonly status: Exclude<SisenseClientStatus, 'ready' | 'error'> }
  | { readonly status: 'ready'; readonly bootstrap: ClientBootstrap }
  | { readonly status: 'error'; readonly error: Error };

/**
 * A client as its providers see it: the public members and the ones `SisenseContextProvider`
 * uses.
 */
export type SisenseClientInternal = SisenseClient & {
  /** Version of the Compose SDK that created the client. */
  readonly version: string;
  /** Page-level settings of the client. */
  readonly appConfig: AppConfig | undefined;
  /** Returns the current state. */
  readonly getState: () => SisenseClientState;
  /** Registers a listener called on every status change, and returns a function that removes it. */
  readonly subscribe: (listener: () => void) => () => void;
  /** Starts connecting when the client is idle, or retries when it failed. */
  readonly connect: () => void;
  /**
   * Registers a function that clears caches holding data of the user. The client calls it whenever
   * its user may change, and calls each function once however often it is registered.
   */
  readonly registerCacheClearer: (clear: () => void) => void;
};

/**
 * Checks that a provider of this package can use a client: the client must come from the same
 * version of Compose SDK, even from another copy of it.
 *
 * @param client - The client passed to a provider.
 * @returns Whether the client was created by this version of Compose SDK.
 */
export const isCompatibleSisenseClient = (client: SisenseClient): client is SisenseClientInternal =>
  'version' in client && client.version === __PACKAGE_VERSION__;

const SUSPENDED: SisenseClientState = { status: 'suspended' };
const IDLE: SisenseClientState = { status: 'idle' };
const LOADING: SisenseClientState = { status: 'loading' };
const DISPOSED: SisenseClientState = { status: 'disposed' };

const asError = (error: unknown): Error =>
  error instanceof Error ? error : new Error(String(error));

const isPause = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

const isPauseList = (value: unknown): value is readonly number[] =>
  Array.isArray(value) && value.length > 0 && value.every(isPause);

/**
 * Reads the `retry` option of a client, which a host may pass from plain JavaScript.
 *
 * @param retry - The option.
 * @returns The pause before the next retry, by the number of retries made so far, or `undefined`
 *   when no retry is left.
 * @throws Error When the option is not valid.
 */
function toRetryPause(
  retry: SisenseClientOptions['retry'],
): (retries: number) => number | undefined {
  if (!retry) return () => undefined;
  const { count, delay } = retry;
  const pauses = isPause(delay) ? [delay] : isPauseList(delay) ? delay : undefined;
  if (!pauses || !Number.isInteger(count) || count < 0) {
    throw new Error(
      'The retry option of a Sisense client needs a whole count of 0 or more, and a delay of 0 ms or more, or a non-empty list of them',
    );
  }
  return (retries) => (retries < count ? pauses[Math.min(retries, pauses.length - 1)] : undefined);
}

/**
 * Creates a {@link SisenseClient}: one connection to a Sisense instance, shared by every
 * `SisenseContextProvider` that receives it in its `client` prop.
 *
 * The client authenticates and loads the server settings once, when the first provider needs
 * them, and every other provider that receives it renders without repeating those requests.
 * Pass the client's {@link SisenseClient.url | url} as the `url` of each provider. The providers
 * must come from the same version of Compose SDK as the client.
 *
 * @example
 * Create the client once, follow the sign-in state of the application, and pass the client to
 * every provider.
 * ```tsx
 * import { Chart, SisenseContextProvider } from '@sisense/sdk-ui';
 * import { createSisenseClient } from '@sisense/sdk-ui/sisense-internal';
 *
 * const client = createSisenseClient({
 *   url: 'https://my-sisense.example.com',
 *   ssoEnabled: true,
 *   active: false,
 * });
 *
 * auth.onSignIn(() => client.resume());
 * auth.onSignOut(() => client.suspend());
 *
 * function Island() {
 *   return (
 *     <SisenseContextProvider client={client} url={client.url}>
 *       <Chart {...chartProps} />
 *     </SisenseContextProvider>
 *   );
 * }
 * ```
 * @param options - The instance URL, how to authenticate to it, and how the client behaves.
 * @returns The client.
 * @throws Error When the URL or the `retry` option is not valid.
 * @sisenseInternal
 */
export function createSisenseClient(options: SisenseClientOptions): SisenseClient {
  const { active = true, appConfig, onUnauthorized, onError, retry, ...connection } = options;
  const url = normalizeUrl(connection.url);
  const getRetryPause = toRetryPause(retry);

  let state: SisenseClientState = active ? IDLE : SUSPENDED;
  // Increases whenever the authentication may change; work started under an older value is stale.
  let generation = 0;
  let reportedGeneration = -1;
  const listeners = new Set<() => void>();
  // Caches live in each copy of the package, so every copy whose providers use the client adds one
  const cacheClearers = new Set<() => void>();
  // The latest globals the host passed; the client uses them instead of requesting them
  let globals: GlobalsObject | undefined;

  const setState = (next: SisenseClientState): void => {
    if (next === state) return;
    state = next;
    [...listeners].forEach((listener) => listener());
  };

  const clearCaches = (): void => {
    [...cacheClearers].forEach((clear) => {
      try {
        clear();
      } catch (error) {
        console.error('Failed to clear the caches of a Sisense client', error);
      }
    });
  };

  const reportUnauthorized = (requestGeneration: number): void => {
    if (requestGeneration !== generation || reportedGeneration === generation) return;
    reportedGeneration = generation;
    try {
      onUnauthorized?.();
    } catch (error) {
      console.error('Sisense client onUnauthorized handler threw an error', error);
    }
  };

  const applyGlobals = (next: GlobalsObject): void => {
    if (state.status !== 'ready') return;
    const current = state.bootstrap;
    const loaded = current.serverSettingsSources.globals;
    // Another user's globals wait for the reset the host makes when its user changes
    if (next === loaded || next.user?._id !== loaded.user?._id) return;
    const applyGeneration = generation;
    withGlobals(current, next)
      .then((updated) => {
        if (applyGeneration !== generation || globals !== next || updated === current) return;
        setState({ status: 'ready', bootstrap: updated });
      })
      .catch((error: unknown) => {
        console.error('Failed to apply the globals passed to a Sisense client', error);
      });
  };

  const startBootstrap = (bootstrapGeneration: number, retries: number): void => {
    const failedRequests = new WeakMap<Error, HttpErrorKind>();
    // The handler stays bound to this generation in the loaded data, so the applications built
    // from stale data never report for the current authentication
    bootstrapClient(connection, {
      appConfig,
      onUnauthorized: () => reportUnauthorized(bootstrapGeneration),
      onRequestError: ({ error, kind }) => failedRequests.set(error, kind),
      getGlobals: () => globals,
      isCancelled: () => bootstrapGeneration !== generation,
    })
      .then(
        (data) => {
          if (bootstrapGeneration !== generation) return;
          setState({ status: 'ready', bootstrap: data });
          // The host may have passed newer globals while the client was loading
          if (globals) applyGlobals(globals);
        },
        (reason: unknown) => {
          if (bootstrapGeneration !== generation) return;
          const error = asError(reason);
          const kind = failedRequests.get(error);
          const pause =
            kind === 'network' || kind === 'server' ? getRetryPause(retries) : undefined;
          if (pause !== undefined) {
            // A suspend, reset or dispose while waiting changes the generation and stops the retry
            setTimeout(() => {
              if (bootstrapGeneration !== generation) return;
              startBootstrap(bootstrapGeneration, retries + 1);
            }, pause);
            return;
          }
          setState({ status: 'error', error });
          onError?.(error, kind);
        },
      )
      .catch((error: unknown) => {
        console.error('A Sisense client listener or onError handler threw an error', error);
      });
  };

  const connect = (): void => {
    if (state.status !== 'idle' && state.status !== 'error') return;
    generation += 1;
    setState(LOADING);
    startBootstrap(generation, 0);
  };

  const suspend = (): void => {
    if (state.status === 'disposed') return;
    generation += 1;
    clearCaches();
    // The served user's globals may be outdated by the next connection; another user's ones were
    // passed for it. A client that is not ready can't tell the two apart, so it drops them
    const served = state.status === 'ready' ? state.bootstrap.serverSettingsSources.globals : null;
    if (!served || globals?.user?._id === served.user?._id) {
      globals = undefined;
    }
    setState(SUSPENDED);
  };

  const resume = (): void => {
    if (state.status === 'suspended') {
      setState(IDLE);
    }
  };

  const client: SisenseClientInternal = {
    url,
    version: __PACKAGE_VERSION__,
    appConfig,
    suspend,
    resume,
    reset: () => {
      suspend();
      resume();
    },
    dispose: () => {
      if (state.status === 'disposed') return;
      generation += 1;
      clearCaches();
      setState(DISPOSED);
      listeners.clear();
      cacheClearers.clear();
      globals = undefined;
    },
    setGlobals: (next) => {
      if (state.status === 'disposed') return;
      if (typeof next !== 'object' || next === null) {
        // Only the type: a serialized response would put the whole user document in the log
        console.error(
          'Sisense client setGlobals expects the response of api/globals, got',
          next === null ? 'null' : typeof next,
        );
        return;
      }
      globals = next;
      applyGlobals(next);
    },
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    connect,
    registerCacheClearer: (clear) => {
      cacheClearers.add(clear);
    },
  };

  return client;
}
