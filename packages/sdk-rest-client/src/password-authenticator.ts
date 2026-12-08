/// <reference lib="dom" />
import { normalizeUrl } from '@sisense/sdk-common';

import { BaseAuthenticator } from './base-authenticator.js';
import { appendHeaders } from './helpers.js';
import { getErrorInterceptor } from './interceptors.js';
import type { Authenticator } from './interfaces.js';

/**
 * Authenticates with a username and password through the `api/v1/authentication/login` endpoint,
 * then sends the returned access token as an `Authorization: Bearer <token>` header.
 *
 * The login request is made only once; later `authenticate()` calls return the same result.
 */
export class PasswordAuthenticator extends BaseAuthenticator {
  private readonly url: string;

  private readonly body: string;

  private _authheader = '';

  constructor(url: string, user: string, pass: string) {
    super('password');
    this.url = `${normalizeUrl(url)}api/v1/authentication/login`;
    const username = encodeURIComponent(user);
    const password = encodeURIComponent(pass);
    this.body = `username=${username}&password=${password}`;
  }

  async authenticate() {
    if (this._tried) {
      return this._result;
    }
    this._tried = true;

    try {
      this._authenticating = true;

      const response = await fetch(this.url, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: this.body,
      }).catch(getErrorInterceptor(this, { url: this.url, method: 'POST' }));

      if (response.ok) {
        const json = await response.json();
        this._authheader = json.access_token;
      }
    } finally {
      this._resolve(!!this._authheader);
      this._authenticating = false;
    }

    return this._result;
  }

  applyHeaders(headers: HeadersInit) {
    const authHeader = 'Bearer ' + this._authheader;
    appendHeaders(headers, { Authorization: authHeader });
  }
}

/**
 * Checks if an authenticator is a PasswordAuthenticator.
 * @param authenticator - The authenticator to check.
 * @returns `true` when the authenticator's `type` is `'password'`.
 * @internal
 */
export function isPasswordAuthenticator(
  authenticator: Authenticator,
): authenticator is PasswordAuthenticator {
  return authenticator.type === 'password';
}
