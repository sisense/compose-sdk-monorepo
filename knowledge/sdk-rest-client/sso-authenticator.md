---
type: Component
title: SSO authenticator
description: Cookie-session authentication through the instance's SSO login page — the isauth check, the login-URL build, optional silent pre-authentication in a hidden iframe, and the localStorage counter that stops redirect loops.
resource: packages/sdk-rest-client/src/sso-authenticator.ts
tags: [sdk-rest-client, component, authentication, sso]
---

# Purpose

`SsoAuthenticator` relies on the browser's session cookie for the Sisense instance. When there
is no session it sends the whole page to the SSO login URL, which returns to the current page.
It adds no headers; `HttpClient` sends its requests with `credentials: 'include'`.

# Entry point

| What           | Where                                                                                |
| -------------- | ------------------------------------------------------------------------------------ |
| Class          | `packages/sdk-rest-client/src/sso-authenticator.ts#SsoAuthenticator` (`type: 'sso'`) |
| Type guard     | `#isSsoAuthenticator` (`@internal`, exported)                                        |
| Status check   | `#checkAuthentication` (private)                                                     |
| Silent attempt | `#authenticateSilent` (private)                                                      |
| Query merge    | `packages/sdk-rest-client/src/helpers.ts#addQueryParamsToUrl`                        |

Constructor: `(url, enableSilentPreAuth = false, alternativeSsoHost = '',
ssoMaxAuthRedirectAttempts = 3, ssoRedirectAttemptsTtlMs = 10000)`. The URL keeps its query
string (`normalizeUrl(url, true)`); the attempt limit is clamped to at least 1, the TTL to at
least 0.

# Contract

Status request: `GET <url>api/auth/isauth` (merged with `mergeUrlsWithParams`, so the
instance URL's query parameters survive), headers `{ Internal: 'true' }`,
`credentials: 'include'`. Response read:

```ts
interface IsAuthResponse {
  isAuthenticated: boolean;
  ssoEnabled?: boolean;
  loginUrl?: string;
}
```

| Status response                              | Result                        |
| -------------------------------------------- | ----------------------------- |
| 200 whose `Content-Type` is not JSON         | throws `errors.authFailed`    |
| `isAuthenticated: false`, `ssoEnabled` falsy | throws `errors.ssoNotEnabled` |
| `isAuthenticated: false`, no `loginUrl`      | throws `errors.ssoNoLoginUrl` |

localStorage keys, verbatim (suffix is `encodeURIComponent(this.url)`):

```text
sisense_sso_redirect_attempts_
sisense_sso_redirect_last_at_
```

# Flow of `authenticate(silent = true)`

"Resolve" below settles the instance's single `_result`; the first settlement decides it. A call
that completes returns that settled value: an instance that settled `true` still returns `true`
from a later call that redirects, and one that settled `false` returns `false` from a later call
that succeeds. A call can still reject instead of returning: a throw from `checkAuthentication`
or the redirect limit rejects that call, while its `finally` settles `_result` as `false` if it
was still pending.

1. `checkAuthentication()`; authenticated → clear the counter, resolve `true`.
2. Build the login URL: an absolute `loginUrl` is used as-is; a relative one is merged onto
   `alternativeSsoHost` if set, else the instance URL.
3. Copy every query parameter of the instance URL onto it with `set` (instance values win, so
   routing parameters such as `domain` survive), plus `return_to = window.location.href`.
4. Read the counter. It resets when either key is unparsable, negative, or when the TTL is
   above 0 and the last redirect is older than the TTL. Count ≥ limit → throws
   `errors.authRedirectLimitExceeded`.
5. If `enableSilentPreAuth && silent`: load the login URL in a hidden iframe, wait for its
   `load` event, remove it, re-check; authenticated → clear the counter, resolve `true`.
6. Increment the counter (count and timestamp), `window.location.replace(loginUrl)`, resolve
   `false`.

# How it connects

- Chosen by [`getAuthenticator`](./authenticator-contract.md) whenever `ssoEnabled` is set.
- [HttpClient](./http-client.md) adds `credentials: 'include'` for SSO.
- On a 401, the response interceptor calls `authenticate()` again unless one is in progress and
  returns the 401 response to the caller; see [HTTP error handling](./http-error-handling.md).
- sdk-ui's `createClientApplication` and `bootstrapClient` treat a `false` `login()` as "redirect in
  flight" and return a never-resolving promise, so no further request burns a redirect attempt
  (`packages/sdk-ui/src/infra/app/client-application.ts#createClientApplication`).

# Invariants and traps

1. **No `_tried` guard.** Every call hits `isauth` and may redirect; only `_result` is
   settled once. After a successful first login, `authenticated()` stays `true` even while a
   401-triggered re-authentication is redirecting the page.
2. **The counter is the only loop breaker.** It exists for third-party-cookie blocking and SSO
   misconfiguration, where the cookie never lands and each return would redirect again. Clear it
   on every success path; a new success path that forgets to clear leaves the next session one
   attempt short.
3. **localStorage failures are swallowed** (private mode, SSR): the counter then reads 0 and
   the loop guard is off.
4. **The silent iframe has no timeout.** `authenticate()` waits for its `load` event; a login
   page that never fires `load` blocks authentication.
5. **The 401 re-authentication is fire-and-forget** (`void auth.authenticate()`), so a throw from
   `isauth` there is an unhandled rejection.
6. `checkAuthentication`'s fetch passes a context without `onError`: its failures are never
   reported to the `HttpClient` listener.

# Related

- [Authenticator contract](./authenticator-contract.md) - settle-once result, selection order
- [HTTP error handling](./http-error-handling.md) - the 401 branch that re-authenticates
- [i18n & translatable errors](./translation-and-errors.md) - SSO error keys and texts
