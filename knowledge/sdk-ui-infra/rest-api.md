---
type: Service
title: REST API facade
description: RestApi, the thin class over the app's HttpClient that owns every Sisense REST path sdk-ui calls for dashboards, widgets, palettes, hierarchies, shared formulas, GeoJSON and exports, plus the standalone narrative and AI-feedback endpoint functions.
resource: packages/sdk-ui/src/infra/api
tags: [sdk-ui, infra, rest, http, narrative]
---

## Purpose

`RestApi` is the one place sdk-ui spells Sisense REST URLs for non-query resources. Domain code (dashboard and widget loading, persistence, drilldown, data browser, Excel export) gets an instance from `useRestApi()` or builds one from `app.httpClient`, and never formats a path itself. Narrative AI calls live beside it as plain functions taking an `HttpClient`.

## Entry point

| What                                    | Where                                                                                                                                                                                                               |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Class (not exported)                    | `RestApi` — `packages/sdk-ui/src/infra/api/rest-api.ts#RestApi`                                                                                                                                                     |
| Hook (not exported)                     | `useRestApi()` → `{ restApi, isReady }` — `rest-api.ts#useRestApi`                                                                                                                                                  |
| Not-ready error (not exported)          | `RestApiNotReadyError` — `rest-api.ts#RestApiNotReadyError`                                                                                                                                                         |
| Widget PATCH body (not exported)        | `PatchWidgetInDashboardBody`, `WidgetDashboardScrollerLocationPatch` — `rest-api.ts#PatchWidgetInDashboardBody`                                                                                                     |
| Dashboard DTO (@sisenseInternal)        | `DashboardDto` — `infra/api/types/dashboard-dto.ts#DashboardDto`; `modules/sisense-internal/public-api/sisense-internal.ts#DashboardDto`                                                                            |
| Other DTOs (not exported)               | `LayoutDto`, `FilterDto`, `CascadingFilterDto`, `DashboardStyleDto`, `DashboardSettings`, `isCascadingFilterDto` — `infra/api/types/dashboard-dto.ts`; `PaletteDto` — `infra/api/types/palette-dto.ts#PaletteDto`   |
| Widget-level DTOs                       | `WidgetDto`, `HierarchyDto`, `SharedFormulaDto` are imported from `domains/widgets/components/widget-by-id/types.ts` (see [WidgetById](../sdk-ui-widgets/widget-by-id.md))                                          |
| Widget narrative (not exported)         | `getNarrative(httpClient, request, options?)` — `infra/api/narrative/narrative-endpoints.ts#getNarrative`                                                                                                           |
| Narrative options (`ai` entry)          | `GetNarrativeOptions` — `narrative-endpoints.ts#GetNarrativeOptions` (TSDoc `@internal`), re-exported by `modules/ai/index.ts#GetNarrativeOptions`                                                                  |
| Narrative request (@public, `ai` entry) | `GetNlgInsightsRequest` (= `NarrativeRequest`) — `infra/api/narrative/narrative-api-types.ts#GetNlgInsightsRequest`, via `modules/ai/api/types.ts`                                                                  |
| Dashboard narrative (not exported)      | `getDashboardNarrative`, `getDashboardNarrativeByDashboardId`, `isDashboardNarrativeCacheMiss`, `isRetryableDashboardNarrativeError` — `infra/api/narrative/dashboard-narrative-endpoints.ts#getDashboardNarrative` |
| AI feedback (not exported)              | `sendAiFeedback(httpClient, request)` — `infra/api/narrative/send-ai-feedback.ts#sendAiFeedback`                                                                                                                    |

## Contract

### `RestApi` methods (verbatim URL templates, `rest-api.ts`)

Every `sharedMode` / `adminAccess` flag is sent as `=true` and only when truthy.

