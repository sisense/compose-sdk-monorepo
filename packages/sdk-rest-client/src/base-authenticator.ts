import type { Authenticator } from './interfaces.js';

/**
 * Shared state for the authenticators: validity, the in-progress flag, and a single
 * authentication result promise that subclasses settle through `_resolve`.
 *
 * On its own it adds no headers, and `authenticate()` only returns the pending result.
 */
export class BaseAuthenticator implements Authenticator {
  readonly type: Authenticator['type'];

  private _valid = true;

  protected _authenticating = false;

  protected _tried = false;

  protected _resolve: (value: boolean) => void;

  protected readonly _result = new Promise<boolean>((resolve) => {
    this._resolve = resolve;
  });

  protected constructor(type: Authenticator['type']) {
    this.type = type;
  }

  isValid(): boolean {
    return this._valid;
  }

  invalidate() {
    this._valid = false;
  }

  authenticate() {
    return this._result;
  }

  isAuthenticating() {
    return this._authenticating;
  }

  authenticated() {
    return this._result;
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  applyHeaders(headers: HeadersInit) {
    // Do nothing
  }
}
