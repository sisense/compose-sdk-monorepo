---
type: Module
title: i18n & translatable errors
description: sdk-query-client's i18next namespace, its en/uk dictionaries, and the TranslatableError class user-facing query errors are thrown as; two rejections are a plain Error instead: a server-reported JAQL error, and a query flow that succeeds without a result.
resource: packages/sdk-query-client/src
tags: [sdk-query-client, module, i18n, errors]
---

# Purpose

Registers sdk-query-client's translation dictionaries (en, uk) under the `sdkQueryClient` i18next namespace and provides `TranslatableError`, whose message is resolved from a translation key. Reach for it when throwing a user-facing error from query validation, the dispatcher or the task manager, or when adding a key.

# Entry point

| What                           | Where                                                                                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Side-effect init               | `import './translation/initialize-i18n.js'` — packages/sdk-query-client/src/index.ts (first line)                                                      |
| Init                           | `initializeI18n()` — packages/sdk-query-client/src/translation/initialize-i18n.ts#initializeI18n                                                       |
| Singleton                      | `i18nextInstance` — packages/sdk-query-client/src/translation/initialize-i18n.ts#i18nextInstance                                                       |
| Namespace                      | `PACKAGE_NAMESPACE` — packages/sdk-query-client/src/translation/resources/index.ts#PACKAGE_NAMESPACE                                                   |
| Dictionaries                   | en — packages/sdk-query-client/src/translation/resources/en.ts#translation; uk — packages/sdk-query-client/src/translation/resources/uk.ts#translation |
| Type (`@internal`)             | `TranslationDictionary` — packages/sdk-query-client/src/translation/resources/en.ts#TranslationDictionary                                              |
| Error class (package-internal) | `TranslatableError` — packages/sdk-query-client/src/translation/translatable-error.ts#TranslatableError                                                |
| Barrel re-export               | `TranslationDictionary`, `PACKAGE_NAMESPACE as translationNamespace` — packages/sdk-query-client/src/index.ts#translationNamespace                     |

# Contract

Namespace, verbatim:

```ts
export const PACKAGE_NAMESPACE = 'sdkQueryClient' as const;
```

Keys of `translation.errors` in en.ts (all under `errors.`):

```text
invalidAttribute
noDimensionsOrMeasures
invalidMeasure
invalidFilter
invalidHighlight
invalidCountNegative
invalidOffset
missingHttpClient
missingPostMethod
noJaqlResponse
invalidCountRowsResponse
dataSourceNotFound
calculatedDimensionParseNotSupported
calculatedDimensionFormulaInvalid
```

Interpolation placeholders used: `{{attributeName}}`, `{{measureName}}`, `{{filterName}}`, `{{highlightName}}`, `{{count}}`, `{{offset}}`, `{{dataSource}}`, `{{message}}`.

`new TranslatableError(key, interpolationOptions?)` passes `PACKAGE_NAMESPACE` and `i18nextInstance.t` to `AbstractTranslatableError` (packages/sdk-common/src/i18n/abstract-translatable-error.ts#AbstractTranslatableError), so `message` is the English text while `key`, `namespace` and `interpolationOptions` stay on the instance. A `status` getter returns `interpolationOptions.status` (a string).

`uk.ts` is typed `translation: TranslationDictionary`, so en.ts drives key parity at compile time.

# How it connects

- `initializeI18n` delegates to `initI18next` from `@sisense/sdk-common` with `{ resource: resources, language: 'en', namespace: PACKAGE_NAMESPACE }`; repeated calls return the first call's result.
- Throw sites: query validation in packages/sdk-query-client/src/query-client.ts#validateQueryDescription and `#validatePivotQueryDescription` (`invalid*`, `noDimensionsOrMeasures`), client construction in `#validateHttpClient` (`missingHttpClient`, `missingPostMethod`); the dispatcher (`dataSourceNotFound`, `calculatedDimensionParseNotSupported`) — see [query-api-dispatcher.md](./query-api-dispatcher.md); the task manager (`noJaqlResponse`, `invalidCountRowsResponse`) — see [query-task-manager.md](./query-task-manager.md); CD enrichment (`calculatedDimensionFormulaInvalid`) — see [calculated-dimension-datatypes.md](./calculated-dimension-datatypes.md).
- The dispatcher also reads `.status` off errors from `@sisense/sdk-rest-client` (typed as this package's `TranslatableError`) to detect `'404'`.
- No package in this repo imports `translationNamespace` or `TranslationDictionary` from sdk-query-client; they are published for apps that supply custom translations for the `sdkQueryClient` namespace. sdk-ui's bundled locale dictionaries cover only its own namespace.

# Invariants and traps

1. The namespace string `'sdkQueryClient'` must never change — custom translation overrides are keyed on it.
2. Removing or renaming a key is breaking: consumers' `Partial<TranslationDictionary>` overrides and error-key checks read them.
3. Add every new key to en.ts first; do not loosen uk.ts's `TranslationDictionary` annotation to dodge parity.
4. Throw `TranslatableError`, not `Error`, for user-visible messages. Two deliberate exceptions: `validateJaqlResponse` throws a plain `Error` built from the server's `details` and `database` fields, because that text comes from the server; and the four `DimensionalQueryClient` query methods reject with a plain `Error` (`… succeeded without a result`) when a flow succeeds with `undefined` — see [query-client.md](./query-client.md).
5. The side-effect import must stay first in packages/sdk-query-client/src/index.ts, so the namespace exists before any error can be constructed.
6. Keep the `I18NextInstance` annotation on `i18nextInstance`: inferred, the emitted `.d.ts` names sdk-common's own `i18next` path and the build fails with TS2742 when another i18next version takes the root `node_modules` slot (same rule as sdk-data, invariant 7 of [../sdk-data/translation.md](../sdk-data/translation.md)).
7. Pass matching keys in `interpolationOptions`, or the raw `{{placeholder}}` leaks into the message.

# Related

- [../sdk-data/translation.md](../sdk-data/translation.md) - the same pattern in sdk-data
- [overview.md](./overview.md) - package map
- [query-api-dispatcher.md](./query-api-dispatcher.md) - dispatcher error mapping
- [query-client.md](./query-client.md) - query validation throw sites
