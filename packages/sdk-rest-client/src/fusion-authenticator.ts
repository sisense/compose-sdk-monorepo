/// <reference lib="dom" />
import { BaseAuthenticator } from './base-authenticator.js';
import { appendHeaders } from './helpers.js';
import type { Authenticator } from './interfaces.js';

/**
 * Shape of the Fusion `$component` service, used only to reach the web access token of a
 * token-based Fusion session.
 */
export interface FusionComponent {
  getParentEventTarget: () => {
    getEnvironment: () => {
      isTokenBasedAuth_: () => boolean;
      getWebSessionToken: () => string;
      getHashedWebAccessToken: () => string;
    };
  };
}

/** Browser `window` of a page hosted in Fusion, which exposes the `prism` global. */
export type FusionWindow = Window &
  typeof globalThis & {
    prism:
      | {
          user: { _id: string | undefined };
          $injector: { get: (name: string) => FusionComponent };
        }
      | undefined;
  };

const readAntiCsrfToken = (): string | undefined =>
  window.document?.cookie?.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/)?.[1];

/**
 * Authenticates requests from code running inside Fusion by reusing the host page's session.
 *
 * Each `authenticate()` call stores the anti-CSRF token of the `XSRF-TOKEN` cookie, and keeps the
 * stored one when the cookie is absent. In a token-based session it also overwrites the stored web
 * session token and hashed web access token with whatever Fusion returns, empty values included.
 * `applyHeaders()` sends the anti-CSRF token the cookie holds at that moment, or the stored one when
 * the cookie is absent, and the two session tokens only when both are non-empty.
 *
 * The result is settled by the first call: `true` if Fusion had a signed-in user at that moment,
 * `false` otherwise. Later calls return that same result, even after a user signs in.
 */
export class FusionAuthenticator extends BaseAuthenticator {
  constructor() {
    super('fusion');
  }

  private antiCsrfToken: string | undefined;

  private wat: string | undefined;

  private watInitialiser: string | undefined;

  authenticate() {
    const hasUser = !!(window as FusionWindow).prism?.user?._id;
    this._resolve(hasUser);

    const antiCsrfToken = readAntiCsrfToken();
    if (antiCsrfToken) this.antiCsrfToken = antiCsrfToken;

    try {
      const environment = (window as FusionWindow).prism?.$injector
        .get('$component')
        .getParentEventTarget()
        .getEnvironment();

      if (environment?.isTokenBasedAuth_()) {
        this.wat = environment.getWebSessionToken();
        this.watInitialiser = environment.getHashedWebAccessToken();
      }
    } catch {
      // Silently ignore errors if the environment is not available
    }

    return this._result;
  }

  applyHeaders(headers: HeadersInit): void {
    // Fusion issues a new token when a user signs in without a page reload, so read the current one
    const antiCsrfToken = readAntiCsrfToken() ?? this.antiCsrfToken;
    if (antiCsrfToken) {
      appendHeaders(headers, {
        'X-Xsrf-Token': antiCsrfToken,
      });
    }
    if (this.wat && this.watInitialiser) {
      appendHeaders(headers, {
        Authorization: this.wat,
        Initialiser: this.watInitialiser,
      });
    }
  }
}

/**
 * Checks if the authenticator is Fusion authenticator.
 *
 * @param authenticator - Authenticator to check.
 * @returns `true` when the authenticator's `type` is `'fusion'`.
 * @internal
 */
export function isFusionAuthenticator(
  authenticator: Authenticator,
): authenticator is FusionAuthenticator {
  return authenticator.type === 'fusion';
}