| Method                                                                            | HTTP   | Path                                                                                                                                | On failure                                                       |
| --------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `getDashboards({ searchByTitle, fields, expand })`                                | GET    | `` `api/v1/dashboards?${queryParams}` `` (`name`, `fields`, `expand`)                                                               | rejects as-is; empty body → `[]`                                 |
| `getDashboard(oid, { fields, expand, sharedMode, adminAccess })`                  | GET    | `` `api/v1/dashboards/${dashboardOid}?${queryParams}` ``                                                                            | `errors.dashboardInvalidIdentifier`                              |
| `getDashboardLegacy(oid, { adminAccess, skipErrorNotification })`                 | GET    | `` `api/dashboards/${dashboardOid}?${queryParams}` ``                                                                               | `errors.dashboardInvalidIdentifier`                              |
| `getDashboardWidgets(oid, sharedMode?)`                                           | GET    | `` `api/v1/dashboards/${dashboardOid}/widgets?${queryParams}` ``                                                                    | `errors.dashboardWidgetsInvalidIdentifiers`                      |
| `getWidget(widgetOid, dashboardOid, sharedMode?)`                                 | GET    | `` `api/v1/dashboards/${dashboardOid}/widgets/${widgetOid}?${queryParams}` ``                                                       | `errors.widgetByIdInvalidIdentifier`                             |
| `getCountriesGeoJson()` / `getUsaStatesGeoJson()`                                 | GET    | `api/v1/geo/geojson/world` / `api/v1/geo/geojson/usa`                                                                               | rejects as-is                                                    |
| `getPalettes()`                                                                   | GET    | `api/palettes`                                                                                                                      | rejects as-is                                                    |
| `getHierarchies({ dataSource, dimension, ids, alwaysIncluded })`                  | GET    | `` `api/elasticubes/hierarchies?${queryParams}` `` (`elasticube`, `table`, `column`, `dateLevel`, `alwaysIncluded`, `ids`)          | no data source → throws `errors.missingDataSource` synchronously |
| `patchDashboard(oid, partialDto, sharedMode?)`                                    | PATCH  | `` `api/v1/dashboards/${dashboardOid}?${queryParams}` ``                                                                            | rejects as-is                                                    |
| `addWidgetToDashboard(oid, widgetDto, sharedMode?)`                               | POST   | `` `api/v1/dashboards/${dashboardOid}/widgets?${queryParams}` ``                                                                    | rejects as-is                                                    |
| `deleteWidgetFromDashboard(oid, widgetOid, sharedMode?)`                          | DELETE | `` `api/v1/dashboards/${dashboardOid}/widgets/${widgetOid}?${queryParams}` ``                                                       | rejects as-is                                                    |
| `patchWidgetInDashboard(oid, widgetOid, patch, sharedMode?)`                      | PATCH  | same widget path, v1                                                                                                                | rejects as-is                                                    |
| `updateWidgetInDashboardLegacy(oid, widgetOid, { metadata, style }, sharedMode?)` | PUT    | `` `api/dashboards/${dashboardOid}/widgets/${widgetOid}?${queryParams}` ``                                                          | rejects as-is                                                    |
| `getSharedFormula(id, { skipErrorNotification })`                                 | GET    | `` `api/v1/formulas/${sharedFormulaId}?flat=true` ``                                                                                | rejects as-is                                                    |
| `getSharedFormulas(ids, { skipUnavailable })`                                     | GET ×n | as above, one per id; result keyed by `oid`                                                                                         | `skipUnavailable`: `console.warn` and drop the formula           |
| `getDataSourceFields(ds, opts)` / `getDataSourceList()`                           | —      | delegated to `QueryApiDispatcher` ([query API dispatcher](../sdk-query-client/query-api-dispatcher.md)); `count` defaults to `9999` | dispatcher's errors                                              |
| `exportJaqlToXlsx(body)`                                                          | POST   | `api/v1/export/jaql/xlsx`, `returnBlob: true`                                                                                       | rejects as-is                                                    |

Constructor: `new RestApi(httpClient, defaultDataSource?)`; a missing client throws `TranslatableError('errors.httpClientNotFound')` (`rest-api.ts#RestApi`). `RestApiNotReadyError` carries `errors.restApiNotReady`.

```text
errors.httpClientNotFound = 'HttpClient not found.'
errors.restApiNotReady    = 'Rest API is not initialized'
```

### Narrative endpoints (verbatim, `infra/api/narrative/`)

```ts
NARRATIVE_BY_CSDK = 'ComposeSDK'; // narrative-constants.ts
UNIFIED_NARRATIVE_ENDPOINT = 'api/v2/ai/narrative'; // narrative-endpoints.ts
LEGACY_NARRATIVE_ENDPOINT = 'api/v2/ai/nlg/queryResult';
DASHBOARD_NARRATIVE_QUERIES_ENDPOINT = 'api/v2/ai/narrative/queries'; // dashboard-narrative-endpoints.ts
DASHBOARD_NARRATIVE_DASHBOARDS_ENDPOINT = 'api/v2/ai/narrative/dashboards'; // + `/${encodeURIComponent(dashboardId)}`
DASHBOARD_NARRATIVE_MAX_QUERIES = 50;
FEEDBACK_ENDPOINT = 'api/v2/ai/feedback'; // send-ai-feedback.ts, not exported
```

