---
type: Package
title: sdk-rest-client overview
description: Map of @sisense/sdk-rest-client — the authentication boundary and HTTP client every other SDK package uses to talk to a Sisense instance.
resource: packages/sdk-rest-client
tags: [sdk-rest-client, overview, authentication, http]
---

# Purpose

`@sisense/sdk-rest-client` owns the connection to a Sisense instance: it picks an
authentication method from connection settings, authenticates once, signs every request, keeps
requests on the instance's origin, and turns failed responses into translated errors with their
HTTP details, reported to an optional listener (an SSO or Fusion 401 is reported but returned,
not thrown, by `call`; `postStream` throws it). sdk-query-client, sdk-pivot-query-client, sdk-ui,
sdk-cli, sdk-tracking, sdk-assistant and sdk-pivot-ui build on it.

# Entry point

| What        | Where                                                                                     |
| ----------- | ----------------------------------------------------------------------------------------- |
| Barrel      | `packages/sdk-rest-client/src/index.ts` — the only entry (`"exports": "./dist/index.js"`) |
| Side effect | `import './translation/initialize-i18n.js'` — first line of the barrel                    |
| Factory     | `packages/sdk-rest-client/src/authenticator.ts#getAuthenticator`                          |
| Client      | `packages/sdk-rest-client/src/http-client.ts#HttpClient`                                  |
| Build       | `tsc --build tsconfig.build.json` (not Vite) — `packages/sdk-rest-client/package.json`    |

Workspace dependency: `sdk-common` only (layer 1, see [architecture](../architecture/overview.md)).
No runtime dependency outside the workspace; it uses the platform `fetch`, `URL`, `Headers`,
`localStorage` and `window`.

# Module map

| Concept doc                                                 | Source                                                       | What it covers                                                                |
| ----------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| [Authenticator contract](./authenticator-contract.md)       | `interfaces.ts`, `base-authenticator.ts`, `authenticator.ts` | Interface, settle-once base, selection order, `isAuthTokenPending`            |
| [Credential authenticators](./credential-authenticators.md) | `password-`, `bearer-`, `wat-authenticator.ts`               | Login and WAT exchange endpoints, headers, request-once rule                  |
| [SSO authenticator](./sso-authenticator.md)                 | `sso-authenticator.ts`                                       | `isauth`, login-URL build, silent iframe, redirect-loop counter               |
| [Fusion authenticator](./fusion-authenticator.md)           | `fusion-authenticator.ts`                                    | Host page session, `XSRF-TOKEN`, token-based session headers                  |
| [HttpClient](./http-client.md)                              | `http-client.ts`, `helpers.ts`                               | Request pipeline, `trc`, origin guard, response reading, `postStream`         |
| [HTTP error handling](./http-error-handling.md)             | `interceptors.ts`, `http-error-event.ts`                     | 401 branch per authenticator, error details, `onError` events                 |
| [i18n & translatable errors](./translation-and-errors.md)   | `translation/`                                               | `'sdkRestClient'` namespace, keys, `TranslatableError`, `isHttpResponseError` |

# Lifecycle

```text
getAuthenticator(connection)            → one Authenticator, or null
new HttpClient(url, auth, env, customHeaders, { onError })
httpClient.login()                      → auth.authenticate() → Promise<boolean>   (false: SSO redirect in flight or failure)
httpClient.get/post/…(endpoint)
  → wait if auth.isAuthenticating()
  → credentials: 'include' (SSO, Fusion) → auth.applyHeaders → custom headers → ?trc=env
  → validateUrl (same origin) → fetch
  → response interceptor (401: emit, then throw for password/bearer/WAT or return the response for SSO/Fusion;
                          other non-OK → TranslatableError + onError)
  → rejection interceptor (Failed to fetch → errors.networkError + onError)
```

# Cross-cutting invariants

1. **One authenticator per connection, chosen by fixed priority:** SSO, then username/password,
   token, WAT, Fusion. See [authenticator contract](./authenticator-contract.md).
2. **Authentication settles once.** `authenticated()` keeps the first result for the
   authenticator's life; password and WAT also never repeat their request. New credentials need a
   new authenticator. See [authenticator contract](./authenticator-contract.md).
3. **A request does not start the first authentication;** it only waits for one in progress.
   Callers must `login()` first and stop when it resolves `false`, as sdk-ui does. The one
   exception is an SSO 401, which starts a new `authenticate()` if none is running (invariant 5). See [HttpClient](./http-client.md).
4. **Only the instance origin can be requested.** `validateUrl` rejects any other origin before
   sending; it checks the initial URL only, so a redirect that `fetch` follows to another origin is
   not caught. See [HttpClient](./http-client.md).
5. **Token methods throw on 401; cookie sessions return the response** (from `call`; `postStream`
   throws any non-2xx, 401 included). SSO also starts a new
   login. See [HTTP error handling](./http-error-handling.md).
6. **Every failure the interceptors handle is emitted once to `onError`** (when a listener is
   set and `skipErrorNotification` does not suppress it) before it propagates. Not emitted: the origin guard,
   aborts and other untranslated `fetch` rejections (including non-Chromium network errors), and the authenticators' own requests. See [HTTP error handling](./http-error-handling.md).
7. **SSO redirects are capped** by a per-URL localStorage counter (default 3 within 10 s). See
   [SSO authenticator](./sso-authenticator.md).
8. **Type guards compare `type`,** and `isHttpResponseError` compares shape, so both work across
   duplicated copies of the package. See [authenticator contract](./authenticator-contract.md) and
   [i18n & translatable errors](./translation-and-errors.md).
9. **Clients are derived, not mutated.** To add headers, build a new `HttpClient` with the same
   `auth` and `options`. See [HttpClient](./http-client.md).

# Related

- [Architecture overview](../architecture/overview.md) - layer position of this package
- [sdk-query-client overview](../sdk-query-client/overview.md) - the main consumer
- [Query API dispatcher](../sdk-query-client/query-api-dispatcher.md) - the REST endpoints called through `HttpClient`
