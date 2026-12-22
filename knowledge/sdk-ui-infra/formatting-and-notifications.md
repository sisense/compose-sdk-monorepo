---
type: Module
title: Formatting and notifications
description: The public value-formatting helpers (formatNumber, formatDate, getDefaultDateFormat, formatDataSet) and the notifications plumbing that turns failed HTTP requests into notification inputs under NotificationsConfig.
resource: packages/sdk-ui/src/infra
tags: [sdk-ui, infra, formatting, notifications]
---

## Purpose

Two small, framework-free folders under `infra`:

- `formatting/` exposes the SDK's own number and date formatting to hosts, so a custom widget or table shows values the way built-in charts do. The helpers are thin facades over the chart and query-execution formatters.
- `notifications/` maps a classified HTTP failure from `HttpClient` to a `NotificationInput` for the notifications center, filtered by the host's `NotificationsConfig`.

## Entry point

| What                                                                                         | Level        | Where                                                                                                                                                       |
| -------------------------------------------------------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `formatNumber(value, config?)`                                                               | @public      | `packages/sdk-ui/src/infra/formatting/format-number.ts#formatNumber`                                                                                        |
| `formatDate(value, format, options?)`, `FormatDateOptions`                                   | @public      | `formatting/format-date.ts#formatDate`, `#FormatDateOptions`                                                                                                |
| `getDefaultDateFormat(granularity?)`                                                         | @public      | `formatting/format-date.ts#getDefaultDateFormat`                                                                                                            |
| `formatDataSet(data, dataOptions, options?)`, `FormatDataSetOptions` (= `FormatDateOptions`) | @public      | `formatting/format-data-set.ts#formatDataSet`, `#FormatDataSetOptions`                                                                                      |
| Public re-export                                                                             | —            | `packages/sdk-ui/src/public-api/public.ts#formatDataSet`                                                                                                    |
| `NotificationsConfig` (`AppConfig.notificationsConfig`)                                      | @alpha       | `packages/sdk-ui/src/infra/notifications/types.ts#NotificationsConfig`; `public-api/alpha.ts#NotificationsConfig`; `infra/app/types.ts#notificationsConfig` |
| `NotificationAction`, `NotificationCategory`, `NotificationText` (from sdk-common)           | @alpha       | `public-api/alpha.ts#NotificationAction`; `packages/sdk-common/src/notifications/types.ts#NotificationCategory`                                             |
| `DEFAULT_NOTIFICATION_CATEGORIES`                                                            | not exported | `notifications/types.ts#DEFAULT_NOTIFICATION_CATEGORIES`                                                                                                    |
| `asNotificationInput(event, config = {})`                                                    | not exported | `notifications/as-notification-input.ts#asNotificationInput`                                                                                                |
| `resolveNotificationText(text, t)`                                                           | not exported | `notifications/resolve-notification-text.ts#resolveNotificationText`                                                                                        |

Angular and Vue re-export the four formatting functions from `@sisense/sdk-ui-preact` (`sdk-ui-angular/src/lib/sdk-ui-core-exports.ts#formatDataSet`, `sdk-ui-vue/src/sdk-ui-core-exports.ts#formatDataSet`).

## Contract

### Formatting delegation

| Function               | Delegates to                                                                                                                                                                                                             | Defaults                                                                                                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `formatNumber`         | `applyFormatPlainText(getCompleteNumberFormatConfig(config), value)` (`domains/visualizations/core/chart-options-processor/translations/number-format-config.ts#applyFormatPlainText`, `#getCompleteNumberFormatConfig`) | Numbers type, auto decimals, thousands separator, K/M/B/T on; `NaN` returns `''`                                                                                      |
| `formatDate`           | `formatDateValue(value, format, locale, dateConfig)` (`domains/query-execution/core/date-formats/apply-date-format.ts#formatDateValue`)                                                                                  | locale `getBaseDateFnsLocale()` = en-US; `defaultDateConfig`: `timeZone: 'UTC'`, fiscal off, week starts Monday (`#defaultDateConfig`); `'N\A'` is returned unchanged |
| `getDefaultDateFormat` | `getDefaultDateMask` (`date-formats/apply-date-format.ts#getDefaultDateMask`)                                                                                                                                            | `'fullDate'` for unknown levels                                                                                                                                       |

`getDefaultDateMask` (verbatim mapping; the keys are `DateLevels` values such as `'Months'`):

```text
Years 'yyyy' | Quarters 'Q yyyy' | Months 'MM/yyyy' | Weeks 'ww yyyy' | Days 'shortDate'
Hours, Minutes, MinutesRoundTo15/30, AggMinutesRoundTo1/15/30, AggHours 'HH:mm' | Seconds 'HH:mm:ss'
default 'fullDate'
```

### `formatDataSet`

1. It collects every value in `dataOptions` that looks like a column: an object with `column`, `type`, `aggregation` or `formula`, whether single or in an array (`formatting/format-data-set.ts#isAnyColumn`, `#collectColumns`). Colour maps, flags and other non-column values are skipped.
2. It keys each column's style by `column.name` (after `splitColumn`) and picks one formatter per `data.columns` entry (`#buildColumnFormatters`). Datetime columns use `dateFormat` if it is set. Text columns always get `String(data)`. Numeric columns use `numberFormatConfig` if it is set. Columns not in `dataOptions` are skipped.
3. It writes the result into `text` (`#applyFormatterToCell`). Primitive cells of a `Data` set become `{ data, text }`. `'N\A'`, `null` and non-finite numbers stay as they are.
4. It returns a new object, or the same reference when no column has a formatter.

