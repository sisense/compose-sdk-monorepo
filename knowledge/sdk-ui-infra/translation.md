---
type: Module
title: Translation (i18n)
description: sdk-ui's i18next setup on top of sdk-common — the sdkUi namespace and its English dictionary, I18nProvider that applies the user language and custom translations, the 13 shipped locale bundles (`en-us` plus 12 translations), TranslatableError, and the untranslated-values ratchet test.
resource: packages/sdk-ui/src/infra/translation
tags: [sdk-ui, infra, i18n, translation, errors]
---

## Purpose

Gives every sdk-ui component and error a translated string from the `sdkUi` i18next namespace. English is bundled; other locales ship as separate entries (`@sisense/sdk-ui/translations/<locale>`) that the host passes through `appConfig.translationConfig.customTranslations`. Reach for it when adding a user-visible string, throwing a user-facing error, or adding a locale.

## Entry point

| What                                          | Where                                                                                                                                                                                     |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Init (not exported)                           | `initializeI18n()` — `packages/sdk-ui/src/infra/translation/initialize-i18n.ts#initializeI18n`                                                                                            |
| Singleton (not exported)                      | `i18nextInstance` — `initialize-i18n.ts#i18nextInstance` (module side effect at import)                                                                                                   |
| Provider (not exported)                       | `I18nProvider({ userLanguage?, customTranslations? })` — `infra/translation/i18n-provider.tsx#I18nProvider`                                                                               |
| Ready hook (not exported)                     | `useInitializedI18n()` — `infra/translation/use-initialized-i18n.ts#useInitializedI18n`                                                                                                   |
| All-locales loader (@sisenseInternal)         | `registerAllTranslations()` — `infra/translation/register-all-translations.ts#registerAllTranslations`; `modules/sisense-internal/public-api/sisense-internal.ts#registerAllTranslations` |
| Error class (not exported)                    | `TranslatableError` — `infra/translation/translatable-error.ts#TranslatableError`                                                                                                         |
| Namespace (@alpha, as `translationNamespace`) | `PACKAGE_NAMESPACE` — `infra/translation/resources/index.ts#PACKAGE_NAMESPACE`; `public-api/alpha.ts#translationNamespace`                                                                |
| Dictionary type (@alpha)                      | `TranslationDictionary = typeof translation` — `infra/translation/resources/en.ts#TranslationDictionary`                                                                                  |
| English dictionary                            | `translation` — `infra/translation/resources/en.ts#translation`                                                                                                                           |
| Host config (@public)                         | `TranslationConfig`, `CustomTranslationObject` — `packages/sdk-ui/src/types.ts#TranslationConfig`; `public-api/public.ts#CustomTranslationObject`                                         |
| Package entries                               | `"./translations/*"` in `packages/sdk-ui/package.json`, one Vite entry per file of `resources/__external__/` (`packages/sdk-ui/vite.config.ts`)                                           |

## Contract

### Namespace and initialization

```ts
PACKAGE_NAMESPACE = 'sdkUi'; // resources/index.ts
resources = { en: enDictionary, 'en-US': enDictionary };
initI18next({
  resource: resources,
  plugins: [initReactI18next],
  language: 'en-US',
  namespace: PACKAGE_NAMESPACE,
});
```

`I18nProvider` and `CustomTranslationObject` default a missing `namespace` to `'sdkUi'` (`i18n-provider.tsx#DEFAULT_NAMESPACE`). Other packages' namespaces a host may target in `customTranslations`: `'sdkData'` ([sdk-data i18n](../sdk-data/translation.md)), `'sdkQueryClient'` ([sdk-query-client i18n](../sdk-query-client/translation-and-errors.md)), `'common'` (sdk-common).

### Shipped locales (`resources/__external__/`, verbatim `language` values)

```text
'de-DE' 'en-US' 'es-AR' 'es-ES' 'fr-FR' 'it-IT' 'ja-JP' 'ko-KR' 'nl-NL' 'pt-BR' 'ru-RU' 'tr-TR' 'zh-CN'
```

Each file default-exports `[{ language, namespace: 'sdkUi', resources }]`. All but `en-us.ts` declare `const translation: TranslationDictionary`, so a key added to `en.ts` fails type-check until every locale adds it; `en-us.ts` re-exports the English dictionary.

`registerAllTranslations()` adds the 12 non-English files (not `en-us.ts`) to `i18nextInstance`, `sdkUi` namespace only (`register-all-translations.ts#ALL_TRANSLATIONS`). It is meant for a runtime script bundle whose page cannot pass `customTranslations`.

