import { BaseAuthenticator } from './base-authenticator.js';
import { appendHeaders } from './helpers.js';
import type { Authenticator } from './interfaces.js';

/**
 * Authenticates requests with an API token sent as an `Authorization: Bearer <token>` header.
 * The token is not verified with the server; authentication resolves to `true` immediately.
 */
export class BearerAuthenticator extends BaseAuthenticator {
  readonly bearer: string;

  constructor(url: string, bearer: string) {
    super('bearer');
    this.bearer = bearer;
    this._resolve(true);
  }

  applyHeaders(headers: HeadersInit) {
    const authHeader = 'Bearer ' + this.bearer;
    appendHeaders(headers, { Authorization: authHeader });
  }

  authenticate() {
    // TODO: implement authentication test

    return this._result;
  }

  authenticated() {
    return this._result;
  }
}

/**
 * Checks if an authenticator is a BearerAuthenticator.
 *
 * @param authenticator - The authenticator to check.
 * @returns `true` when the authenticator's `type` is `'bearer'`.
 * @internal
 */
export function isBearerAuthenticator(
  authenticator: Authenticator,
): authenticator is BearerAuthenticator {
  return authenticator.type === 'bearer';
}
