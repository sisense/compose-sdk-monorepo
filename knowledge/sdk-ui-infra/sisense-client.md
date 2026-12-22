---
type: Service
title: SisenseClient lifecycle
description: `createSisenseClient` — one host-owned connection to a Sisense instance that authenticates and loads server settings once and is shared by every `SisenseContextProvider` receiving it in its `client` prop, with a suspend/resume status machine and per-copy cache clearing.
resource: packages/sdk-ui/src/infra/client
tags: [sdk-ui, infra, client, connection, lifecycle]
---

## Purpose

A host page with many independently mounted SDK islands (one `SisenseContextProvider` each) uses a `SisenseClient` so the login and the server-settings requests happen once instead of per provider, and so the host can drive sign-in/sign-out across all islands. Each provider still builds its own `ClientApplication` from the shared bootstrap data, keeping its own `appConfig`, headers, notifications and error handling.

## Entry point

| What                                | Where                                                                                                                                                                                                                                                                        |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Factory (@sisenseInternal)          | `createSisenseClient` — `infra/client/create-sisense-client.ts#createSisenseClient`; `modules/sisense-internal/public-api/sisense-internal.ts#createSisenseClient`                                                                                                           |
| Client / options (@sisenseInternal) | `SisenseClient`, `SisenseClientOptions` — `infra/client/types.ts#SisenseClient`, `#SisenseClientOptions`; `sisense-internal.ts#SisenseClientOptions`                                                                                                                         |
| Globals type (@sisenseInternal)     | `GlobalsObject` (argument of `setGlobals`) — `sisense-internal.ts#GlobalsObject`                                                                                                                                                                                             |
| Status, connection (not exported)   | `SisenseClientStatus`, `SisenseClientConnection` — `infra/client/types.ts#SisenseClientStatus`, `#SisenseClientConnection`                                                                                                                                                   |
| Provider-side view (not exported)   | `SisenseClientInternal`, `SisenseClientState`, `isCompatibleSisenseClient` — `create-sisense-client.ts#SisenseClientInternal`, `#SisenseClientState`, `#isCompatibleSisenseClient`                                                                                           |
| Bootstrap (not exported)            | `bootstrapClient`, `ClientBootstrap`, `withGlobals`, `withClientAppConfig`, `createClientApplicationFromBootstrap` — `infra/client/client-bootstrap.ts#bootstrapClient`, `#ClientBootstrap`, `#withGlobals`, `#withClientAppConfig`, `#createClientApplicationFromBootstrap` |
| Caches (not exported)               | `registerClientCache`, `clearClientCaches` — `infra/client/client-caches.ts#registerClientCache`, `#clearClientCaches`                                                                                                                                                       |
| Consumer                            | `SharedClientSisenseContextProvider` — `infra/contexts/sisense-context/shared-client-sisense-context-provider.tsx#SharedClientSisenseContextProvider`                                                                                                                        |

## Contract

### Status machine (`types.ts#SisenseClientStatus`, `create-sisense-client.ts#createSisenseClient`)

```ts
type SisenseClientStatus = 'suspended' | 'idle' | 'loading' | 'ready' | 'error' | 'disposed';
```

| From               | Call / event                                    | To                                                           |
| ------------------ | ----------------------------------------------- | ------------------------------------------------------------ |
| (create)           | `active` (default `true`) / `active: false`     | `idle` / `suspended`                                         |
| `idle`, `error`    | `connect()` (a provider mounts, or sees `idle`) | `loading`                                                    |
| `loading`          | bootstrap resolves                              | `ready` (state carries `bootstrap`)                          |
| `loading`          | network/server failure with `retry` left        | stays `loading`, retries after pause                         |
| `loading`          | other failure, or no retry left                 | `error` (state carries `error`), then `onError(error, kind)` |
| `ready`            | `setGlobals` with same user, settings changed   | `ready` with a new `bootstrap`                               |
| any but `disposed` | `suspend()`                                     | `suspended` (caches cleared)                                 |
| `suspended`        | `resume()`                                      | `idle`                                                       |
| any but `disposed` | `reset()` = `suspend()` + `resume()`            | `idle`                                                       |
| any                | `dispose()`                                     | `disposed` (listeners, clearers, globals dropped)            |

Every `suspend` / `reset` / `dispose` / `connect` bumps a `generation`; results, retries and `onUnauthorized` reports from an older generation are dropped. `onUnauthorized` fires at most once per generation, only for requests that fail with `kind === 'unauthorized'`.