- `getNarrative`: with `canGenerateNarrativeViaAI` (from `app.settings.narrative`, see [App and server settings](./app-settings.md)) POSTs the unified endpoint and falls back to legacy when the error `status === '404'`; without it POSTs legacy directly. With `fallbackRequestOn400`, a `status === '400'` retries once with that payload. Every request's `jaql.by` is set to `'ComposeSDK'` (`narrative-endpoints.ts#withNarrativeRequestBy`).
- `getDashboardNarrative` POSTs `{ queries, cacheOnly?, tracking? }`, each query's `jaql.by = 'ComposeSDK'`. `getDashboardNarrativeByDashboardId` POSTs `{ cacheOnly?, tracking? }` with query params `sharedMode=true`, `adminAccess=true` (only when true) and `includeFilters=false` (only when false).
- Wire response `DashboardNarrativeResponseDto` (`dashboard-narrative-endpoints.ts#DashboardNarrativeResponseDto`): `overview`, `insights[]`, `density: 'low' | 'standard' | 'none'`, `sourceType`, `sourceId`, `model`, `usage`, `traceId`, `generatedAt?`, `excludedWidgetIds`, `cached?`. A cache-only miss has `overview === ''` (`#isDashboardNarrativeCacheMiss`); only `status` 500–599 is retryable (`#isRetryableDashboardNarrativeError`).
- `sendAiFeedback` POSTs `SendAiFeedbackRequest` `{ type, data, sourceId, rating: -1 | 1 }` (`narrative-api-types.ts#SendAiFeedbackRequest`).

## How it connects

- `useRestApi` memoizes `new RestApi(app.httpClient, app.defaultDataSource)` on `app` from [Sisense context](./sisense-context.md); `restApi` is `undefined` and `isReady` false until the app exists.
- Readers: dashboard loading (`get-dashboard-model.ts`, `get-dashboard-models.ts`, shared formulas in `translate-dashboard-utils.ts`) — see [Dashboard model](../sdk-ui-dashboarding/dashboard-model.md); widget loading (`use-fetch-widget-dto-model.ts`, `get-widget-model.ts`) — see [WidgetById](../sdk-ui-widgets/widget-by-id.md); drilldown hierarchies; areamap GeoJSON (`use-geo-json.ts`); `use-get-data-source-fields.ts`; `use-execute-excel-query.ts`.
- Writers: only the persist middleware (`persist-dashboard-model-middleware.ts`) and the scroller save (`use-scroller-location-save.ts`) — see [Dashboard model reducer](../sdk-ui-dashboarding/dashboard-model-reducer.md). `use-dashboard-persistence.ts` throws `RestApiNotReadyError` when asked to persist before the app is ready.
- Narrative callers: `domains/narrative/core/get-narrative-from-dashboard.ts` (dashboard routes), `modules/ai/use-get-nlg-insights.ts` and `modules/ai/api/chat-rest-api.ts` (`getNarrative`), `domains/narrative/components/widget-narrative-interactive.tsx` (`sendAiFeedback`).
- HTTP, auth, error notifications and `TranslatableError` status mapping come from `HttpClient` in `@sisense/sdk-rest-client`, built by [Client application](./client-application.md).

## Invariants and traps

1. Endpoint paths are relative (no leading `/`); `HttpClient` prefixes the instance URL. Keep new paths in this folder so a server-side route change is a one-file edit.
2. `getDashboard`, `getDashboardLegacy`, `getDashboardWidgets` and `getWidget` replace every rejection with a generic `TranslatableError`, because the server may answer 422 with no message; the original status is lost, so callers cannot branch on 403 vs 404 there.
3. `getDashboards` issues one extra `getDashboard(oid, { fields: ['datasource'] })` per dashboard missing `datasource` (a WAT-auth gap), so the list call is N+1 under WAT (`rest-api.ts#getDashboards`).
4. `getHierarchies` filters by `ids` client-side when `alwaysIncluded` is undefined, because the server ignores `ids` in that case (`rest-api.ts#getHierarchies`).
5. `PatchWidgetInDashboardBody` types only `title` and the scroller `options`, yet the persist middleware sends more fields; it compiles because `Partial<Pick<WidgetDto, 'title'>>` is a weak type. Extend the type when adding a field (recorded also in [Dashboard model reducer](../sdk-ui-dashboarding/dashboard-model-reducer.md)).
6. Narrative requests must carry `jaql.by = 'ComposeSDK'`: the server answers JAQL with trend or forecast without it with a 400 (`narrative-endpoints.ts#withNarrativeRequestBy`).
7. Error status checks compare strings (`'404'`, `'400'`, `Number(status)` for 5xx) because `@sisense/sdk-rest-client` puts the status on errors as a string.

## Related

- [App and server settings](./app-settings.md) - `narrative.canGenerateNarrativeViaAI`; `DashboardUserAuth` type of `DashboardDto.userAuth`
- [Client application](./client-application.md) - builds the `HttpClient` RestApi wraps
- [Dashboard model](../sdk-ui-dashboarding/dashboard-model.md) - main read path
- [Dashboard model reducer](../sdk-ui-dashboarding/dashboard-model-reducer.md) - the persistence writer
- [WidgetById](../sdk-ui-widgets/widget-by-id.md) - widget fetch and scroller PATCH; owner of `WidgetDto`
- [Widget model](../sdk-ui-widgets/widget-model.md) - `getWidget` + shared formulas
- [Query API dispatcher](../sdk-query-client/query-api-dispatcher.md) - backs `getDataSourceFields` / `getDataSourceList`
