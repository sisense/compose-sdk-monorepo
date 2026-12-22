---
type: Component
title: Fusion authenticator
description: Authentication for code that runs inside a Sisense (Fusion) page — it reuses the host page's session cookie, its anti-CSRF token and, in a token-based session, its web session token.
resource: packages/sdk-rest-client/src/fusion-authenticator.ts
tags: [sdk-rest-client, component, authentication, fusion]
---

# Purpose

When Compose SDK code is hosted by a Sisense page (plugins, embedded scripts), it signs requests
with what the page already has instead of logging in. sdk-ui reaches it through the
`useFusionAuth` prop of `SisenseContextProvider`.

# Entry point

| What        | Where                                                                                         |
| ----------- | --------------------------------------------------------------------------------------------- |
| Class       | `packages/sdk-rest-client/src/fusion-authenticator.ts#FusionAuthenticator` (`type: 'fusion'`) |
| Type guard  | `#isFusionAuthenticator` (`@internal`, exported)                                              |
| Host shapes | `#FusionWindow`, `#FusionComponent` (not exported from the barrel)                            |
| Cookie read | `#readAntiCsrfToken`                                                                          |

# Contract

Host globals read, verbatim shape:

```ts
prism:
  | {
      user: { _id: string | undefined };
      $injector: { get: (name: string) => FusionComponent };
    }
  | undefined;
```

`FusionComponent` is reached as `prism.$injector.get('$component')`, then
`.getParentEventTarget().getEnvironment()`, which provides `isTokenBasedAuth_()`,
`getWebSessionToken()` and `getHashedWebAccessToken()`.

Cookie read, verbatim regex: `/(?:^|;\s*)XSRF-TOKEN=([^;]+)/`

| Step             | What it does                                                                                       |
| ---------------- | -------------------------------------------------------------------------------------------------- |
| `authenticate()` | Resolves `_result` with `!!window.prism?.user?._id` (first call only has effect)                   |
|                  | Stores the `XSRF-TOKEN` cookie value, keeps the old one when the cookie is absent                  |
|                  | Token-based session: overwrites the stored web session token and hashed WAT, empty values included |
|                  | Environment lookup errors are swallowed                                                            |
| `applyHeaders()` | `X-Xsrf-Token: <cookie now ?? stored>` when one exists                                             |
|                  | `Authorization: <web session token>`, `Initialiser: <hashed WAT>` only when both are non-empty     |

# How it connects

- Chosen by [`getAuthenticator`](./authenticator-contract.md) only when no SSO, password, token or
  WAT is configured.
- [HttpClient](./http-client.md) sends `credentials: 'include'` for Fusion, so the Fusion
  session cookie travels with `X-Xsrf-Token`; without it the server answers 401.
- A 401 is reported as `errors.sessionExpired` and the response is returned to the caller, with
  no re-authentication; see [HTTP error handling](./http-error-handling.md).
- sdk-ui sends API telemetry headers that depend on `useFusionAuth`
  (`packages/sdk-ui/src/infra/app/helpers.ts#prepareApiTelemetryHeaders`).

# Invariants and traps

1. **The result is decided by the first call.** A page whose user signs in after the first
   `authenticate()` keeps `false`; build a new authenticator.
2. **Read the anti-CSRF cookie per request.** Fusion issues a new token when a user signs in
   without a reload; `applyHeaders` reads the live cookie and falls back to the stored one. Do not
   cache it only at authentication.
3. **Synchronous and never "authenticating".** `_authenticating` is never set, so `HttpClient`
   does not wait; a request before `login()` goes out without the session tokens.
4. **Browser-only.** It reads `window` directly, unguarded; do not construct it in SSR or
   Node (sdk-cli never passes `useFusionAuth`).
5. `prism` and its `$injector` are host internals typed only by these local shapes; a host change
   surfaces as missing headers, not as a type error.

# Related

- [Authenticator contract](./authenticator-contract.md) - selection order, settle-once result
- [HttpClient](./http-client.md) - `credentials: 'include'` for Fusion and SSO
- [HTTP error handling](./http-error-handling.md) - 401 branch for cookie sessions
