---
type: Component
title: Widget, CommonWidget and change events
description: The Widget facade that dispatches a WidgetProps union member to its widget component, the per-type config types, the onChange event union the widgets emit (every family except text), and the reducer that turns an event into a props delta.
resource: packages/sdk-ui/src/domains/widgets
tags: [sdk-ui, widgets, component, events]
---

## Purpose

`Widget` renders any member of the `WidgetProps` union by `widgetType`; dashboards and `WidgetById`
render every widget through it. Widgets report state changes as typed `onChange` events, and
`widgetChangeEventToDelta` reduces an event to the `Partial<WidgetProps>` a host merges back.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/widgets/`; `public-api/`, `modules/` and
`infra/` paths are relative to `packages/sdk-ui/src/`, and `dashboarding/` is
`packages/sdk-ui/src/domains/dashboarding/`.

| What        | Where                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component   | `Widget` (@public, `public-api/public.ts:124`) — `components/widget/widget.tsx:28`                                                                                                                                                                                                                                                                                                                                                                                               |
| Component   | `CommonWidget` (@internal, `modules/internal/public-api/internal.ts:43`) — `components/common-widget/common-widget.tsx:51`                                                                                                                                                                                                                                                                                                                                                       |
| Dispatch    | `FamilyHost<T>` `:14`, `ChartFamilyHost` `:25`, `FAMILY_HOSTS` `:33-40` — `components/common-widget/common-widget.tsx` (none exported from the package)                                                                                                                                                                                                                                                                                                                          |
| Fallback    | `UnsupportedWidgetBox` — `shared/unsupported-widget-box.tsx:27` (not exported from the package)                                                                                                                                                                                                                                                                                                                                                                                  |
| Props       | `WidgetProps` `:56`, `WidgetType` `:25`, `WithCommonWidgetProps` `:33` (all @public) — `components/widget/types.ts`                                                                                                                                                                                                                                                                                                                                                              |
| Props       | `CommonWidgetProps` (@internal) = `DistributiveOmit<WidgetProps, 'id'>` — `components/common-widget/types.ts:10`                                                                                                                                                                                                                                                                                                                                                                 |
| Config      | `ChartWidgetConfig` `:10`, `PivotTableWidgetConfig` `:82`, `CustomWidgetConfig` `:89`, `TextWidgetConfig` `:96`, `WidgetConfig` `:121` (@public); `FilterWidgetConfig` `:103`, `NarrativeWidgetConfig` `:110` (@beta) — `components/widget/widget-config.ts`                                                                                                                                                                                                                     |
| Events      | `WidgetChangeEvent` `:169` and its members — `change-events.ts` (not exported from the package)                                                                                                                                                                                                                                                                                                                                                                                  |
| Reducer     | `widgetChangeEventToDelta(event, currentWidget)` — `event-to-delta.ts:56` (not exported from the package)                                                                                                                                                                                                                                                                                                                                                                        |
| Type guards | Used by `widgetChangeEventToDelta` and other consumers, not by `CommonWidget` dispatch: `isChartWidgetProps` `:505`, `isPivotTableWidgetProps` `:466`, `isCustomWidgetProps` `:480`, `isFilterWidgetProps` `:492`, `isTextWidgetProps` `:441`, `isNarrativeWidgetProps` `:452` — `components/widget-by-id/utils.ts`. Levels: chart, pivot, custom @sisenseInternal (`sisense-internal.ts:154-156`); text, custom @internal (`internal.ts:91-92`); filter, narrative not exported |
| Constant    | `DEFAULT_WIDGET_HEADER_HEIGHT = 32` — `constants.ts:1` (not exported from the package)                                                                                                                                                                                                                                                                                                                                                                                           |

## Contract

### `WidgetProps` and dispatch

```ts
type WidgetProps =
  | WithCommonWidgetProps<ChartWidgetProps, 'chart'>
  | WithCommonWidgetProps<PivotTableWidgetProps, 'pivot'>
  | WithCommonWidgetProps<TextWidgetProps, 'text'>
  | WithCommonWidgetProps<CustomWidgetProps, 'custom'>
  | WithCommonWidgetProps<FilterWidgetProps, 'filter'>
  | WithCommonWidgetProps<NarrativeWidgetProps, 'narrative'>;
