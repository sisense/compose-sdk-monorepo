import { normalizeUrl } from '@sisense/sdk-common';

import { BearerAuthenticator } from './bearer-authenticator.js';
import { FusionAuthenticator } from './fusion-authenticator.js';
import type { Authenticator } from './interfaces.js';
import { PasswordAuthenticator } from './password-authenticator.js';
import { SsoAuthenticator } from './sso-authenticator.js';
import { WatAuthenticator } from './wat-authenticator.js';

type AuthenticatorConfig = {
  url: string;
  username?: string;
  password?: string;
  token?: string | null;
  wat?: string | null;
  ssoEnabled?: boolean;
  enableSilentPreAuth?: boolean;
  useFusionAuth?: boolean;
  alternativeSsoHost?: string;
  ssoMaxAuthRedirectAttempts?: number;
  ssoRedirectAttemptsTtlMs?: number;
};

/**
 * Picks the authenticator that matches the given connection settings.
 *
 * SSO wins over every other method. Otherwise the first one configured is used, in this order:
 * username and password, bearer token, web access token (WAT), then Fusion's own session.
 *
 * @param config - The connection settings: the instance `url` and the credentials of each
 *   supported method, plus the SSO options (`ssoEnabled`, `enableSilentPreAuth`,
 *   `alternativeSsoHost` and the redirect-attempt limits) and `useFusionAuth`.
 * @returns The authenticator for the first configured method, or `null` when none is configured.
 */
export function getAuthenticator(config: AuthenticatorConfig): Authenticator | null {
  const {
    url: rawUrl,
    username,
    password,
    token,
    wat,
    ssoEnabled = false,
    enableSilentPreAuth = false,
    useFusionAuth = false,
    alternativeSsoHost = '',
    ssoMaxAuthRedirectAttempts,
    ssoRedirectAttemptsTtlMs,
  } = config;
  const url = normalizeUrl(rawUrl);

  // sso overrides all other auth methods
  if (ssoEnabled) {
    return new SsoAuthenticator(
      normalizeUrl(rawUrl, true),
      enableSilentPreAuth,
      alternativeSsoHost,
      ssoMaxAuthRedirectAttempts,
      ssoRedirectAttemptsTtlMs,
    );
  }

  // username/password or tokens are chosen relative to priority
  if (username && password) {
    return new PasswordAuthenticator(url, username, password);
  }

  if (token) {
    return new BearerAuthenticator(url, token);
  }

  if (wat) {
    return new WatAuthenticator(url, wat);
  }

  if (useFusionAuth) {
    return new FusionAuthenticator();
  }

  return null;
}
