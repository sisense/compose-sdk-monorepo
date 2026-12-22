---
type: Component
title: Sisense context providers
description: The providers that put a `ClientApplication` and its tracking and error settings into `SisenseContext` — `SisenseContextProvider` (standalone or through a shared client), the common `SisenseContextTree`, the framework-wrapper bridge `CustomSisenseContextProvider`, `RequestHeadersProvider`, and the page-wide TanStack query client.
resource: packages/sdk-ui/src/infra/contexts/sisense-context
tags: [sdk-ui, infra, context, provider, connection]
---

## Purpose

Every Compose SDK component and hook reads its connection from `SisenseContext`: the `ClientApplication` (HTTP, query and pivot clients, app settings, notifications) plus tracking and error-boundary settings. `SisenseContextProvider` is the one public way to fill it; the other providers here are the bridge for the Angular/Vue wrappers, a subtree-scoped header decorator, and the shared react-query client every provider mounts.

## Entry point

| What                                  | Where                                                                                                                                                                                                                                                    |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Provider (@public)                    | `SisenseContextProvider` — `sisense-context/sisense-context-provider.tsx#SisenseContextProvider`; `public-api/public.ts#SisenseContextProvider`                                                                                                          |
| Props (@public)                       | `SisenseContextProviderProps` — `packages/sdk-ui/src/props.tsx#SisenseContextProviderProps`; `client` is @sisenseInternal (`#client`), `pivotQueryTransport` is @alpha (`#pivotQueryTransport`)                                                          |
| Standalone path (not exported)        | `StandaloneSisenseContextProvider` — `sisense-context/sisense-context-provider.tsx#StandaloneSisenseContextProvider`                                                                                                                                     |
| Shared-client path (not exported)     | `SharedClientSisenseContextProvider` — `sisense-context/shared-client-sisense-context-provider.tsx#SharedClientSisenseContextProvider`                                                                                                                   |
| Common tree (not exported)            | `SisenseContextTree` — `sisense-context/sisense-context-tree.tsx#SisenseContextTree`                                                                                                                                                                     |
| Wrapper bridge (@internal)            | `CustomSisenseContextProvider`, `CustomSisenseContext`, `CustomSisenseContextProviderProps` — `sisense-context/custom-sisense-context-provider.tsx#CustomSisenseContextProvider`; `modules/internal/public-api/internal.ts#CustomSisenseContextProvider` |
| Header decorator (@sisenseInternal)   | `RequestHeadersProvider`, `RequestHeadersProviderProps` — `sisense-context/request-headers-provider.tsx#RequestHeadersProvider`; `modules/sisense-internal/public-api/sisense-internal.ts#RequestHeadersProvider`                                        |
| Context, payload, hook (not exported) | `SisenseContext`, `SisenseContextPayload`, `useSisenseContext` — `sisense-context/sisense-context.ts#SisenseContext`, `#SisenseContextPayload`, `#useSisenseContext`                                                                                     |
| react-query client (not exported)     | `queryClient`, `SisenseQueryClientProvider` — `sisense-context/sisense-query-client-provider.tsx#queryClient`, `#SisenseQueryClientProvider`                                                                                                             |

## Contract

`SisenseContextProvider` branches once on `props.client`: with a client it renders `SharedClientSisenseContextProvider`, without one `StandaloneSisenseContextProvider` (`sisense-context-provider.tsx#SisenseContextProvider`). Both end in `SisenseContextTree`, which mounts, outermost first:

```text
EmotionCacheProvider
  I18nProvider (userLanguage, customTranslations from app.settings.translationConfig)
    ErrorBoundary (showErrorBox = showRuntimeErrors, error, onError, isContainerComponent)
      SisenseContext.Provider ({ isInitialized: true, app, loadingIndicatorConfig, tracking, errorBoundary })
        ThemeProvider (skipTracking, theme = app.settings.serverThemeSettings)
          SisenseQueryClientProvider
            ModuleProvider (modules = [DashboardModule, QueryModule, ...modules])
              PluginRegistryMount (plugins ?? EMPTY_PLUGINS)
                MenuProvider
                  ModalProvider
                    children
```

Default context value outside any provider (`sisense-context.ts#SisenseContext`): `isInitialized: false`, `tracking: { enabled: true, packageName: 'sdk-ui' }`, `errorBoundary: { showErrorBox: true }`, no `app`. `StandaloneSisenseContextProvider` and `SharedClientSisenseContextProvider` set `tracking.packageName: 'sdk-ui'` and `tracking.enabled` from `appConfig.trackingConfig.enabled ?? true`; `CustomSisenseContextProvider` sets no tracking and uses the context it is given.

Shared-client errors are `TranslatableError` keys (English text from `infra/translation/resources/en.ts`):

```text
errors.sisenseClient.urlMismatch   'The url prop ({{- url}}) does not match the URL of the Sisense client ({{- clientUrl}})'
errors.sisenseClient.incompatible  'Sisense client was created by Compose SDK {{clientVersion}}, but the provider runs {{version}}'
errors.sisenseClient.disposed      'Sisense client is disposed'
```

