/**
 * Authentication method for requests to a Sisense instance: it authenticates once and then
 * signs every request through `applyHeaders`.
 */
export interface Authenticator {
  readonly type: 'password' | 'bearer' | 'wat' | 'sso' | 'base' | 'fusion';

  isValid: () => boolean;

  invalidate: () => void;

  authenticate: () => Promise<boolean>;

  isAuthenticating: () => boolean;

  authenticated: () => Promise<boolean>;

  applyHeaders: (headers: HeadersInit) => void;
}