```

`WithCommonWidgetProps` adds `readonly id: string`, `widgetType`, and the @internal
`onBeforeMenuOpen` (`types.ts:38-48`).

`CommonWidget` dispatches through `FAMILY_HOSTS`, a `{ [T in WidgetType]: FamilyHost<T> }` table
holding one host per family (`common-widget.tsx:33-40`). It takes the host under
`widgetProps.widgetType` and spreads the props into it (`:56-68`).

| `widgetType` | Host (`common-widget.tsx`)                                                                | Doc                                         |
| ------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------- |
| `chart`      | `ChartFamilyHost` `:34` — `ChartWidget` with `highlightSelectionDisabled={true}` `:25-27` | [ChartWidget](./chart-widget.md)            |
| `pivot`      | `PivotTableWidget` `:35`                                                                  | [PivotTableWidget](./pivot-table-widget.md) |
| `custom`     | `CustomWidget` `:36`                                                                      | [CustomWidget](./custom-widget.md)          |
| `text`       | `TextWidget` `:37`                                                                        | family table below                          |
| `filter`     | `FilterWidget` `:38`                                                                      | [FilterWidget](./filter-widget.md)          |
| `narrative`  | `NarrativeWidget` `:39`                                                                   | family table below                          |

The lookup goes through `Object.prototype.hasOwnProperty.call` (`:57`), so an untyped caller
passing an inherited member name such as `toString` selects no host. With no host, `CommonWidget`
renders `UnsupportedWidgetBox` with the widget type in the message
(`shared/unsupported-widget-box.tsx:27`, `common-widget.tsx:67`) — without widget chrome, in place
of the whole widget. Hosts are per family, not per widget type: a new chart type or custom widget
type needs no entry.

`Widget` only adds `key={widgetProps.id}` (`widget.tsx:29`), so a changed id remounts the widget. `CommonWidget` wraps the widget in a
`MenuProvider` carrying `onBeforeMenuOpen` (`:63`): a node-level provider when the handler is set,
a pass-through otherwise (`infra/contexts/menu-provider/menu-provider.tsx:102-118`).

### Config family

`ChartWidgetConfig` is the base: `header?: WidgetHeaderConfig`, `actions?.downloadCsv?.enabled`,
`actions?.downloadExcel?.enabled` (both default `false`), `narrative?: WidgetNarrativeConfig`.
`PivotTableWidgetConfig` extends it unchanged; `CustomWidgetConfig` omits `narrative`; text, filter
and narrative configs pick `header` only.

### `onChange` event union (`change-events.ts`)

```ts
type WidgetChangeEvent =
  | { type: 'drilldownSelections/changed'; payload: DrilldownSelection[] } // chart, :14
  | {
      type: 'drilldownSelections/changed';
      payload: { target: Attribute | DataOptionLocation; selections: DrilldownSelection[] };
    } // pivot, :51
  | { type: 'title/changed'; payload: { title: string } } // every titled widget, :29
  | { type: 'filter/changed'; payload: { filter: Filter | null; index?: number } } // filter, :96
  | { type: 'dateLevel/changed'; payload: { attribute: Attribute; index?: number } } // filter, :77
  | { type: 'visualizationState/changed'; payload: VisualizationStateUpdate }; // custom, :127