### `TranslatableError`

`new TranslatableError(key, interpolationOptions?)` → `AbstractTranslatableError('sdkUi', { key, interpolationOptions }, i18nextInstance.t)` (`packages/sdk-common/src/i18n/abstract-translatable-error.ts#AbstractTranslatableError`). `message` is English (`lng: 'en'`); `key`, `namespace` and `interpolationOptions` (with `ns` added) stay on the instance.

### Untranslated-values ratchet (`infra/translation/untranslated-values.test.ts`)

For each locale file except `en-us.ts`, flattens the dictionary and lists keys whose value equals English, ignoring neutral values (placeholders, digits, punctuation, `$t(` references). The test fails on any key not in `untranslated-values.baseline.json` (one array per locale, e.g. `"de-de"`), and only warns about baseline entries that are now translated. Regenerate after review:

```text
UPDATE_I18N_BASELINE=1 yarn test untranslated
```

## How it connects

- sdk-common owns the i18next instances (`packages/sdk-common/src/i18n/i18next.ts#initI18next`): one base instance holds every namespace's resources; each package gets a clone with its own `defaultNS`, cached per namespace (`#alreadyLoadedNamespaces`), and languages are bound both ways. So `I18nProvider`'s `changeLanguage` also switches `sdkData` and `sdkQueryClient` strings.
- `I18nProvider` is mounted by the [Sisense context](./sisense-context.md) tree with `app.settings.translationConfig.language` and `.customTranslations` (`infra/contexts/sisense-context/sisense-context-tree.tsx#userLanguage`), by `custom-sisense-context-provider.tsx`, and by the `withDefaultTranslations` decorator for components rendered outside a context ([Component decorators](./component-decorators.md)). The language itself is resolved in [App and server settings](./app-settings.md) (host config, else server language, else `'en-US'`).
- Components read strings with react-i18next `useTranslation()` (default namespace `sdkUi`); non-React code imports `i18nextInstance` directly (formula editor, filter labels, number-format config).
- `ErrorBoundaryBox` re-translates any `AbstractTranslatableError` into the current language with `t(error.key, { ...error.interpolationOptions, interpolation: { escapeValue: false } })` (`infra/error-boundary/error-boundary-box.tsx#errorMessage`); the `ns` inside `interpolationOptions` picks the right package's namespace.
- Framework wrappers: `packages/sdk-ui-preact/src/translation/__external__/` re-exports each `@sisense/sdk-ui/translations/<locale>`; `sdk-ui-angular` and `sdk-ui-vue` publish their own `./translations/*` entries.

## Invariants and traps

1. Add an English key to `en.ts` and a translation to all 12 non-English typed locale files in the same change; type-check enforces presence, and the ratchet test fails on any non-neutral value identical to English (placeholders, digits and punctuation are ignored) that `untranslated-values.baseline.json` does not already list (`untranslated-values.test.ts`).
2. Keys are a contract: `TranslationDictionary` is @alpha and hosts override keys by path through `customTranslations`, so renaming a key silently drops their overrides.
3. Throw `TranslatableError`, not `Error`, for user-visible messages: only it carries `key` for re-translation in the error box; a plain `Error` is shown with its English message passed through `t()`.
4. `I18nProvider` renders `null` until `initPromise` resolves (`i18n-provider.tsx#I18nProvider`), so children mount only after that promise settles; tests must `await` rendered text.
5. Custom bundles are merged into a copy of the registered bundle (`lodash-es/merge`), never deep-added, because `en` and `en-US` share one dictionary object and several providers on a page share the instance (`i18n-provider.tsx#I18nProvider`).
6. Language and dictionaries are page-global: two providers with different `translationConfig.language` fight over the same instance; the last `changeLanguage` wins.

## Related

- [App and server settings](./app-settings.md) - resolves `translationConfig`
- [Sisense context providers](./sisense-context.md) - mounts `I18nProvider`
- [Component and hook decorators](./component-decorators.md) - `withDefaultTranslations`, `ErrorBoundary`
- [Formatting and notifications](./formatting-and-notifications.md) - notification texts resolved with `t` and a namespace
- [sdk-data i18n & translatable errors](../sdk-data/translation.md) - same pattern, `'sdkData'`
- [sdk-query-client i18n & translatable errors](../sdk-query-client/translation-and-errors.md) - same pattern, `'sdkQueryClient'`
