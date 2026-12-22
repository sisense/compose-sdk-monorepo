---
type: Module
title: sdk-ui infra overview
description: Map of the infra layer of @sisense/sdk-ui — the Sisense context and client, app settings, the REST facade, the module and plugin systems, component decorators, theming, menus and modals, translation, formatting and notifications.
resource: packages/sdk-ui/src/infra
tags: [sdk-ui, infra, overview]
---

## Purpose

`packages/sdk-ui/src/infra` is the runtime plumbing every `@sisense/sdk-ui` domain sits on. It
connects to a Sisense instance (`SisenseContextProvider`, `createClientApplication`,
`SisenseClient`), loads and merges settings, owns every non-query REST call (`RestApi`), and
mounts the React providers that components rely on: modules, plugins, theme, i18n, menus,
modals, error boundaries and tracking. Domains (dashboarding, widgets, filters, visualizations)
consume it; infra also imports from domains where it needs them: it registers the built-in `DashboardModule`, `QueryModule` and widget definitions, clears the query cache (`clearExecuteQueryCache` from `domains/query-execution`), and imports helpers and types from widgets, visualizations and query-execution.

Paths below are relative to `packages/sdk-ui/src/infra/` unless they start with `packages/`.

## Module map

| Concept doc                                                       | Source                                                | Covers                                                                                           |
| ----------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [Sisense context providers](./sisense-context.md)                 | `contexts/sisense-context/`                           | `SisenseContextProvider`, the provider tree, shared-client and custom providers, request headers |
| [Client application](./client-application.md)                     | `app/`                                                | `createClientApplication`, authenticator choice, telemetry headers, pivot query client           |
| [SisenseClient lifecycle](./sisense-client.md)                    | `client/`                                             | `createSisenseClient`, status machine, bootstrap, client caches                                  |
| [App and server settings](./app-settings.md)                      | `app/settings/`                                       | `getAppSettings`, merge order, server settings sources, AI feature flags                         |
| [REST API facade](./rest-api.md)                                  | `api/`                                                | `RestApi`, `useRestApi`, DTOs, narrative endpoints                                               |
| [Module system](./module-system.md)                               | `modules/`                                            | `Module`, graph validation, registry, `ModuleProvider`, `CoreModule`                             |
| [Plugin system](./plugin-system.md)                               | `plugins/`                                            | `PluginProvider`, plugin validation, data-slot checks, registry mounts                           |
| [Component and hook decorators](./component-decorators.md)        | `decorators/`, `error-boundary/`                      | `asSisenseComponent` and its decorators, hook tracking, `ErrorBoundary`                          |
| [Theming](./theming.md)                                           | `contexts/theme-provider/`, `themes/`                 | `ThemeProvider`, `useTheme`, theme resolution, legacy design settings                            |
| [Menu and modal providers](./menu-and-modal.md)                   | `contexts/menu-provider/`, `contexts/modal-provider/` | Root and node providers, `useMenu`, `useModal`, menu ids                                         |
| [Translation](./translation.md)                                   | `translation/`                                        | i18next instance, `I18nProvider`, namespaces, `TranslatableError`, locales                       |
| [Formatting and notifications](./formatting-and-notifications.md) | `formatting/`, `notifications/`                       | `formatNumber`, `formatDate`, `formatDataSet`, `NotificationsConfig`                             |

Not documented here:

- `contexts/custom-widgets-provider/` — the legacy `useCustomWidgets` registration path; see
  [Custom widgets](../sdk-ui-widgets/custom-widget.md).
- `contexts/emotion-cache-provider/` — mounts the Emotion cache at the top of the provider tree;
  see [Sisense context providers](./sisense-context.md).
- `contexts/narrative-readiness-context.ts` and `themes/theme.ts` — no importer in the monorepo.

## Public-API levels

Level comes from the entry that re-exports a symbol: `packages/sdk-ui/src/public-api/public.ts`,
`beta.ts`, `alpha.ts`, `packages/sdk-ui/src/modules/internal/public-api/internal.ts` (@internal,
re-exported to the wrappers through `@sisense/sdk-ui-preact/internal`) and
`packages/sdk-ui/src/modules/sisense-internal/public-api/sisense-internal.ts` (@sisenseInternal).

| Level            | Infra exports                                                                                                                                                                                                                        |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| @public          | `SisenseContextProvider`, `AppConfig`, `ThemeProvider`, `useTheme`, `formatNumber`, `formatDate`, `getDefaultDateFormat`, `formatDataSet`, `useCustomWidgets` and its types, `TranslationConfig`                                     |
| @beta            | `Module`, `ModuleRequirement`, `Plugin`, `BasePluginInfo`, `WidgetPlugin` and `CustomVisualization*` types                                                                                                                           |
| @alpha           | `useModuleApiRegistry`, `NotificationsConfig`, `translationNamespace`, `TranslationDictionary`, `ThemeConfig`                                                                                                                        |
| @internal        | `createClientApplication`, `ClientApplication`, `CustomSisenseContextProvider`, `CustomThemeProvider`, `CustomPluginContextProvider`, `getDefaultThemeSettings`, `getThemeSettingsByOid`, hook `withHookTracking`                    |
| @sisenseInternal | `createSisenseClient`, `SisenseClient`, `RequestHeadersProvider`, `AppSettings`, `AiFeatureFlags`, `GlobalsObject`, `DashboardDto`, component `withTracking`, `useThemeContext`, `registerAllTranslations`, `resolvePluginAbilities` |