### Notifications

```ts
DEFAULT_NOTIFICATION_CATEGORIES = {
  auth: true,
  permission: true,
  network: false,
  server: false,
  general: false,
};
```

`asNotificationInput` (`notifications/as-notification-input.ts#asNotificationInput`) maps `HttpErrorEvent.kind` (`packages/sdk-rest-client/src/http-error-event.ts#HttpErrorEvent`) as follows. Every input has `severity: 'error'`, `title: { key: titleKey }`, `message: { key: messageKey }`, `cause: event.error`, and `action: config.actions.auth` for the `auth` category only.

```text
kind          authType          code                        category    keys (notifications.<...>Title / Message)
unauthorized  sso | fusion      auth.sessionExpired         auth        auth.sessionExpired
unauthorized  other             auth.authenticationFailed   auth        auth.authenticationFailed
forbidden                       permission.forbidden        permission  permission.forbidden
network                         network.unreachable         network     network.unreachable
server                          server.error                server      server.error
client                          general.requestFailed       general     general.requestFailed
```

A category is on when `config.categories?.[category] ?? DEFAULT_NOTIFICATION_CATEGORIES[category]` (`notifications/as-notification-input.ts#isCategoryEnabled`); otherwise the function returns `undefined`. The English strings are under `notifications` in `infra/translation/resources/en.ts#sessionExpiredTitle` and the keys next to it. `resolveNotificationText` passes a string through, and otherwise calls `t(key, { ...params, ns: namespace })` (`notifications/resolve-notification-text.ts#resolveNotificationText`).

## How it connects

- Formatting consumers inside sdk-ui: KPI chart target labels (`kpi-chart/data/data.ts#buildComparison`), filter chip dates (`domains/visualizations/core/query-definition/filter-to-readable-label.ts#formatChipDate`), and the narrative timestamp (`domains/narrative/components/narrative/narrative.tsx#formatNarrativeTimestamp`).
- Notifications producers: both client builders create a center with `createNotificationsCenter()` (`packages/sdk-common/src/notifications/notifications-center.ts#createNotificationsCenter`). They pass `HttpClient` an `onError` that calls `asNotificationInput(event, appConfig?.notificationsConfig)` and then `notifications.notify(input)` (`infra/app/client-application.ts#createClientApplication`, `infra/client/client-bootstrap.ts#createClientApplicationFromBootstrap`). The center is `ClientApplication.notifications`, @internal (`infra/app/types.ts#notifications`); see [Client application](./client-application.md) and [SisenseClient lifecycle](./sisense-client.md).
- `defaultAppConfig.notificationsConfig.categories` is a copy of `DEFAULT_NOTIFICATION_CATEGORIES` (`infra/app/settings/settings.ts#defaultAppConfig`); see [App and server settings](./app-settings.md).
- No production code renders the center yet. `resolveNotificationText` and the center's subscribers are used only by the demo under `src/__demo__/pages/misc/notifications-demo`. The renderer, hook and framework wrappers are still pending in the design doc (`infra/notifications/__dev-docs__/notifications-service-design.md`).

## Invariants and traps

1. The formatters do not read any context. `formatDate` uses en-US and UTC unless the caller passes `locale` and `dateConfig`, whatever the app's language or fiscal settings; the narrative passes its locale explicitly for this reason (`domains/narrative/components/narrative/narrative.tsx#formatNarrativeTimestamp`).
2. `formatDataSet` leaves numeric columns without `numberFormatConfig` untouched (`formatting/format-data-set.ts#buildColumnFormatters`), while `formatNumber` with no config abbreviates. The same value can therefore render as `1500` in one and `1.5K` in the other.
3. `formatDataSet` matches by column name. Two data options with the same `column.name` collide, and the last one wins.
4. `getDefaultDateFormat` is case-sensitive: `'Months'` gives `'MM/yyyy'`, but `'months'` falls through to `'fullDate'`. The TSDoc `@example` in `formatting/format-date.ts#getDefaultDateFormat` shows lowercase input with the `'MM/yyyy'` result, which the code does not produce.
5. `asNotificationInput` is pure and receives the host's raw `appConfig.notificationsConfig`, not the merged app settings. The defaults come only from the `?? DEFAULT_NOTIFICATION_CATEGORIES` fallback (`notifications/as-notification-input.ts#isCategoryEnabled`), so changing the table changes behaviour everywhere.
6. Adding an `HttpErrorKind` in sdk-rest-client requires a `SPECS_BY_KIND` entry, which the `Record<Exclude<HttpErrorEvent['kind'], 'unauthorized'>, …>` type enforces (`#SPECS_BY_KIND`). It also requires `notifications.*` keys in every locale resource; see [Translation](./translation.md).

## Related

- [Client application](./client-application.md) - creates the notifications center and the `onError` hook
- [SisenseClient lifecycle](./sisense-client.md) - the bootstrap path, which wires the same hook
- [App and server settings](./app-settings.md) - `AppConfig.notificationsConfig` and its defaults
- [Translation](./translation.md) - the `notifications.*` keys and `TranslatableError` causes
- [Custom widget](../sdk-ui-widgets/custom-widget.md) - custom-widget data options, one of the inputs `formatDataSet` accepts
- [Query result](../sdk-query-client/query-result.md) - the `QueryResultData` shape that `formatDataSet` rewrites
