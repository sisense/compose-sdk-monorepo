---
type: Module
title: App and server settings
description: How sdk-ui loads the Sisense instance's server settings (globals, palette, AI settings), merges them with defaults and the host's AppConfig into AppSettings, and where that object is read.
resource: packages/sdk-ui/src/infra/app/settings
tags: [sdk-ui, infra, settings, server-settings, feature-flags]
---

## Purpose

`AppSettings` is the single settings object every sdk-ui component reads through `useSisenseContext().app.settings`. It is built once per `ClientApplication` from three sources: built-in defaults, server data from the connected Sisense instance (`ServerSettings`), and the host's `appConfig` prop (`AppConfig`). The module splits loading (async, REST) from building and merging (pure), so a shared `SisenseClient` can load server data once and assemble several applications from it.

## Entry point

| What                                     | Where                                                                                                                                                        |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Settings type (@sisenseInternal)         | `AppSettings` — `infra/app/settings/settings.ts#AppSettings`; `modules/sisense-internal/public-api/sisense-internal.ts#AppSettings`                          |
| AI flags type (@sisenseInternal)         | `AiFeatureFlags` — `infra/app/settings/settings.ts#AiFeatureFlags`; `sisense-internal.ts#AiFeatureFlags`                                                     |
| Server slice (not exported)              | `ServerSettings` — `infra/app/settings/settings.ts#ServerSettings`                                                                                           |
| Host-configurable slice                  | `ConfigurableAppSettings = AppConfig` (alias not exported; `AppConfig` is @public, `public-api/public.ts#AppConfig`) — `settings.ts#ConfigurableAppSettings` |
| One-shot load + merge (not exported)     | `getAppSettings(customConfig, httpClient, useDefaultPalette?, systemSettings?)` — `infra/app/settings/settings.ts#getAppSettings`                            |
| Pure merge (not exported)                | `mergeAppSettings(customConfig, serverSettings, systemSettings?)` — `settings.ts#mergeAppSettings`                                                           |
| Load raw sources (not exported)          | `loadServerSettingsSources(httpClient, useDefaultPalette?, knownGlobals?, stopIfCancelled?)` — `settings.ts#loadServerSettingsSources`                       |
| Load + build (not exported)              | `loadServerSettings(httpClient, useDefaultPalette?)` — `settings.ts#loadServerSettings`                                                                      |
| Pure build (not exported)                | `buildServerSettings(sources, url)` — `settings.ts#buildServerSettings`                                                                                      |
| Palette loader (not exported)            | `loadLegacyPalette(globals, httpClient, useDefaultPalette?)` — `settings.ts#loadLegacyPalette` → `infra/themes/theme-loader.ts#getLegacyPalette`             |
| Globals response type (@sisenseInternal) | `GlobalsObject` — `infra/app/settings/types/globals.ts#GlobalsObject`; `sisense-internal.ts#GlobalsObject`                                                   |
| Read hook (@sisenseInternal)             | `useAppSettings()` — `shared/hooks/use-app-settings.ts#useAppSettings`; `sisense-internal.ts#useAppSettings`                                                 |

## Contract

### REST endpoints (verbatim paths)

| Request                           | Sent by                                                                                                                                     | Failure                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `GET api/globals`                 | `settings.ts#loadServerSettingsSources` (skipped when `knownGlobals` is passed)                                                             | empty response → `TranslatableError('errors.serverSettingsNotLoaded')`                  |
| `GET api/palettes/${paletteName}` | `infra/themes/theme-loader.ts#getLegacyPalette` (skipped when `useDefaultPalette`)                                                          | `status: 'error'` body → `TranslatableError('errors.paletteNotFound', { paletteName })` |
| `GET api/v2/settings/ai`          | `settings.ts#loadAiSettings`, with `{ skipErrorNotification: true }`                                                                        | any error → `{ isEnabled: false, isSisenseAiEnabled: false }` (swallowed)               |
| `GET api/v1/settings/system`      | the caller, not this module (`infra/app/client-application.ts#createClientApplication`, `infra/client/client-bootstrap.ts#bootstrapClient`) | passed in as `systemSettings`; only `displayNameConfig` reaches `AppSettings`           |

