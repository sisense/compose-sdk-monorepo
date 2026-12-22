import type { HttpErrorKind } from '@sisense/sdk-rest-client';

import type { SisenseContextProviderProps } from '@/props';

import type { GlobalsObject } from '../app/settings/types';
import type { AppConfig } from '../app/types';

/**
 * The props of `SisenseContextProvider` that select the Sisense instance and how to
 * authenticate to it: the connection a {@link SisenseClient} holds for all its providers.
 */
export type SisenseClientConnection = Pick<
  SisenseContextProviderProps,
  | 'url'
  | 'token'
  | 'wat'
  | 'ssoEnabled'
  | 'useFusionAuth'
  | 'enableSilentPreAuth'
  | 'alternativeSsoHost'
  | 'ssoMaxAuthRedirectAttempts'
  | 'ssoRedirectAttemptsTtlMs'
  | 'disableFusionPalette'
  | 'pivotQueryTransport'
>;

/**
 * Status of a {@link SisenseClient}.
 *
 * - `suspended`: the client does not connect, and its providers wait until it resumes.
 * - `idle`: the client connects when the first provider needs it.
 * - `loading`: the client authenticates and loads the server settings, with the retries its
 *   `retry` option allows.
 * - `ready`: the providers render with the loaded data.
 * - `error`: connecting failed and no retry is left. The providers show the error, and the next
 *   provider that mounts tries again.
 * - `disposed`: the client is closed for good.
 */
export type SisenseClientStatus = 'suspended' | 'idle' | 'loading' | 'ready' | 'error' | 'disposed';

/**
 * One connection to a Sisense instance, shared by every `SisenseContextProvider` that receives it
 * in its `client` prop.
 *
 * The client authenticates and loads the server settings once, when the first provider needs
 * them. Each provider then builds its own application from that data, so providers keep their own
 * settings, request headers, notifications and error handling without repeating the requests.
 *
 * The host application owns the client: it creates it, follows its own sign-in state with
 * {@link SisenseClient.suspend} and {@link SisenseClient.resume}, and disposes of it.
 *
 * @sisenseInternal
 */
export interface SisenseClient {
  /**
   * The normalized URL of the Sisense instance. A provider that receives the client must get the
   * same instance in its `url` prop.
   */
  readonly url: string;

  /**
   * Drops the authentication, the loaded data and the query caches. The providers wait until
   * {@link SisenseClient.resume} is called. Use it when the user signs out.
   */
  suspend(): void;

  /**
   * Allows the client to connect again after {@link SisenseClient.suspend}. The first provider
   * that needs the client connects it. Use it when a user signs in.
   */
  resume(): void;

  /**
   * Suspends and resumes the client. Use it when another user signs in. A new language of the same
   * user needs no reset: pass the new globals with {@link SisenseClient.setGlobals}.
   */
  reset(): void;

  /** Closes the client for good and drops everything it holds. */
  dispose(): void;

  /**
   * Passes the response of `api/globals` that the host page already holds, so the client does not
   * request it. The client uses the latest globals it got, so pass them again whenever they
   * change: for the same user, it updates the server settings of its providers, the language
   * included, without reconnecting. A change of user still needs {@link SisenseClient.reset}. A suspend or a reset
   * drops the globals of the user the client served, or all of them when it is not ready, so pass
   * them again after it, or the client requests them.
   *
   * @param globals - The response of `api/globals`.
   * @sisenseInternal
   */
  setGlobals(globals: GlobalsObject): void;
}

/**
 * Options of `createSisenseClient`: the connection and how the client behaves.
 *
 * @sisenseInternal
 */
export interface SisenseClientOptions extends SisenseClientConnection {
  /**
   * Whether the client may connect right away. Set to `false` to create it suspended, for example
   * before the user signs in.
   *
   * If not specified, the default value is `true`.
   */
  active?: boolean;

  /**
   * Settings for every provider that uses the client. The `appConfig` of a provider is applied on
   * top of them.
   *
   * The language and the translations are shared by the whole page, so set them here.
   */
  appConfig?: AppConfig;

  /**
   * Called when a request made through the client is rejected as unauthorized: the session of
   * the user is over. Called at most once per authentication.
   *
   * Requests sent with `skipErrorNotification` are not reported.
   */
  onUnauthorized?: () => void;

  /**
   * How the client retries to connect after a failure that a retry may fix: a network error, or
   * a server error (status 500 or above). The providers keep loading while the client waits.
   * Without this option, the client does not retry.
   *
   * For example, `{ count: 3, delay: [1000, 2000, 4000] }` retries three times, after 1, 2 and
   * 4 seconds.
   */
  retry?: {
    /** How many times to retry after the first attempt failed. */
    readonly count: number;
    /**
     * The pause before each retry, in milliseconds: one for every retry, or one per retry in turn,
     * the last one repeated for the retries after it.
     */
    readonly delay: number | readonly number[];
  };

  /**
   * Called when the client failed to connect and no retry is left. The providers show the error,
   * and the next provider that mounts tries again, as after {@link SisenseClient.reset}.
   *
   * Gets the error, and the kind of the failed request when a request failed. A session that is
   * over is also reported to `onUnauthorized`.
   */
  onError?: (error: Error, kind: HttpErrorKind | undefined) => void;
}