`RequestHeadersProvider` keeps only keys starting with `x-sisense-` (case-insensitive, `infra/app/helpers.ts#pickApiTelemetryHeaders`) and applies them only when `app.apiTelemetryEnabled`; otherwise the children get the parent context object unchanged (`request-headers-provider.tsx#RequestHeadersProvider`).

The module-level react-query client (`sisense-query-client-provider.tsx#queryClient`):

```ts
new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, refetchOnMount: false } },
});
```

## How it connects

- **Standalone path**: an effect calls `createClientApplication` with the connection props and `pivotQueryTransport`, stores the app in state, and ignores a result superseded by newer props; a rejection goes to `onError`, `console.error`, and into the tree's `ErrorBoundary` (`sisense-context-provider.tsx#StandaloneSisenseContextProvider`). It waits without error while `isAuthTokenPending(token, wat)` (sdk-rest-client). See [Client application](./client-application.md).
- **Shared-client path**: subscribes to the client with `useSyncExternalStore` (the shim, for React 17), calls `client.connect()` on mount and again when status returns to `idle`, registers `clearClientCaches` with the client, and builds its own app with `createClientApplicationFromBootstrap` from `withClientAppConfig(client.appConfig, appConfig)` — no requests of its own (`shared-client-sisense-context-provider.tsx#SharedClientSisenseContextProvider`). See [SisenseClient lifecycle](./sisense-client.md).
- **Angular / Vue**: their own `SisenseContextProvider` service/component calls `createClientApplication` (`packageName: 'sdk-ui-angular'` / `'sdk-ui-vue'`) and pushes `{ context }` or `{ error }` into `CustomSisenseContextProvider` through a context connector, imported from `@sisense/sdk-ui-preact/internal` (`packages/sdk-ui-angular/src/lib/component-wrapper-helpers/context-connectors.ts#createSisenseContextConnector`, `packages/sdk-ui-vue/src/helpers/context-connectors/sisense-context-connector.ts#createSisenseContextConnector`).
- **Readers**: about 90 call sites use `useSisenseContext()`; component decorators gate on `isInitialized` and `app` (`infra/decorators/component-decorators/with-sisense-context-validation.tsx#withSisenseContextValidation`) — see [Component and hook decorators](./component-decorators.md). `useHttpClient` / `useAppSettings` read `app` — see [App and server settings](./app-settings.md) and [REST API facade](./rest-api.md).
- **Cache clearing**: `infra/client/client-caches.ts#clearClientCaches` imports `queryClient` and clears it on client suspend/reset.

## Invariants and traps

1. `CustomSisenseContextProvider` is not `SisenseContextTree`: it passes only `[DashboardModule]` to `ModuleProvider`, so the registry holds `CoreModule` and `DashboardModule` (no `QueryModule`, no user `modules`), mounts no `PluginRegistryMount`, and passes the array inline, so `ModuleProvider` rebuilds the registry on every render of the bridge (`custom-sisense-context-provider.tsx#CustomSisenseContextProvider`). Plugins reach wrappers through a separate connector — see [Plugin system](./plugin-system.md).
2. Without `context`, `CustomSisenseContextProvider` renders only emotion, i18n, `ErrorBoundary` and `ThemeProvider` — no `SisenseContext` of its own, so children inherit an ancestor's `SisenseContext` if there is one and otherwise see the default, `isInitialized: false`.
3. `queryClient` is one per copy of the package, shared by every provider on the page and keyed without the connection; it is cleared only through `clearClientCaches`. Two standalone providers for different users on one page share its cache.
4. Switching a provider between `client` and no `client` swaps the component type, so the whole subtree remounts (`props.tsx#client`).
5. A shared-client provider whose `url` does not normalize to `client.url` renders the `urlMismatch` error and never subscribes, "so it does not render with the client's user" (`shared-client-sisense-context-provider.tsx#getUrlError`). A provider that mounts into a client already in `error` hides that error and retries (`#isRetriedFailure`).
6. `RequestHeadersProvider` must sit above every other SDK provider its subtree uses: providers above it captured the parent `HttpClient`. It derives a new `DimensionalQueryClient`, so calculated-dimension lookups repeat under it; a WebSocket pivot client does not carry the headers (`request-headers-provider.tsx#withRequestHeaders`).
7. `appConfig` is an effect dependency of the standalone path by reference: an inline object literal re-authenticates and rebuilds the app on every render.
8. `narrative-readiness-context.ts` in the parent folder is unrelated: a dashboard-scoped signal for widget narratives, not part of the Sisense context.

## Related

- [Client application](./client-application.md) - what the standalone path and the Angular/Vue wrappers create
- [SisenseClient lifecycle](./sisense-client.md) - the `client` prop and the bootstrap the shared-client path renders from
- [Module system](./module-system.md) - `ModuleProvider` and the built-in modules the tree registers
- [Plugin system](./plugin-system.md) - `PluginRegistryMount` in the tree
- [Theming](./theming.md), [Translation](./translation.md), [Menu and modal providers](./menu-and-modal.md) - the other providers the tree mounts
- [Dashboard module](../sdk-ui-dashboarding/dashboard-module.md) - auto-registered by the tree
- [Widget definitions](../sdk-ui-widgets/widget-definitions.md) - the registry `PluginRegistryMount` provides
