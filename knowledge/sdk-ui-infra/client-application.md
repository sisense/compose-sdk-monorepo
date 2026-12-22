---
type: Module
title: Client application
description: How sdk-ui authenticates to a Sisense instance and assembles a `ClientApplication` — HTTP, query and pivot query clients, app settings, notifications — plus the connection-to-authenticator mapping, telemetry headers and the pivot query transport.
resource: packages/sdk-ui/src/infra/app
tags: [sdk-ui, infra, connection, authentication, client]
---

## Purpose

`createClientApplication` turns the connection props of a Sisense context provider into a ready `ClientApplication`, the object every component reads from `SisenseContext.app`. It is the standalone path of `SisenseContextProvider` and the path the Angular and Vue wrappers use; the shared-client path reuses its helpers through [SisenseClient lifecycle](./sisense-client.md). App settings loading (`settings/`) is documented in [App and server settings](./app-settings.md).

## Entry point

| What                             | Where                                                                                                                                                                               |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Factory (@internal)              | `createClientApplication` — `infra/app/client-application.ts#createClientApplication`; `modules/internal/public-api/internal.ts#createClientApplication`                            |
| App type (@internal)             | `ClientApplication` — `infra/app/types.ts#ClientApplication`; `modules/internal/public-api/internal.ts#ClientApplication`                                                           |
| Config type (@public)            | `AppConfig` — `infra/app/types.ts#AppConfig`; `public-api/public.ts#AppConfig` (members carry their own tags: `apiTelemetryHeaders` @sisenseInternal, `notificationsConfig` @alpha) |
| Connection props (not exported)  | `ConnectionParams` — `infra/app/client-application.ts#ConnectionParams`                                                                                                             |
| Authenticator (not exported)     | `createConnectionAuthenticator` — `infra/app/client-application.ts#createConnectionAuthenticator`                                                                                   |
| Pivot base URL (not exported)    | `getBaseUrl`, `getPackageEnv` — `infra/app/client-application.ts#getBaseUrl`, `#getPackageEnv`                                                                                      |
| System settings (not exported)   | `SystemSettings` — `infra/app/types.ts#SystemSettings`; wire shape and mapping `infra/app/helpers.ts#SystemSettingsWire`, `#normalizeSystemSettings`, `#isApiTelemetryEnabled`      |
| Telemetry headers (not exported) | `infra/app/helpers.ts#prepareApiTelemetryHeaders`, `#pickApiTelemetryHeaders`, `#withOverridingHeaders`                                                                             |
| Pivot client (not exported)      | `infra/app/pivot-query-client.ts#createPivotQueryClient`, `#createHttpPivotQueryClient`, `#withPivotQueryHttpClient`, `#warnOnUnknownPivotQueryTransport`                           |
| Pivot client hook (not exported) | `useHttpPivotQueryClient` — `infra/app/use-http-pivot-query-client.ts#useHttpPivotQueryClient`                                                                                      |

## Contract

### Bootstrap sequence (`client-application.ts#createClientApplication`)

1. `createConnectionAuthenticator(connection)` → `{ url, auth }`; throws `TranslatableError('errors.sisenseContextNoAuthentication')` when `url` is undefined or no authenticator applies.
2. `new HttpClient(url, auth, env, {}, { onError })`, where `env = getPackageEnv(packageName)` = `<packageName>-<version>` (sent as the `trc` query param) and `onError` turns `HttpErrorEvent`s into notifications via `asNotificationInput(event, appConfig.notificationsConfig)` — see [Formatting and notifications](./formatting-and-notifications.md).
3. `await httpClient.login()`; `false` (an SSO redirect is in flight) returns a never-resolving promise.
4. `GET api/v1/settings/system` → `normalizeSystemSettings` (wire `displayName` → `displayNameConfig`). If `tracking.apiTelemetry`, the `HttpClient` is rebuilt with telemetry headers.
5. `getAppSettings(appConfig, httpClient, disableFusionPalette, systemSettings)` — see [App and server settings](./app-settings.md).
6. `createPivotQueryClient({ transport, httpClient, auth, webSocketUrl: getBaseUrl(url, settings.user.tenant.name) })`, then `new DimensionalQueryClient(httpClient, pivotQueryClient)`.
7. Returns `{ httpClient, pivotQueryClient, pivotQueryTransport, queryClient, settings, defaultDataSource, queryCache: { clear: clearExecuteQueryCache }, notifications, apiTelemetryEnabled }`.

### Connection → authenticator (`getAuthenticator` in sdk-rest-client, first match wins)