Everything else in infra — `RestApi`, `ModuleProvider`, `PluginProvider`, `MenuProvider`,
`ModalProvider`, `asSisenseComponent`, `ErrorBoundary`, `I18nProvider` — is on no entry.

## Cross-cutting invariants

1. **One provider tree.** `SisenseContextProvider` renders the same tree with or without a
   shared `client`: Emotion cache, i18n, error boundary, Sisense context, theme, react-query
   client, modules, plugin registry, menu root, modal root
   (`contexts/sisense-context/sisense-context-tree.tsx#SisenseContextTree`). See
   [Sisense context providers](./sisense-context.md).
2. **The framework bridge is a reduced tree.** `CustomSisenseContextProvider`, which Angular and
   Vue mount, passes only an inline `[DashboardModule]` to its `ModuleProvider`, so its registry holds `CoreModule`
   and `DashboardModule` (no `QueryModule`, no host modules), and it mounts no plugin registry
   (`contexts/sisense-context/custom-sisense-context-provider.tsx#CustomSisenseContextProvider`).
   A feature that needs either does not reach the wrappers. See [Module system](./module-system.md).
3. **Modules fail loudly, plugins fail quietly.** A module graph error throws during render and
   reaches the provider's `ErrorBoundary` (`modules/build-module-graph.ts#buildModuleGraph`); a bad
   plugin is skipped with a `console.warn` (`plugins/validate-plugins.ts#getValidPlugins`). See
   [Plugin system](./plugin-system.md).
4. **Identity drives rebuilds.** `modules`, `plugins` and `appConfig` are compared by reference:
   an inline literal rebuilds the module registry, re-validates plugins or re-authenticates on every
   render (`modules/module-provider.tsx#ModuleProvider`,
   `plugins/use-validated-plugins.ts#useValidatedPlugins`). Hoist or memoize them.
5. **Page-wide singletons.** The react-query `queryClient`
   (`contexts/sisense-context/sisense-query-client-provider.tsx#queryClient`) and the i18next
   instance (`translation/initialize-i18n.ts#i18nextInstance`) are shared by every provider on the
   page. A new module-level cache holding user data must call `registerClientCache`
   (`client/client-caches.ts#registerClientCache`) or it survives a client suspend or reset. See
   [SisenseClient lifecycle](./sisense-client.md).
6. **Authenticator choice is ordered.** SSO, then token, then WAT, then Fusion, else
   `errors.sisenseContextNoAuthentication` (`app/client-application.ts#createConnectionAuthenticator`).
   See [Client application](./client-application.md).
7. **Merges replace arrays.** App settings merge defaults < server < derived < host `AppConfig`
   (`app/settings/settings.ts#mergeAppSettings`), and theme settings merge parent < child
   (`contexts/theme-provider/use-theme-settings.ts#mergeThemeSettings`); both replace arrays rather
   than concatenating them. See [App and server settings](./app-settings.md) and
   [Theming](./theming.md).
8. **REST lives in `api/`.** Every non-query Sisense REST path sdk-ui calls is a `RestApi` method
   (`api/rest-api.ts#RestApi`); domain code gets it from `useRestApi()` and never builds URLs. See
   [REST API facade](./rest-api.md).
9. **User-visible errors are `TranslatableError`.** The error box re-translates them by key and
   namespace (`translation/translatable-error.ts#TranslatableError`); a new `en.ts` key needs an
   entry in every locale file, enforced by type-check and the untranslated-values ratchet test.
   See [Translation](./translation.md).
10. **Menus and modals need a root.** The first `MenuProvider` / `ModalProvider` becomes the root
    and nested ones proxy to it (`contexts/menu-provider/menu-provider.tsx#MenuProvider`);
    `useMenu` and `useModal` throw outside a root. See [Menu and modal providers](./menu-and-modal.md).
11. **Decorator order is fixed.** `asSisenseComponent` wraps, outermost first: modal, menu,
    default translations, error boundary, tracking, context validation
    (`decorators/component-decorators/as-sisense-component.tsx#asSisenseComponent`), so a missing
    context is caught by the component's own boundary. See
    [Component and hook decorators](./component-decorators.md).
12. **Formatters read no context.** `formatNumber` / `formatDate` default to en-US and UTC whatever
    the app's language (`formatting/format-date.ts#formatDate`). See
    [Formatting and notifications](./formatting-and-notifications.md).

## Related

- [Dashboard module](../sdk-ui-dashboarding/dashboard-module.md) - the built-in module infra registers
- [Widget definition registry](../sdk-ui-widgets/widget-definitions.md) - what the plugin registry mount feeds
- [DimensionalQueryClient](../sdk-query-client/query-client.md) - the query client `createClientApplication` builds
- [Monorepo architecture](../architecture/overview.md) - the package layering infra sits on
