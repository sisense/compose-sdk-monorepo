---
type: Module
title: i18n & translatable errors
description: sdk-rest-client's i18next namespace and en/uk dictionaries, and the TranslatableError class that carries the HTTP status, server message and retry delay of a failed request.
resource: packages/sdk-rest-client/src/translation
tags: [sdk-rest-client, module, i18n, errors]
---

# Purpose

Registers the package's error texts under the `sdkRestClient` i18next namespace and provides
`TranslatableError`, the class every authentication and request error the package translates is
thrown as (an origin-guard failure is a plain `Error`; an abort passes through unchanged).
Reach for it when adding an error, or when reading the HTTP details of a caught error.

# Entry point

| What               | Where                                                                                                                                          |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Side-effect init   | `import './translation/initialize-i18n.js'` — first line of `packages/sdk-rest-client/src/index.ts`                                            |
| Init and singleton | `packages/sdk-rest-client/src/translation/initialize-i18n.ts#initializeI18n`, `#i18nextInstance`                                               |
| Namespace          | `packages/sdk-rest-client/src/translation/resources/index.ts#PACKAGE_NAMESPACE`                                                                |
| Dictionaries       | `packages/sdk-rest-client/src/translation/resources/en.ts#translation`, `packages/sdk-rest-client/src/translation/resources/uk.ts#translation` |
| Error class        | `packages/sdk-rest-client/src/translation/translatable-error.ts#TranslatableError` (not in the barrel)                                         |
| Details type       | `#HttpResponseDetails` (`@internal`, exported)                                                                                                 |
| Shape guard        | `#isHttpResponseError` (`@internal`, exported)                                                                                                 |
| Barrel re-export   | `TranslationDictionary`, `PACKAGE_NAMESPACE as translationNamespace` (types only)                                                              |

# Contract

```ts
export const PACKAGE_NAMESPACE = 'sdkRestClient' as const;
```

Keys of `translation` in en.ts:

```text
errorPrefix
errors.networkError
errors.authFailed
errors.ssoNotEnabled
errors.ssoNoLoginUrl
errors.passwordAuthFailed
errors.tokenAuthFailed
errors.authRedirectLimitExceeded
errors.sessionExpired
errors.forbidden
errors.responseError
errors.responseError_onlyStatus
errors.responseError_withStatusText
```

`errorPrefix` is `'[request-error]'`; texts that start with `$t(errorPrefix)` nest it.
Placeholders: `{{status}}` (`forbidden`, `responseError*`), `{{statusText}}`
(`responseError_withStatusText`).

```ts
new TranslatableError(
  translationKey: string,
  interpolationOptions?: Record<string, string>,
  response?: HttpResponseDetails, // { httpStatus: number; serverMessage?: string; retryAfterMs?: number }
)
```

It extends `AbstractTranslatableError` from `@sisense/sdk-common` with this namespace and
`i18nextInstance.t`; `message` is the English text, and `httpStatus`, `serverMessage`,
`retryAfterMs` are copied onto the instance. The `status` getter returns
`interpolationOptions.status` — a **string**, and `undefined` on 401 errors, which pass no
interpolation.

`isHttpResponseError(error)`: `error instanceof Error` with a numeric `httpStatus`. It checks
the shape, not the class, so it holds across duplicated copies of the package.

# How it connects

- Throw sites: [HTTP error handling](./http-error-handling.md) (non-2xx responses and a `TypeError: Failed to fetch`; not other network errors, aborts, the origin guard, or an SSO/Fusion 401),
  [credential authenticators](./credential-authenticators.md) (`tokenAuthFailed`),
  [SSO](./sso-authenticator.md) (`authFailed`, `ssoNotEnabled`, `ssoNoLoginUrl`,
  `authRedirectLimitExceeded`), [HttpClient](./http-client.md) `postStream` (`responseError`).
- sdk-query-client reads `.status === '404'` off these errors; see
  [Query API dispatcher](../sdk-query-client/query-api-dispatcher.md).
- sdk-pivot-query-client and sdk-ui's pivot data loading read `httpStatus` through
  `isHttpResponseError`.

# Invariants and traps

1. The namespace string `'sdkRestClient'` must never change — custom translation overrides are
   keyed on it.
2. Add keys to en.ts first; uk.ts is typed `TranslationDictionary`, so the compiler enforces
   parity. Removing or renaming a key is breaking.
3. Prefer `httpStatus` (number) over `status` (string, absent on 401) for new code.
4. The uk `networkError` text names the CORS setting while the en text points to the console;
   the two are not literal translations.
5. `packages/sdk-rest-client/src/constants.ts#ERROR_PREFIX` duplicates `errorPrefix` and is
   imported nowhere; change the dictionary, not the constant.
6. The side-effect import must stay first in `index.ts`, so the namespace exists before any
   error is built.

# Related

- [sdk-query-client i18n](../sdk-query-client/translation-and-errors.md) - the same pattern
- [sdk-data translation](../sdk-data/translation.md) - the same pattern in sdk-data
- [HTTP error handling](./http-error-handling.md) - which key each failure gets
