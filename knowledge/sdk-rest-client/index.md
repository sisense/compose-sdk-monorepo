# sdk-rest-client

Descriptive map of `packages/sdk-rest-client` — the authentication boundary and HTTP client
between the SDK and a Sisense instance. One concept doc per subsystem; start with the overview.

## Orientation

- [sdk-rest-client overview](overview.md) - Package purpose, module map, request lifecycle, cross-cutting invariants.

## Authentication

- [Authenticator contract](authenticator-contract.md) - The `Authenticator` interface, settle-once base class, `getAuthenticator` selection order.
- [Credential authenticators](credential-authenticators.md) - Password, bearer token and WAT: endpoints, headers, request-once rule.
- [SSO authenticator](sso-authenticator.md) - `isauth` check, login redirect, silent pre-auth, redirect-loop counter.
- [Fusion authenticator](fusion-authenticator.md) - Reusing the host Sisense page's session and anti-CSRF token.

## Requests and errors

- [HttpClient](./http-client.md) - Request pipeline, tracking param, same-origin guard, response reading, streaming POST.
- [HTTP error handling](./http-error-handling.md) - Interceptors, 401 handling per authenticator, error details, `onError` events.
- [i18n & translatable errors](translation-and-errors.md) - `'sdkRestClient'` namespace, keys, `TranslatableError`, `isHttpResponseError`.
