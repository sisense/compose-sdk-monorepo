---
type: Module
title: Component and hook decorators
description: The decorator stack every public sdk-ui component is built with (`asSisenseComponent` — context wait, usage and error tracking, error boundary, fallback translations, menu and modal roots), the hook tracking decorator, and the `ErrorBoundary` they share.
resource: packages/sdk-ui/src/infra
tags: [sdk-ui, infra, decorators, tracking, error-handling]
---

## Purpose

`asSisenseComponent(config)(Component)` gives a component the behaviour every Sisense component needs without each one repeating it: wait for the Sisense context, send `sdkComponentInit` / `sdkError` tracking events, catch render errors into an error box or the host's `onError`, and supply translations, a menu root and a modal root when no provider is above. `withHookTracking` does the tracking part for hooks (`sdkHookInit`). Reach for them when adding a public component or hook; never re-implement one layer inline.

## Entry point

| What                                                  | Where                                                                                                                                                                                | API level                                                                                                     |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `asSisenseComponent`, `SisenseComponentConfig`        | `packages/sdk-ui/src/infra/decorators/component-decorators/as-sisense-component.tsx#asSisenseComponent`, `#SisenseComponentConfig`, `#ComponentDecorator`                            | not exported                                                                                                  |
| `withSisenseContextValidation`                        | `infra/decorators/component-decorators/with-sisense-context-validation.tsx#withSisenseContextValidation`                                                                             | not exported                                                                                                  |
| `withTracking` (component)                            | `infra/decorators/component-decorators/with-tracking/with-tracking.tsx#withTracking`, `#TrackingDecoratorConfig`                                                                     | @sisenseInternal (`packages/sdk-ui/src/modules/sisense-internal/public-api/sisense-internal.ts#withTracking`) |
| `ErrorTracker`                                        | `infra/decorators/component-decorators/with-tracking/error-tracker.tsx#ErrorTracker`                                                                                                 | not exported                                                                                                  |
| `useTrackComponentInit`, `TrackingContextProvider`    | `infra/decorators/component-decorators/with-tracking/use-track-component-init.tsx#useTrackComponentInit`, `#TrackingContextProvider`                                                 | not exported                                                                                                  |
| `withErrorBoundary`                                   | `infra/decorators/component-decorators/with-error-boundary.tsx#withErrorBoundary`                                                                                                    | not exported                                                                                                  |
| `withDefaultTranslations`, `withMenu`, `withModal`    | `component-decorators/with-default-translations.tsx#withDefaultTranslations`, `component-decorators/with-menu.tsx#withMenu`, `component-decorators/with-modal.tsx#withModal`         | not exported                                                                                                  |
| `withHookTracking`, `trackHook`, `HookTrackingConfig` | `infra/decorators/hook-decorators/with-tracking.ts#withHookTracking`, `#trackHook`, `#HookTrackingConfig`                                                                            | @internal (`packages/sdk-ui/src/modules/internal/public-api/internal.ts#withHookTracking`, `#trackHook`)      |
| `ErrorBoundary`, `ErrorBoundaryBox`, `useSetError`    | `packages/sdk-ui/src/infra/error-boundary/error-boundary.tsx#ErrorBoundary`, `error-boundary/error-boundary-box.tsx#ErrorBoundaryBox`, `error-boundary/use-set-error.ts#useSetError` | not exported                                                                                                  |

Inside sdk-ui, hooks import `withHookTracking` under the name `withTracking` from `infra/decorators/hook-decorators/index.ts` (e.g. `packages/sdk-ui/src/domains/query-execution/hooks/use-execute-query/use-execute-query.ts#useExecuteQuery`).

## Contract

### `SisenseComponentConfig`

