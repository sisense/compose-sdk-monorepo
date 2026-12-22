---
type: Component
title: HttpClient
description: The HTTP client for one Sisense instance — how a request is signed, tagged and checked against the instance origin, how responses are read, and the streaming POST used by the pivot transport.
resource: packages/sdk-rest-client/src/http-client.ts
tags: [sdk-rest-client, component, http]
---

# Purpose

Every REST call the SDK makes to a Sisense instance goes through one `HttpClient`: query and
metadata calls (sdk-query-client), pivot over HTTP (sdk-pivot-query-client), settings and
dashboards (sdk-ui), data-model generation (sdk-cli). It holds the authenticator, the base URL,
the tracking env and the custom headers.

# Entry point

| What             | Where                                                                                                                                                 |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Class            | `packages/sdk-rest-client/src/http-client.ts#HttpClient`                                                                                              |
| Per-request opts | `#HttpClientRequestConfig` (not exported from the barrel)                                                                                             |
| Client options   | `packages/sdk-rest-client/src/http-error-event.ts#HttpClientOptions` (`@alpha`)                                                                       |
| Origin guard     | `packages/sdk-rest-client/src/helpers.ts#validateUrl`                                                                                                 |
| sdk-ui creation  | `packages/sdk-ui/src/infra/app/client-application.ts#createClientApplication`, `packages/sdk-ui/src/infra/client/client-bootstrap.ts#bootstrapClient` |
| Header override  | `packages/sdk-ui/src/infra/contexts/sisense-context/request-headers-provider.tsx#withRequestHeaders`                                                  |
| Streaming caller | `packages/sdk-pivot-query-client/src/data-load/http-pivot-query-transport.ts#postStream`                                                              |

# Contract

```ts
constructor(
  url: string,                              // normalizeUrl → origin + path + '/'
  auth: Authenticator,
  env: string,                              // sent as the trc query param
  customHeaders: Record<string, string> = {},
  options: HttpClientOptions = {},          // { onError?: HttpErrorListener }
)
```

| Method                                                                      | Sends                                                 | Returns                               |
| --------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------- |
| `login()`                                                                   | `auth.authenticate()`                                 | `Promise<boolean>`                    |
| `get(endpoint, request?, config?)` / `delete(…)`                            | method set over `request`                             | `Promise<T \| undefined>`             |
| `post` / `patch` / `put(endpoint, data, options?, abortSignal?, config?)`   | JSON body unless `nonJSONBody`; `options` spread last | `Promise<T \| undefined>`             |
| `postStream(endpoint, data, options?, abortSignal?, config?)` (`@internal`) | JSON `POST`                                           | `Promise<ReadableStream<Uint8Array>>` |

Endpoints are relative to `url` with no leading slash (`'api/v1/settings/system'`). Default body
headers: `Accept: 'application/json, text/plain, */*'`,
`'Content-Type': 'application/json;charset=UTF-8'`.

`HttpClientRequestConfig`:

| Field                   | Effect                                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------------------------ |
| `skipTrackingParam`     | no `trc` query param                                                                                         |
| `nonJSONBody`           | send `data` as the body unchanged                                                                            |
| `returnBlob`            | read the response with `blob()` instead of `json()`                                                          |
| `skipErrorNotification` | `true`, or a predicate on `HttpErrorEvent`: suppress `onError` only; whether the request throws is unchanged |

# Request pipeline (`send`)

1. If the authenticator is authenticating, await `authenticated()`. A request never starts
   authentication before `fetch`; an SSO 401 response can start it in the response interceptor.
2. SSO or Fusion → `config.credentials = 'include'`.
3. `auth.applyHeaders(config.headers)`, then `appendHeaders(config.headers, customHeaders)` —
   custom headers are applied after auth and overwrite same-named record keys.
4. Unless `skipTrackingParam`, set `trc=<env>` on the URL (`URLSearchParams.set`).
5. `validateUrl(fetchUrl, this.url)` — throws a plain `Error` when the origin differs.
6. `fetch(...).then(getResponseInterceptor).catch(getErrorInterceptor)`; see
   [HTTP error handling](./http-error-handling.md).

Response reading in `call`: 204 returns `undefined`. `call` also checks for 304, but a real 304
is not `ok`, so the response interceptor rejects it as a non-2xx error first and the check is
never reached (the unit test mocks a 304 with `ok: true`). Otherwise a JSON parse error whose message
contains `Unexpected end of JSON input` returns `undefined` (some endpoints answer 200 with an
empty body); any other parse error throws.

`postStream` throws `errors.responseError` (`context: 'onlyStatus'`, `httpStatus` set) when the
response is not ok (an SSO/Fusion 401 the interceptor let through) or has no body. That error
carries only `httpStatus`: `serverMessage` and `retryAfterMs` are `undefined`. Any other non-2xx
is rejected by the response interceptor first, with those details when the server sent them.

# Invariants and traps

1. **Same origin only.** The SSRF guard checks the request URL (with `trc` added unless `skipTrackingParam`) before sending; redirects that
   `fetch` follows are not checked. A request to another host needs another client.
2. **The origin guard bypasses `onError`.** `validateUrl` throws before the interceptors run, so
   it is never reported to the listener.
3. **`send` mutates the caller's `RequestInit`** (`headers`, `credentials`). Do not reuse one
   `RequestInit` object across clients.
4. **The client is immutable; derive, don't patch.** sdk-ui builds a new `HttpClient` with the
   same `auth` to add telemetry headers after reading system settings, and again in
   `withRequestHeaders`, passing `options` along so `onError` survives. A derived client that
   drops `options` silences notifications.
5. **An SSO or Fusion 401 reaches `call` as a response:** a JSON body comes back as if the
   request succeeded, any other body throws a parse error. `postStream` rejects it instead;
   other callers check the shape.
6. **`T` is not validated.** `get<T>` is a cast; validate payloads at the caller.

# Related

- [HTTP error handling](./http-error-handling.md) - interceptors, `onError`, error details
- [Authenticator contract](./authenticator-contract.md) - `authenticate`, `applyHeaders`
- [Query API dispatcher](../sdk-query-client/query-api-dispatcher.md) - the main caller