`retry: { count, delay: number | readonly number[] }` — the last delay repeats; invalid values throw:

```text
The retry option of a Sisense client needs a whole count of 0 or more, and a delay of 0 ms or more, or a non-empty list of them
```

### Bootstrap (`client-bootstrap.ts#bootstrapClient`)

Mirrors `createClientApplication` (see [Client application](./client-application.md)): `createConnectionAuthenticator` → `login()` (never settles during an SSO redirect) → `GET api/v1/settings/system` → telemetry `HttpClient` if enabled → `loadServerSettingsSources(..., getGlobals(), stopIfCancelled)` → `buildServerSettings`. It also opens one WebSocket `PivotQueryClient` on `getBaseUrl(url, tenant)`. A cancelled bootstrap throws `The Sisense client no longer waits for this bootstrap`.

### Per provider (`createClientApplicationFromBootstrap`)

New `HttpClient` (own telemetry headers, own notifications, reports unauthorized to the bootstrap), new `DimensionalQueryClient`, `settings = mergeAppSettings(appConfig, serverSettings, systemSettings)`. `appConfig` is `withClientAppConfig(client.appConfig, provider.appConfig)` — deep merge, provider wins, arrays replaced. Pivot: shared WebSocket client, or with `'http'` the provider's `useHttpPivotQueryClient` client.

## How it connects

- **`SisenseContextProvider`'s `client` prop** (`packages/sdk-ui/src/props.tsx#client`, @sisenseInternal) routes to `SharedClientSisenseContextProvider`, which checks `isCompatibleSisenseClient` (same `__PACKAGE_VERSION__`, any copy of the package) and the URL, subscribes via `getState`/`subscribe`, calls `connect`, and registers `clearClientCaches` — see [Sisense context providers](./sisense-context.md). With a client, the provider's authentication props, `disableFusionPalette` and `pivotQueryTransport` are ignored.
- **Versus `createClientApplication`**: the standalone path authenticates per provider; the client path authenticates once per client and per sign-in and builds apps without requests. Both share helpers from `infra/app/client-application.ts` and `infra/app/helpers.ts`.
- **`setGlobals`** lets the host pass its own `api/globals` response: used instead of a request at bootstrap and, for the same user (`user._id`), re-applied via `withGlobals` (re-loads the palette only when its name changed). Server settings: [App and server settings](./app-settings.md).
- **Cache registrants** (`registerClientCache`): `modules/ai/api/chat-api-provider.tsx#registerClientCache` and `modules/ai/custom-ai-context-provider.tsx#registerClientCache`, each clearing its module-level AI `QueryClient`. `clearClientCaches` always clears `clearExecuteQueryCache`, `clearRowCountQueryCache` and the context `queryClient` first.

## Invariants and traps

1. Caches live per copy of the package and are not keyed by user: any new module-level cache holding user data must call `registerClientCache`, or it leaks across a `suspend`/`reset` (`client-caches.ts#registerClientCache`).
2. `clearClientCaches` tries every clearer and rethrows the first error; the client wraps each registered clearer in `try/catch` and logs `Failed to clear the caches of a Sisense client` (`create-sisense-client.ts#clearCaches`).
3. A different user needs `reset()`; `setGlobals` with another `user._id` is held until the next connection. `suspend` drops held globals when they belong to the served user (or when not `ready`), so the host passes them again after it (`create-sisense-client.ts#suspend`).
4. `retry` applies only to `kind` `'network'` or `'server'` failures; an unauthorized failure goes straight to `error`.
5. A provider mounting into `error` retries via `connect()`; the error is shown only by providers mounted when it happened (`shared-client-sisense-context-provider.tsx#isRetriedFailure`).
6. Language and translations are page-wide: set them in the client's `appConfig`, not per provider (`types.ts#SisenseClientOptions`).
7. `setGlobals` with a non-object logs only its type, never the value (`create-sisense-client.ts#setGlobals`).

## Related

- [Sisense context providers](./sisense-context.md) - the provider that consumes the client
- [Client application](./client-application.md) - the standalone bootstrap this mirrors, and the shared helpers
- [App and server settings](./app-settings.md) - `loadServerSettingsSources`, `buildServerSettings`, `mergeAppSettings`, globals
- [DimensionalQueryClient](../sdk-query-client/query-client.md) - built per provider app
