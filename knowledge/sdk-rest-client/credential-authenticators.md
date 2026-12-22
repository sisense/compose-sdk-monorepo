---
type: Component
title: Credential authenticators (password, bearer, WAT)
description: The three authenticators that carry explicit credentials — username/password exchanged for an access token, an API token sent as-is, and a web access token exchanged for a web session token.
resource: packages/sdk-rest-client/src
tags: [sdk-rest-client, component, authentication]
---

# Purpose

These authenticators sign requests with a header built from credentials the host app supplies.
None of them uses cookies. A 401 on a later `HttpClient` request throws instead of
re-authenticating; a 401 on the login or WAT exchange itself resolves `false` (table below).

# Entry point

| Class                   | Where                                                                          | `type`       |
| ----------------------- | ------------------------------------------------------------------------------ | ------------ |
| `PasswordAuthenticator` | `packages/sdk-rest-client/src/password-authenticator.ts#PasswordAuthenticator` | `'password'` |
| `BearerAuthenticator`   | `packages/sdk-rest-client/src/bearer-authenticator.ts#BearerAuthenticator`     | `'bearer'`   |
| `WatAuthenticator`      | `packages/sdk-rest-client/src/wat-authenticator.ts#WatAuthenticator`           | `'wat'`      |
| Header helper           | `packages/sdk-rest-client/src/helpers.ts#appendHeaders`                        | —            |

All three are exported from the barrel; `isBearerAuthenticator` and `isWatAuthenticator` are
exported (`@internal`), `isPasswordAuthenticator` is not.

# Contract

| Authenticator | Request made by `authenticate()`                   | Headers from `applyHeaders()`                                    |
| ------------- | -------------------------------------------------- | ---------------------------------------------------------------- |
| Password      | `POST <url>api/v1/authentication/login`, form body | `Authorization: Bearer <access_token>`                           |
| Bearer        | none — resolves `true` in the constructor          | `Authorization: Bearer <token>`                                  |
| WAT           | `POST <url>api/v1/wat/sessionToken`, JSON body     | `Authorization: <webSessionToken>`, `Initialiser: <initialiser>` |

Request bodies, verbatim from source:

```ts
// PasswordAuthenticator — username and password pass through encodeURIComponent
this.body = `username=${username}&password=${password}`;
// headers: accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded'

// WatAuthenticator — the token is interpolated, not JSON-escaped
this.body = `{"webAccessToken": "${wat}"}`;
// headers: accept: 'application/json', 'Content-Type': 'application/json'
```

Responses read: password reads `json.access_token`; WAT reads `webSessionToken` and
`initialiser`.

Outcome of `authenticate()`:

| Case                         | Password                                                                                                            | WAT                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| 2xx with token               | resolves `true`                                                                                                     | resolves `true`                             |
| non-2xx                      | resolves `false`                                                                                                    | resolves `false`                            |
| `fetch` network failure      | rejects with `errors.networkError` for a `TypeError: Failed to fetch`; any other rejection passes through unchanged | rejects with `errors.tokenAuthFailed`       |
| any later or concurrent call | returns the first call's `_result`                                                                                  | returns `_result` (`false` after a failure) |

# How it connects

- Built by [`getAuthenticator`](./authenticator-contract.md) in sdk-ui and sdk-cli; the classes are
  also exported and can be constructed directly (demos do). sdk-ui never passes
  `username`/`password`, sdk-cli does.
- The login fetches go through `getErrorInterceptor` with a context that has no `onError`, so an
  authentication failure is never reported to the `HttpClient` listener; see
  [HTTP error handling](./http-error-handling.md).
- A 401 on a later request throws `errors.passwordAuthFailed` (password) or
  `errors.tokenAuthFailed` (bearer, WAT); there is no retry.

# Invariants and traps

1. **Request once.** Password and WAT guard on `_tried`; a second `authenticate()` never repeats
   the request, even after a failure. A new credential needs a new authenticator.
2. **Bearer does not verify the token.** `authenticate()` resolves `true` without a request
   (a `TODO` in source); a bad token surfaces as a 401 on the first real request.
3. **WAT sends no auth headers until the exchange succeeded** — `applyHeaders` adds nothing while
   either value is empty.
4. **The WAT body is string-built.** A token containing `"` or `\` can produce invalid JSON or
   silently change the token (`\n` parses to a newline); escape before changing the format, or build it with `JSON.stringify`.
5. After a failed login, password still sends `Authorization: Bearer` with an empty token; callers must check
   the `login()` result before requesting.

# Related

- [Authenticator contract](./authenticator-contract.md) - interface, base class, selection order
- [HTTP error handling](./http-error-handling.md) - 401 translation per authenticator type
- [i18n & translatable errors](./translation-and-errors.md) - the error keys above