| Connection props      | Authenticator                                                                                  |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| `ssoEnabled: true`    | `SsoAuthenticator` (with `enableSilentPreAuth`, `alternativeSsoHost`, redirect-attempt limits) |
| `token`               | `BearerAuthenticator`                                                                          |
| `wat`                 | `WatAuthenticator`                                                                             |
| `useFusionAuth: true` | `FusionAuthenticator`                                                                          |
| none                  | `null` → `errors.sisenseContextNoAuthentication`                                               |

`ConnectionParams` has no `username`/`password`, so `PasswordAuthenticator` is never chosen from sdk-ui. Message: `'Authentication method is not specified'`.

### Telemetry headers (`helpers.ts#prepareApiTelemetryHeaders`)

```text
x-sisense-sdk: csdk-<packageName>
x-sisense-origin: fusion-ui        (useFusionAuth)
x-sisense-embed: compose-sdk       (otherwise)
```

`appConfig.apiTelemetryHeaders` is filtered to keys starting with `x-sisense-` (case-insensitive, `#API_TELEMETRY_HEADER_PREFIX`) and overrides the defaults by case-insensitive name. Headers are attached only when `api/v1/settings/system` reports `tracking.apiTelemetry`.

### Pivot query transport

`pivotQueryTransport: 'websocket' | 'http'` (@alpha prop, default `'websocket'`). `'http'` builds `new PivotQueryClient(httpClient.url, auth, { transport: createHttpPivotQueryTransport(getHttpClient) })` against the tenant URL; otherwise `new PivotQueryClient(webSocketUrl, auth)` against `getBaseUrl` (tenant path stripped unless tenant is `'system'`). Unknown values log, without the value:

```text
Unknown pivotQueryTransport: expected 'websocket' or 'http'. Pivot tables load their data over a WebSocket.
```

## How it connects

- Callers: `StandaloneSisenseContextProvider` (`infra/contexts/sisense-context/sisense-context-provider.tsx#StandaloneSisenseContextProvider`); Angular `packages/sdk-ui-angular/src/lib/services/sisense-context.service.ts#setConfig` (`packageName: 'sdk-ui-angular'`); Vue `packages/sdk-ui-vue/src/providers/sisense-context-provider/sisense-context-provider.tsx#createClientApplication` (`packageName: 'sdk-ui-vue'`) — both through `@sisense/sdk-ui-preact/internal`.
- `createConnectionAuthenticator`, `getBaseUrl`, `getPackageEnv`, the telemetry helpers and `withPivotQueryHttpClient` are reused by `infra/client/client-bootstrap.ts#bootstrapClient` and `#createClientApplicationFromBootstrap`.
- `RequestHeadersProvider` derives apps with `withOverridingHeaders` and `withPivotQueryHttpClient` — see [Sisense context providers](./sisense-context.md).
- `useHttpPivotQueryClient` keeps one HTTP pivot client per provider across rebuilt apps; callers: `infra/contexts/sisense-context/shared-client-sisense-context-provider.tsx#SharedClientSisenseContextProvider` and `request-headers-provider.tsx#RequestHeadersProvider`. The query-client side is in [DimensionalQueryClient](../sdk-query-client/query-client.md).

## Invariants and traps

1. `normalizeErrors` installs one page-wide `unhandledrejection` listener that logs every rejection reason, the first time any authenticator is created (`client-application.ts#normalizeErrors`).
2. The standalone path creates a new `PivotQueryClient` (and WebSocket) for every app it builds; only the shared-client and request-headers paths keep one across rebuilds, because a pivot table reloads only when its query changes (`use-http-pivot-query-client.ts#useHttpPivotQueryClient`).
3. The HTTP pivot client resolves its `HttpClient` lazily per query; the provider must call `setHttpClient` in a layout effect, or the query throws `The pivot query has no HTTP client to go through.`
4. `queryCache.clear` is the module-level `clearExecuteQueryCache`: clearing it from one app clears every provider's cache in that copy of the package.
5. Telemetry headers depend on a server flag fetched after login, so the first `login()` and `api/v1/settings/system` requests never carry them.

## Related

- [App and server settings](./app-settings.md) - `getAppSettings`, the `settings` field
- [SisenseClient lifecycle](./sisense-client.md) - the shared-client bootstrap that mirrors this sequence
- [Sisense context providers](./sisense-context.md) - where the app is put into context
- [REST API facade](./rest-api.md) - REST calls through `app.httpClient`
- [Formatting and notifications](./formatting-and-notifications.md) - `asNotificationInput`, `notifications`
- [DimensionalQueryClient](../sdk-query-client/query-client.md) - the `queryClient` field and its pivot client