```text
errors.serverSettingsNotLoaded = 'Failed to load server settings'
errors.paletteNotFound        = "Palette '{{paletteName}}' not found in the connected Sisense environment"
```

### Merge precedence (`settings.ts#mergeAppSettings`)

`merge.withOptions({ mergeArrays: false }, …)` from `ts-deepmerge`, later wins, arrays replaced not concatenated:

1. `defaultAppConfig` (`settings.ts#defaultAppConfig`) — e.g. `translationConfig.language: 'en-US'`, `queryCacheConfig.enabled: false`, `jumpToDashboardConfig.enabled: true`, `chartConfig.tabular.htmlContent.sanitizeContents: true`.
2. `serverSettings` (whole `ServerSettings` object).
3. Derived overrides: `translationConfig.language = serverLanguage`; `locale = getBaseDateFnsLocale(customConfig.translationConfig.language ?? serverLanguage)`; `displayNameConfig = systemSettings?.displayNameConfig`.
4. `customConfig` (the host's `AppConfig`).

So the host's `translationConfig.language` beats the server language, which beats `'en-US'`.

### `ServerSettings` derivation (`settings.ts#buildServerSettings`)

| Field                                                            | Source in `api/globals` (`GlobalsObject`)                                                                                                        |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `serverThemeSettings`                                            | `convertToThemeSettings(designSettings, palette, url)` — see [Theming](./theming.md)                                                             |
| `serverLanguage` / `serverVersion`                               | `language` / `version`                                                                                                                           |
| `serverFeatures: FeatureMap`                                     | `features[]` keyed by `key` (`#mapFeatures`; types in `infra/app/settings/types/features.ts#FeatureMap`)                                         |
| `ai.featureFlags`, `ai.featureModelType`, `ai.quotaNotification` | `serverFeatures.aiAssistant` (`settings.ts#mapAiSettingsSlice`); `featureModelType` defaults to `'customer_byok'` only when `aiAssistant` exists |
| `isManaged`, `aiAssistantAccess`, `pulseAgenticEnabled`          | `props.isManagedService`, `props.aiAssistantAccess`, `props.pulseAgentic.enabled` — each `=== true`                                              |
| `filterWidgetCreateOnSelectionEnabled`                           | `props.filterWidget.enabled === true && props.filterWidget.createOnSelection.enabled === true`                                                   |
| `narrative.isEnabled`                                            | `api/v2/settings/ai` `narration.enabled === true`                                                                                                |
| `narrative.canGenerateNarrativeViaAI`                            | `props.narrationUnified === true` and (unlimited or credit-based entitlement)                                                                    |
| `narrative.hasUserAccess`                                        | `props.aiNarrativeAccess !== false` (only explicit `false` denies)                                                                               |
| `user.tenant.name`                                               | `user.tenant.name`, else `SYSTEM_TENANT_NAME` (`shared/const.ts#SYSTEM_TENANT_NAME`)                                                             |
| `user.permissions.dashboards`, `user.id` … `baseRoleName`        | `user.userAuth.dashboards`, `user._id`, `firstName`, `lastName`, `email`, `baseRoleName`                                                         |
| `fusionDesignSettings` / `fusionBrand.documentationUrl`          | raw `designSettings` / `brand.documentationUrl` (string or `null`)                                                                               |

### `settings/types/` (map only)

`globals.ts` (`GlobalsObject`, the full `api/globals` response) composes `brand.ts` (`Brand`, untyped record), `deployment-props.ts` (`DeploymentProps`, the `props` read above), `ecm-props.ts`, `features.ts` (`Features`, `FeatureMap`, `FeatureByKey`), `globalization.ts`, `user.ts` (`User`) and `role-manifest.ts` (`RoleManifest`, `DashboardUserAuth`, used by `infra/api/types/dashboard-dto.ts#DashboardDto`). Only `GlobalsObject` is re-exported by `types/index.ts`.

## How it connects

- Callers: `createClientApplication` calls `getAppSettings` ([Client application](./client-application.md)); the shared-client path calls `loadServerSettingsSources` + `buildServerSettings` once in `bootstrapClient`, re-runs `buildServerSettings` on newer globals in `client-bootstrap.ts#withGlobals`, and `mergeAppSettings` per provider in `#createClientApplicationFromBootstrap` ([SisenseClient lifecycle](./sisense-client.md)).
- `settings.user.tenant.name` picks the pivot WebSocket base URL (`client-application.ts#createClientApplication`).
- Readers inside sdk-ui go through `useSisenseContext().app?.settings` ([Sisense context](./sisense-context.md)): `translationConfig` → `I18nProvider` ([Translation](./translation.md)), `serverThemeSettings` → `ThemeProvider` (`sisense-context-tree.tsx`), `queryCacheConfig` / `queryLimit` → `use-execute-query.ts`, `jumpToDashboardConfig` → `use-jtd.ts` ([Jump to dashboard](../sdk-ui-dashboarding/jump-to-dashboard.md)), `filterWidgetCreateOnSelectionEnabled` → `use-composed-dashboard.tsx` ([useComposedDashboard](../sdk-ui-dashboarding/composed-dashboard.md)), `narrative.*` + `narrativeConfig` → `domains/narrative/`, `displayNameConfig` → `use-get-data-source-fields.ts`, `ai.featureFlags.aiContextEnabled` → formula editor.
- `aiAssistantAccess` is read by `packages/sdk-assistant/src/fusion-compatibility/use-fusion-gate.ts#useFusionGate`. `isManaged`, `pulseAgenticEnabled`, `fusionDesignSettings`, `fusionBrand` have no reader in this repo; they exist for embedding hosts via `useAppSettings`.

## Invariants and traps

1. `mergeAppSettings` must stay synchronous and pure: the shared client calls it once per provider from cached server data (`client-bootstrap.ts#createClientApplicationFromBootstrap`); a request here would multiply per provider.
2. Every `ServerSettings` boolean derived from `props` uses `=== true` (deny by default) except `narrative.hasUserAccess` (`!== false`), because older servers omit `aiNarrativeAccess`. Keep that asymmetry when adding a flag (`settings.ts#buildServerSettings`).
3. `buildServerSettings` must be deterministic for equal inputs: `withGlobals` compares old and new results with `isEqual` to skip a re-render (`client-bootstrap.ts#withGlobals`).
4. `stopIfCancelled` runs between requests in `loadServerSettingsSources` so a suspended client stops before issuing more calls after sign-out; pass it from any new caller that can be cancelled.
5. `settings.ts#RoleManifest` is a local, narrower copy of `types/role-manifest.ts#RoleManifest`; `ServerSettings.user.permissions` uses the local one. Do not assume they match.
6. New AI flags go into `KnownAiFeatureFlags` (`settings.ts#KnownAiFeatureFlags`) and `#mapAiSettingsSlice`; the index signature on `AiFeatureFlags` only types reads, it does not copy unknown server flags.

## Related

- [Client application](./client-application.md) - calls `getAppSettings`, owns `ClientApplication.settings`
- [SisenseClient lifecycle](./sisense-client.md) - shared bootstrap that loads sources once and merges per provider
- [Sisense context providers](./sisense-context.md) - where `app.settings` is exposed to components
- [Theming](./theming.md) - `serverThemeSettings` and the legacy palette
- [Translation](./translation.md) - `translationConfig` consumer
- [REST API facade](./rest-api.md) - other REST calls; `DashboardDto.userAuth` uses `DashboardUserAuth`