```

Per-widget unions: chart `:39`, pivot `:64`, filter `:110`, narrative `:118` (title only), custom
`:143`. `index` is the dimension's place on a filter widget with `dimensions`, absent otherwise. `TextWidgetProps` has no `onChange`.

| Event `type`                  | Emitted at                                                                  | Delta from `widgetChangeEventToDelta`                                                          |
| ----------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `title/changed`               | `hooks/use-title-renaming.ts:49`; filter auto-title `filter-widget.tsx:189` | `{ title }` (`event-to-delta.ts:61`)                                                           |
| `drilldownSelections/changed` | `chart-widget.tsx:166`, `pivot-table-widget.tsx:171`                        | chart: `drilldownOptions.drilldownSelections` `:76`; pivot: plus `drilldownTarget` `:84`       |
| `dateLevel/changed`           | `filter-widget.tsx:225`                                                     | `{ attribute }`, filter widgets only; `{ dimensions, attribute }` with `dimensions` (`:66-88`) |
| `filter/changed`              | `filter-widget.tsx:219`                                                     | `{}` — selection lives in the dashboard's common filters (`:62-65`)                            |
| `visualizationState/changed`  | `custom-widget.tsx:71`                                                      | `{}` (falls to `default`, `:95`)                                                               |

### Small widgets without a doc of their own

| Export                | Where                                                            | Level                                                                             | Role                                                                                                               |
| --------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `TextWidget`          | `components/text-widget/text-widget.tsx:110`                     | component not exported; `TextWidgetProps` @public (`types.ts:11`)                 | Renders `styleOptions.html` through `DOMPurify.sanitize` (`:120`); its header shows only the menu.                 |
| `NarrativeWidget`     | `components/narrative-widget/narrative-widget.tsx:54`            | @alpha (`alpha.ts:38`); `NarrativeWidgetProps` @beta (`types.ts:31`)              | AI summary of the dashboard's sibling widgets; header copy item id `'narrative-copy'` (`copy-header-item.tsx:10`). |
| `TabberButtonsWidget` | `components/tabber-buttons-widget/tabber-buttons-widget.tsx:162` | @internal (`internal.ts:45`); `TabberButtonsWidgetProps` @public (`types.ts:123`) | Tab strip for the tabber custom widget; calls `customOptions.onTabSelected(index)` (`:202`).                       |

`TabberButtonsWidget` is not a `widgetType`: it is the body of the `custom` widget `tabber-buttons`
and throws `errors.tabberInvalidConfiguration` when `customOptions.tabNames` is empty (`:179-181`).

## How it connects

- Callers of `Widget`: `dashboarding/components/content-panel.tsx:187`,
  `dashboarding/components/editable-layout/editable-layout.tsx:415`, and
  `components/widget-by-id/widget-by-id.tsx:201` ([WidgetById](./widget-by-id.md)).
- `useComposedDashboardInternal` passes every widget's props through `useWithChangeDetection`
  (`dashboarding/use-composed-dashboard.tsx:339`), which injects an `onChange` handler into each
  one (`shared/hooks/use-with-change-detection.ts:51`), also into a text widget, whose props
  declare no `onChange` and so never fire it. When a widget has its own `onChange` it runs first, then it
  dispatches `widget/update { widgetId, delta: widgetChangeEventToDelta(…) }` (`:345-351`) and
  forwards the raw event to `onWidgetChangeEvent` (`:359`). It is the reducer's only caller; see
  [useComposedDashboard](../sdk-ui-dashboarding/composed-dashboard.md).
- Event consumers: `Dashboard` maps `dateLevel/changed` to the dashboard event
  `widget/dateLevelChanged`, forwarding `index` (`dashboarding/dashboard.tsx:276-286`); `useCommonFilters` takes
  `filter/changed` and writes the filter of the dimension at `index` (`dashboarding/common-filters/use-common-filters.tsx:150-152`); the custom
  persistence strategy takes `visualizationState/changed`
  (`dashboarding/hooks/widget-persistence-strategies/custom-persistence-strategy.ts:31`). See
  [Widget actions](../sdk-ui-dashboarding/widget-actions.md).
- `DEFAULT_WIDGET_HEADER_HEIGHT` feeds `getWidgetOverheadHeight` (`shared/widget-style-utils.ts:93`)
  and `packages/sdk-ui/src/shared/components/dynamic-size-container/default-size.ts:31`.

## Invariants and traps

1. A new event type needs a `case` in `widgetChangeEventToDelta`; without one it reduces to `{}`
   and the dashboard dispatches an empty `widget/update`.
2. Both drilldown events share the `type` `'drilldownSelections/changed'` with different payloads.
   The reducer checks widget type and payload shape and returns `{}` on a mismatch (`:76-94`).
3. The `chart` host is `ChartFamilyHost`, which passes `highlightSelectionDisabled={true}` after
   the props spread (`common-widget.tsx:25-27`), so a chart rendered through `Widget` never runs
   highlight selection, whatever its props say. Standalone `ChartWidget` defaults it to `false`.
4. A `widgetType` no family host holds renders `UnsupportedWidgetBox`, not nothing. A typed caller
   cannot reach it — `widgetType` is a closed union — and a Fusion dashboard cannot either, since
   `getWidgetType` rejects an unknown Fusion type earlier with its own message; it serves untyped
   callers.
5. Two `isTextWidgetProps` exist: the exported `widgetType` guard (`widget-by-id/utils.ts:441`) and
   a structural check on `styleOptions` taking `any` (`text-widget.tsx:29`). Use the first.
6. The change-event types are exported from no package entry, so they carry no release tags;
   `onChange` on `ChartWidgetProps` and `PivotTableWidgetProps` is `@internal`.
7. Stale TSDoc: `change-events.ts:125` and `:162-167` name `useWidgetUpdatesPersistence` and say
   `useWidgetRenaming` persists the title. The hook is `useWidgetUpdatesWiring` and the dashboard
   store persists the title — see [Widget actions](../sdk-ui-dashboarding/widget-actions.md).

## Related

- [Widgets overview](./overview.md) - module map of the widgets domain
- [Widget header](./widget-header.md) - `WidgetHeaderConfig`, title renaming, menu targets
- [Widget model](./widget-model.md) - `WidgetModel.config` carries the `WidgetConfig` union
- [Dashboard and DashboardById](../sdk-ui-dashboarding/dashboard-components.md) - the dashboard
  `onChange` union these widget events feed
