---
type: Module
title: HTTP error handling
description: The response and fetch-rejection interceptors that turn failed requests into TranslatableErrors, the per-authenticator 401 branch, and the HttpErrorEvent each failure reports to the client's onError listener.
resource: packages/sdk-rest-client/src
tags: [sdk-rest-client, module, errors, http]
---

# Purpose

A failed `HttpClient` request that reaches the interceptors — a non-2xx response, or a `fetch`
rejection that is a `TypeError` with the message `Failed to fetch` (Chromium's wording; other
browsers' network errors, such as Firefox's and Safari's, pass through unchanged) — is classified once, translated into a `TranslatableError` carrying the HTTP
details when there is a response (a network error has no response interpolation and no status), and reported to the client's optional `onError` listener before it propagates. Four
paths differ: the origin guard throws before the interceptors, an abort or other `fetch`
rejection passes through untranslated, an SSO or Fusion 401 returns the response instead of
throwing, and no event is emitted when the client has no `onError` listener or
`skipErrorNotification` suppresses it. sdk-ui builds its notifications and its "signed out" signal on that listener.

# Entry point

| What                   | Where                                                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------------- |
| Response interceptor   | `packages/sdk-rest-client/src/interceptors.ts#getResponseInterceptor`                                     |
| Rejection interceptor  | `#getErrorInterceptor`                                                                                    |
| 401 branch             | `#handleUnauthorizedResponse`, `#asUnauthorizedError`                                                     |
| Non-OK branch          | `#handleErrorResponse`, `#getServerMessage`, `#getRetryAfterMs`                                           |
| Event types (`@alpha`) | `packages/sdk-rest-client/src/http-error-event.ts#HttpErrorEvent`, `#HttpErrorKind`, `#HttpErrorListener` |
| Classify / emit        | `#asHttpErrorKind`, `#emitHttpError` (`@internal`, not in the barrel)                                     |
| sdk-ui notifications   | `packages/sdk-ui/src/infra/notifications/as-notification-input.ts#asNotificationInput`                    |
| sdk-ui sign-out signal | `packages/sdk-ui/src/infra/client/client-bootstrap.ts#reportUnauthorized`                                 |

# Contract

```ts
export type HttpErrorKind = 'unauthorized' | 'forbidden' | 'network' | 'server' | 'client';

export interface HttpErrorEvent {
  readonly kind: HttpErrorKind;
  readonly status?: number; // absent for network failures
  readonly url: string; // the URL actually fetched; trc unless skipTrackingParam
  readonly method: string;
  readonly authType: Authenticator['type'];
  readonly error: TranslatableError; // the error that is (or would be) thrown
}
```

`asHttpErrorKind`: 401 → `unauthorized`, 403 → `forbidden`, ≥ 500 → `server`, else `client`.

| Failure                                        | Error key                              | Then                                                                                       |
| ---------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------ |
| 401, password                                  | `errors.passwordAuthFailed`            | `invalidate()`, emit, throw                                                                |
| 401, bearer or WAT                             | `errors.tokenAuthFailed`               | `invalidate()`, emit, throw                                                                |
| 401, SSO                                       | `errors.sessionExpired`                | `invalidate()`, emit, `void authenticate()` unless one is running, **return the response** |
| 401, Fusion (or base)                          | `errors.sessionExpired`                | `invalidate()`, emit, **return the response**                                              |
| 403                                            | `errors.forbidden`                     | emit, throw                                                                                |
| other non-2xx                                  | `errors.responseError` (context below) | emit, throw                                                                                |
| `fetch` rejects `TypeError: Failed to fetch`   | `errors.networkError`                  | emit (no `status`), `console.warn` the CORS hint, reject                                   |
| any other rejection (abort, interceptor throw) | unchanged                              | reject, no emit                                                                            |

Non-401 errors carry interpolation `{ status, statusText, errorCode, errorMessage, context }`,
where `context` is `'withStatusText'` when the response has a status text, else
`'onlyStatus'` (i18next picks `responseError_withStatusText` / `responseError_onlyStatus`).

Every HTTP error carries `HttpResponseDetails` on the error itself:

| Field           | Source                                                                                              |
| --------------- | --------------------------------------------------------------------------------------------------- |
| `httpStatus`    | the response status (401 errors carry only this)                                                    |
| `serverMessage` | first non-empty of `error.message`, `message`, `error_description`, a string `error` in a JSON body |
| `retryAfterMs`  | `Retry-After` in seconds × 1000; an HTTP-date value is ignored                                      |

The body is read only when `Content-Type` includes `application/json`; a parse failure reads as
no body.

# How it connects

- Wired per request by [HttpClient](./http-client.md) `send`, with a context of URL, method and
  the listener that `skipErrorNotification` leaves.
- The authenticators' own requests use `getErrorInterceptor` with a context without `onError`,
  so login, WAT exchange and SSO `isauth` failures are never emitted.
- sdk-ui maps each event to a notification (`asNotificationInput`) and, through
  `reportUnauthorized`, tells the host its session ended.
- `isHttpResponseError` (see [i18n & translatable errors](./translation-and-errors.md)) is how
  sdk-pivot-query-client and sdk-ui read `httpStatus` back, for example a pivot 404.

# Invariants and traps

1. **Emit before throw, exactly once — for non-2xx responses and recognized network failures.**
   Each of those emits one event (none when the client has no `onError` listener or
   `skipErrorNotification` suppresses it) and then throws,
   or returns the response for an SSO or Fusion 401. An abort or any other unrecognized `fetch`
   rejection, including a network error whose message is not `Failed to fetch`, emits nothing and rejects unchanged. Errors the response interceptor throws also pass
   through the rejection interceptor unchanged, because only a `Failed to fetch` `TypeError` is
   treated as a network error, so nothing is emitted twice.
2. **A listener cannot break a request.** `emitHttpError` swallows listener exceptions with
   `console.warn('HttpClient onError listener threw an error', …)`.
3. **Cookie sessions do not throw on 401.** SSO and Fusion return the 401 response, and the
   caller reads its body; only `postStream` turns it into an error.
4. **CORS and network failures look the same** to the browser; the warning names CORS as the
   likely cause because that is the common misconfiguration.
5. **`serverMessage` is raw server text** — show it as data, never feed it to i18n.

# Related

- [HttpClient](./http-client.md) - where the interceptors are attached
- [i18n & translatable errors](./translation-and-errors.md) - keys, texts, `isHttpResponseError`
- [Authenticator contract](./authenticator-contract.md) - `invalidate()` and the type guards
