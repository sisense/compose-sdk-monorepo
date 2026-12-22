---
type: Module
title: Authenticator contract and selection
description: The Authenticator interface every auth method implements, the settle-once BaseAuthenticator it builds on, and getAuthenticator, which picks one method from connection settings.
resource: packages/sdk-rest-client/src
tags: [sdk-rest-client, module, authentication]
---

# Purpose

An `Authenticator` authenticates once against a Sisense instance and then signs every request
through `applyHeaders`. `getAuthenticator` turns connection settings (the props of sdk-ui's
`SisenseContextProvider`, or sdk-cli flags) into exactly one authenticator, or `null`.

# Entry point

| What           | Where                                                                               |
| -------------- | ----------------------------------------------------------------------------------- |
| Interface      | `packages/sdk-rest-client/src/interfaces.ts#Authenticator`                          |
| Shared base    | `packages/sdk-rest-client/src/base-authenticator.ts#BaseAuthenticator`              |
| Factory        | `packages/sdk-rest-client/src/authenticator.ts#getAuthenticator`                    |
| Token pending  | `packages/sdk-rest-client/src/helpers.ts#isAuthTokenPending`                        |
| sdk-ui caller  | `packages/sdk-ui/src/infra/app/client-application.ts#createConnectionAuthenticator` |
| sdk-cli caller | `packages/sdk-cli/src/commands/helpers.ts#getHttpClient`                            |

# Contract

```ts
export interface Authenticator {
  readonly type: 'password' | 'bearer' | 'wat' | 'sso' | 'base' | 'fusion';
  isValid: () => boolean;
  invalidate: () => void;
  authenticate: () => Promise<boolean>;
  isAuthenticating: () => boolean;
  authenticated: () => Promise<boolean>;
  applyHeaders: (headers: HeadersInit) => void;
}
```

`getAuthenticator` config fields: `url` (required), `username`, `password`, `token`, `wat`,
`ssoEnabled`, `enableSilentPreAuth`, `useFusionAuth`, `alternativeSsoHost`,
`ssoMaxAuthRedirectAttempts`, `ssoRedirectAttemptsTtlMs`.

Selection order — the first match wins:

| #   | Condition              | Returns                                                   | URL passed                                        |
| --- | ---------------------- | --------------------------------------------------------- | ------------------------------------------------- |
| 1   | `ssoEnabled`           | [`SsoAuthenticator`](./sso-authenticator.md)              | `normalizeUrl(rawUrl, true)` (keeps query string) |
| 2   | `username && password` | [`PasswordAuthenticator`](./credential-authenticators.md) | `normalizeUrl(rawUrl)`                            |
| 3   | `token`                | [`BearerAuthenticator`](./credential-authenticators.md)   | `normalizeUrl(rawUrl)`                            |
| 4   | `wat`                  | [`WatAuthenticator`](./credential-authenticators.md)      | `normalizeUrl(rawUrl)`                            |
| 5   | `useFusionAuth`        | [`FusionAuthenticator`](./fusion-authenticator.md)        | none                                              |
| —   | none of the above      | `null`                                                    | —                                                 |

`normalizeUrl` (`packages/sdk-common/src/utils/url.ts#normalizeUrl`) returns origin + path with
a trailing `/`, and the search string only when its second argument is `true`.

`isAuthTokenPending(token, wat)` is `token === null || wat === null`: `null` means "being
generated", `undefined` means "not used". sdk-ui's context provider waits instead of
authenticating while it is `true`.

# BaseAuthenticator state

| Member            | Meaning                                                                                       |
| ----------------- | --------------------------------------------------------------------------------------------- |
| `_result`         | One `Promise<boolean>` per instance, created in the field initializer                         |
| `_resolve`        | Settles `_result`; only the first call has an effect                                          |
| `_tried`          | Set by password and WAT authenticators so the request is made only once                       |
| `_authenticating` | Read through `isAuthenticating()`; `HttpClient` waits on `authenticated()` while it is `true` |
| `_valid`          | `true` until `invalidate()`                                                                   |

On its own `BaseAuthenticator` adds no headers and `authenticate()` returns the pending
`_result`. Its constructor is `protected`; type `'base'` is never constructed in this repo.

# How it connects

- `HttpClient.login()` is `auth.authenticate()`; see [HttpClient](./http-client.md).
- The response interceptor calls `invalidate()` on every 401 and branches on the type guards
  (`isPasswordAuthenticator`, `isBearerAuthenticator`, `isWatAuthenticator`, `isSsoAuthenticator`);
  see [HTTP error handling](./http-error-handling.md).
- sdk-ui throws its own `errors.sisenseContextNoAuthentication` when `getAuthenticator` returns
  `null` or `url` is missing.

# Invariants and traps

1. **The result settles once.** Every authenticator resolves the same `_result`; a later
   `_resolve(false)` in a `finally` after `_resolve(true)` is a no-op, which the subclasses rely on.
   A re-authentication (SSO after a 401) cannot change what `authenticated()` returns.
2. **`isValid()` is write-only in practice.** The 401 interceptor calls `invalidate()`, but no
   code in the repo reads `isValid()` except a unit test. Do not assume invalidation blocks
   later requests.
3. **SSO wins even when credentials are also given.** A host that sets `ssoEnabled` and a token
   gets SSO.
4. **`type` is the discriminant.** Type guards compare `type`, not `instanceof`, so they hold
   across duplicated copies of the package. Keep new authenticators on a new `type` literal and
   add a guard.
5. `isPasswordAuthenticator` exists but is not exported from the barrel; the other four guards are
   (`@internal`).

# Related

- [Credential authenticators](./credential-authenticators.md) - password, bearer, WAT
- [SSO authenticator](./sso-authenticator.md) - cookie session with redirect-loop guard
- [Fusion authenticator](./fusion-authenticator.md) - reuse of the host page session
- [HttpClient](./http-client.md) - the only caller of `applyHeaders`