| Field                                              | Effect                                                                                            |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `componentName` (required)                         | `displayName`, tracking `componentName`, `onError` `componentName`                                |
| `shouldSkipSisenseContextWaiting`                  | boolean or `(props) => boolean`; renders at once, with or without a context                       |
| `loadingSkeleton`                                  | variant or `(props) => variant`; shown instead of loading dots while `app` is not ready           |
| `trackingConfig.skip`                              | boolean or `(props) => boolean`; no init or error tracking                                        |
| `trackingConfig.transparent`                       | the component does not suppress its descendants' init events (`ThemeProvider`, `DrilldownWidget`) |
| `customContextErrorMessageKey`                     | replaces `errors.noSisenseContext` when no provider is above                                      |
| `shouldHaveOwnMenuRoot` / `shouldHaveOwnModalRoot` | mount a `MenuProvider` / `ModalProvider` when none is above (`DrilldownWidget` / `Dashboard`)     |

### Application order (`as-sisense-component.tsx#asSisenseComponent`)

`flow(withComponentName, withSisenseContextValidation, withTracking, withErrorBoundary, withDefaultTranslations, withMenu, withModal)` — each wraps the previous, so at render time, outermost first:

```text
ModalRoot → MenuRoot → DefaultTranslations → ErrorBoundaryContainer
  → Tracking (TrackingContextProvider → ErrorTracker) → SisenseContextValidation → Component
```

- `SisenseContextValidation`: skip flag → render; `!isInitialized` → throw `TranslatableError(customContextErrorMessageKey || 'errors.noSisenseContext')`; `!app` → skeleton or `LoadingDotsOverlay` from the `'initial'` loading config; else render (`component-decorators/with-sisense-context-validation.tsx#withSisenseContextValidation`).
- `ErrorBoundaryContainer`: `ErrorBoundary` with `resetKeys={Object.values(props)}`, `showErrorBox` from the context, `onError` = `extendedOnError`, which calls `context.errorBoundary.onError(error, { componentName, componentProps: props })` (`with-error-boundary.tsx#extendedOnError`).
- `DefaultTranslations`: wraps in `I18nProvider` only when `!isInitialized` (`with-default-translations.tsx#withDefaultTranslations`) — see [Translation](./translation.md).
- `MenuRoot` / `ModalRoot`: provider only when the flag is set and the context is empty — see [Menu and modal providers](./menu-and-modal.md).

Because the boundary sits outside validation and tracking, a missing-context error is caught by the component's own boundary and also reaches `ErrorTracker`.

### Tracking events

| Event              | Sent by                                                                                              | Payload                                                                                            |
| ------------------ | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `sdkComponentInit` | `useTrackComponentInit` — once per instance (ref set before the async send), first render with `app` | `packageName`, `packageVersion`, `componentName`, `attributesUsed` (truthy prop names), `authType` |
| `sdkError`         | `ErrorTracker.componentDidCatch`, then rethrows; queued while it holds no client (invariant 7)       | `packageName: 'sdk-ui'`, `packageVersion`, `component`, `error` (message)                          |
| `sdkHookInit`      | `useTrackHook` (via `withHookTracking`) — once per hook instance                                     | `packageName`, `packageVersion`, `hookName`, `attributesUsed` when `selectOptions` is set          |

All three go through `useTracking` → `executeTracking` (`packages/sdk-ui/src/shared/hooks/use-tracking.ts#executeTracking`), which consults `eventRegistry` (`packages/sdk-tracking/src/registry.ts#eventRegistry`): `internal` → `trackProductEvent` POSTs to `api/activities/` (`packages/sdk-tracking/src/tracking.ts#trackProductEvent`); `external` → the host's `onTrackingEvent`. `sdkError` is internal only.

Skipped when: no `app` in the context (both hooks); `trackingConfig.skip`; an ancestor tracked component set `skipNested` (`with-tracking.tsx#skipNested`, `use-track-component-init.tsx#useTrackingContext`) — so a widget's inner chart fires no init event; `tracking.enabled === false` for `sdkError` only.

`HookTrackingConfig`: `packageName` and `packageVersion` are used only as a pair; otherwise `tracking.packageName || 'sdk-ui'` and the sdk-ui version (`hook-decorators/with-tracking.ts#useTrackHook`). `trackHook` is the framework-agnostic variant the Vue `useTracking` composable calls (`packages/sdk-ui-vue/src/composables/use-tracking.ts#useTracking`); it calls `trackProductEvent` directly, bypassing the registry and `onTrackingEvent`.

## Error boundary (`packages/sdk-ui/src/infra/error-boundary`)

- `ErrorBoundary` (class): renders children; on error, the element `onError` returns (custom UI), else `ErrorBoundaryBox`, or `null` when `showErrorBox` is falsy. An `error` prop renders the same way; `shouldRenderChildrenWithProvidedError` keeps children for a prop error only (used by the provider tree, `packages/sdk-ui/src/infra/contexts/sisense-context/sisense-context-tree.tsx#SisenseContextTree`). Changed `resetKeys` (deep `isEqual`, `error-boundary.tsx#hasArrayChanged`) clear a caught error.
- `ErrorBoundaryBox`: icon plus text `t('errorBoxText', { errorMessage })`, the message translated from `AbstractTranslatableError.key` or `Error.message`; text shows on hover unless `app.settings.errorBoundaryConfig.alwaysShowErrorText` (`error-boundary-box.tsx#ErrorBoundaryBox`). Theme colours from `useThemeContext` — see [Theming](./theming.md).
- `useSetError`: returns a setter; the next render throws the stored error so the nearest boundary catches errors from async code (`use-set-error.ts#useSetError`). Callers: `useSyncedData`, `useTableData`, `useDateLimits`.

i18n keys read here (`packages/sdk-ui/src/infra/translation/resources/en.ts`):

```text
errors.noSisenseContext      'Sisense context is not initialized'
errors.componentRenderError  'Unable to render the component'
errorBoxText                 '$t(common:error): {{errorMessage}}'
```

`aria-label="error-box"` marks the box.

## Invariants and traps

1. `ErrorBoundary` copies `onError` in its constructor and never re-reads it (`error-boundary.tsx#ErrorBoundary`): the `componentProps` the host's `onError` receives are the first render's props, and a later `onError` from the context is ignored until the boundary remounts.
2. `resetKeys` is every prop value, compared deeply on each update (`#hasArrayChanged`): any prop change clears the error box, and large props (data arrays) cost a deep compare per update.
3. `withTracking` calls `useTrackComponentInit` after an early return guarded by `skip` (`with-tracking.tsx#withTracking`); a `skip` function whose result changes between renders changes the hook count and breaks React's rules of hooks. Keep `skip` stable per instance.
4. `trackingConfig.enabled: false` stops `sdkError` but not the init events: those are sent with `isDebugMode`, which `trackProductEvent` honours only when `NODE_ENV` is `development` or `test` — matching the TSDoc "In production, tracking is always enabled" (`packages/sdk-ui/src/infra/app/types.ts#trackingConfig`).
5. `withComponentName` assigns `displayName` on the component passed in (mutation; `as-sisense-component.tsx#withComponentName`); decorating one function twice with different names keeps the last.
6. A component with `shouldSkipSisenseContextWaiting` still gets tracking and the boundary, but tracking waits for `app` and `onError` is a no-op outside a provider (default context has no `onError`).
7. `ErrorTracker` reads `app.httpClient` once, in `componentDidMount` (`error-tracker.tsx#ErrorTracker`). It mounts above context validation, so a tracker mounted while the provider was still creating `app` keeps no client: unverified: its caught errors stay queued and no `sdkError` is sent for that instance.

## Related

- [Sisense context providers](./sisense-context.md) - the context every decorator reads (`isInitialized`, `app`, `tracking`, `errorBoundary`)
- [Translation](./translation.md) - `I18nProvider`, `TranslatableError`
- [Menu and modal providers](./menu-and-modal.md) - the roots `withMenu` / `withModal` mount
- [Theming](./theming.md) - `ThemeProvider` is itself an `asSisenseComponent` with `transparent` tracking
- [Widget identity](../sdk-ui-widgets/widget-identity.md) - how a chart's async failure reaches `onError` through `useSetError`
- [ChartWidget](../sdk-ui-widgets/chart-widget.md) - nested-tracking suppression in practice
