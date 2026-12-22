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

| What        | Where                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component   | `Widget` (@public, `public-api/public.ts#Widget`) — `components/widget/widget.tsx#Widget`                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Component   | `CommonWidget` (@internal, `modules/internal/public-api/internal.ts#CommonWidget`) — `components/common-widget/common-widget.tsx#CommonWidget`                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Dispatch    | `FamilyHost<T>` `#FamilyHost`, `#ChartFamilyHost`, `#FAMILY_HOSTS` — `components/common-widget/common-widget.tsx` (none exported from the package)                                                                                                                                                                                                                                                                                                                                                                                                                |
| Fallback    | `UnsupportedWidgetBox` — `shared/unsupported-widget-box.tsx#UnsupportedWidgetBox` (not exported from the package)                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Props       | `WidgetProps` `widget/types.ts#WidgetProps`, `#WidgetType`, `#WithCommonWidgetProps` (all @public) — `components/widget/types.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Props       | `CommonWidgetProps` (@internal) = `DistributiveOmit<WidgetProps, 'id'>` — `components/common-widget/types.ts#CommonWidgetProps`                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Config      | `ChartWidgetConfig` `components/widget/widget-config.ts#ChartWidgetConfig`, `PivotTableWidgetConfig` `#PivotTableWidgetConfig`, `#CustomWidgetConfig`, `#TextWidgetConfig`, `#WidgetConfig` (@public); `#FilterWidgetConfig`, `#NarrativeWidgetConfig` (@beta) — `components/widget/widget-config.ts`                                                                                                                                                                                                                                                             |
| Events      | `WidgetChangeEvent` `change-events.ts#WidgetChangeEvent` and its members — `change-events.ts` (not exported from the package)                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Reducer     | `widgetChangeEventToDelta(event, currentWidget)` — `event-to-delta.ts#widgetChangeEventToDelta` (not exported from the package)                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Type guards | Used by `widgetChangeEventToDelta` and other consumers, not by `CommonWidget` dispatch: `isChartWidgetProps` `widget-by-id/utils.ts#isChartWidgetProps`, `#isPivotTableWidgetProps`, `#isCustomWidgetProps`, `#isFilterWidgetProps`, `#isTextWidgetProps`, `#isNarrativeWidgetProps` — `components/widget-by-id/utils.ts`. Levels: chart, pivot, custom @sisenseInternal (`sisense-internal.ts#isChartWidgetProps`, `#isPivotTableWidgetProps`, `#isCustomWidgetProps`); text, custom @internal (`internal.ts#isTextWidgetProps`); filter, narrative not exported |
| Constant    | `DEFAULT_WIDGET_HEADER_HEIGHT = 32` — `constants.ts#DEFAULT_WIDGET_HEADER_HEIGHT` (not exported from the package)                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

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
`onBeforeMenuOpen` (`widget/types.ts#WithCommonWidgetProps`).

`CommonWidget` dispatches through `FAMILY_HOSTS`, a `{ [T in WidgetType]: FamilyHost<T> }` table
holding one host per family (`common-widget.tsx#FAMILY_HOSTS`). It takes the host under
`widgetProps.widgetType` and spreads the props into it (`#Host`).

| `widgetType` | Host (`common-widget.tsx`)                                                                     | Doc                                         |
| ------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `chart`      | `#ChartFamilyHost` — `ChartWidget` with `highlightSelectionDisabled={true}` `#ChartFamilyHost` | [ChartWidget](./chart-widget.md)            |
| `pivot`      | `PivotTableWidget` (`#FAMILY_HOSTS`)                                                           | [PivotTableWidget](./pivot-table-widget.md) |
| `custom`     | `CustomWidget` (`#FAMILY_HOSTS`)                                                               | [CustomWidget](./custom-widget.md)          |
| `text`       | `TextWidget` (`#FAMILY_HOSTS`)                                                                 | family table below                          |
| `filter`     | `FilterWidget` (`#FAMILY_HOSTS`)                                                               | [FilterWidget](./filter-widget.md)          |
| `narrative`  | `NarrativeWidget` (`#FAMILY_HOSTS`)                                                            | family table below                          |

The lookup goes through `Object.prototype.hasOwnProperty.call` (`#Host`), so an untyped caller
passing an inherited member name such as `toString` selects no host. With no host, `CommonWidget`
renders `UnsupportedWidgetBox` with the widget type in the message
(`shared/unsupported-widget-box.tsx#UnsupportedWidgetBox`, `common-widget.tsx#CommonWidget`) — without widget chrome, in place
of the whole widget. Hosts are per family, not per widget type: a new chart type or custom widget
type needs no entry.

`Widget` only adds `key={props.id}` (`widget.tsx#Widget`), so a changed id remounts the widget. `CommonWidget` wraps the widget in a
`MenuProvider` carrying `onBeforeMenuOpen` (`common-widget.tsx#CommonWidget`): under a menu root (which `SisenseContextProvider` mounts) a node-level provider when the handler is set,
a pass-through otherwise; with no menu provider above it, it becomes the root itself (`infra/contexts/menu-provider/menu-provider.tsx#MenuProvider`).

### Config family

`ChartWidgetConfig` is the base: `header?: WidgetHeaderConfig`, `actions?.downloadCsv?.enabled`,
`actions?.downloadExcel?.enabled` (both default `false`), `narrative?: WidgetNarrativeConfig`.
`PivotTableWidgetConfig` extends it unchanged; `CustomWidgetConfig` omits `narrative`; text, filter
and narrative configs pick `header` only.

### `onChange` event union (`change-events.ts`)

```ts
type WidgetChangeEvent =
  | { type: 'drilldownSelections/changed'; payload: DrilldownSelection[] } // chart, `#ChartWidgetDrilldownSelectionsChangedEvent`
  | {
      type: 'drilldownSelections/changed';
      payload: { target: Attribute | DataOptionLocation; selections: DrilldownSelection[] };
    } // pivot, `#PivotTableWidgetDrilldownSelectionsChangedEvent`
  | { type: 'title/changed'; payload: { title: string } } // every titled widget, `#WidgetTitleChangedEvent`
  | { type: 'filter/changed'; payload: { filter: Filter | null; index?: number } } // filter, `#FilterWidgetFilterChangedEvent`
  | { type: 'dateLevel/changed'; payload: { attribute: Attribute; index?: number } } // filter, `#FilterWidgetDateLevelChangedEvent`
  | { type: 'filterDisabled/changed'; payload: { disabled: boolean; index?: number } } // filter, `#FilterWidgetDisabledChangedEvent`
  | { type: 'visualizationState/changed'; payload: VisualizationStateUpdate }; // custom, `#CustomWidgetVisualizationStateChangedEvent`
```

Per-widget unions: chart `#ChartWidgetChangeEvent`, pivot `#PivotTableWidgetChangeEvent`, filter `#FilterWidgetChangeEvent`, narrative `#NarrativeWidgetChangeEvent` (title only), custom
`#CustomWidgetChangeEvent`. `index` is the dimension's place on a filter widget with `dimensions`, absent otherwise. `TextWidgetProps` has no `onChange`.

| Event `type`                  | Emitted at                                                                                           | Delta from `widgetChangeEventToDelta`                                                                                                         |
| ----------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `title/changed`               | `hooks/use-title-renaming.ts#commitRename`                                                           | `{ title }` (`event-to-delta.ts#widgetChangeEventToDelta`)                                                                                    |
| `drilldownSelections/changed` | `chart-widget.tsx#onDrilldownSelectionsChange`, `pivot-table-widget.tsx#onDrilldownSelectionsChange` | chart: `drilldownOptions.drilldownSelections` `event-to-delta.ts#drilldownSelections`; pivot: plus `#drilldownTarget`                         |
| `dateLevel/changed`           | `filter-widget.tsx#onDateLevelChange`                                                                | `{ dimensions, attribute }`, filter widgets only — a widget without `dimensions` gets the list (`event-to-delta.ts#widgetChangeEventToDelta`) |
| `filter/changed`              | `filter-widget.tsx#onFilterUpdate`                                                                   | `{}` — selection lives in the dashboard's common filters (`event-to-delta.ts#widgetChangeEventToDelta`)                                       |
| `filterDisabled/changed`      | `filter-widget.tsx#onToggleDisabled`                                                                 | `{}` — the off flag is the dimension's filter's (`event-to-delta.ts#widgetChangeEventToDelta`)                                                |
| `visualizationState/changed`  | `custom-widget.tsx#handleVisualizationStateChange`                                                   | `{}` (falls to `default`, `event-to-delta.ts#widgetChangeEventToDelta`)                                                                       |

### Small widgets without a doc of their own

| Export                | Where                                                                            | Level                                                                                                                               | Role                                                                                                                                   |
| --------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `TextWidget`          | `components/text-widget/text-widget.tsx#TextWidget`                              | component not exported; `TextWidgetProps` @public (`text-widget/types.ts#TextWidgetProps`)                                          | Renders `styleOptions.html` through `DOMPurify.sanitize` (`text-widget.tsx#sanitizedHtml`); its header shows only the menu.            |
| `NarrativeWidget`     | `components/narrative-widget/narrative-widget.tsx#NarrativeWidget`               | @alpha (`alpha.ts#NarrativeWidget`); `NarrativeWidgetProps` @beta (`narrative-widget/types.ts#NarrativeWidgetProps`)                | AI summary of the dashboard's sibling widgets; header copy item id `'narrative-copy'` (`copy-header-item.tsx#NARRATIVE_COPY_ITEM_ID`). |
| `TabberButtonsWidget` | `components/tabber-buttons-widget/tabber-buttons-widget.tsx#TabberButtonsWidget` | @internal (`internal.ts#TabberButtonsWidget`); `TabberButtonsWidgetProps` @public (`public-api/public.ts#TabberButtonsWidgetProps`) | Tab strip for the tabber custom widget; calls `customOptions.onTabSelected(index)` (`tabber-buttons-widget.tsx#onTabSelected`).        |

`TabberButtonsWidget` is not a `widgetType`: it is the body of the `custom` widget `tabber-buttons`
and throws `errors.tabberInvalidConfiguration` when `customOptions.tabNames` is empty (`#TabberButtonsWidget`).

## How it connects

- Callers of `Widget`: `dashboarding/components/content-panel.tsx#ContentPanel`,
  `dashboarding/components/editable-layout/editable-layout.tsx#EditableLayout`, and
  `components/widget-by-id/widget-by-id.tsx#WidgetById` ([WidgetById](./widget-by-id.md)).
- `useComposedDashboardInternal` passes every widget's props through `useWithChangeDetection`
  (`dashboarding/use-composed-dashboard.tsx#widgetsWithChangeDetection`), which injects an `onChange` handler into each
  one (`shared/hooks/use-with-change-detection.ts#extendedTargets`), also into a text widget, whose props
  declare no `onChange` and so never fire it. When a widget has its own `onChange` it runs first, then it
  dispatches `widget/update { widgetId, delta: widgetChangeEventToDelta(…) }` (`use-composed-dashboard.tsx#widgetsWithChangeDetection`) and
  forwards the raw event to `onWidgetChangeEvent` (`#onWidgetChangeEvent`). It is the reducer's only caller; see
  [useComposedDashboard](../sdk-ui-dashboarding/composed-dashboard.md).
- Event consumers: `Dashboard` maps `dateLevel/changed` to the dashboard event
  `widget/dateLevelChanged`, forwarding `index` (`dashboarding/dashboard.tsx#onWidgetChangeEvent`); `useCommonFilters` takes
  `filter/changed` and writes the filter of the dimension at `index` (`dashboarding/common-filters/use-common-filters.tsx#onChange`); the custom
  persistence strategy takes `visualizationState/changed`
  (`dashboarding/hooks/widget-persistence-strategies/custom-persistence-strategy.ts#onChange`). See
  [Widget actions](../sdk-ui-dashboarding/widget-actions.md).
- `DEFAULT_WIDGET_HEADER_HEIGHT` feeds `getWidgetOverheadHeight` (`shared/widget-style-utils.ts#headerHeight`)
  and `packages/sdk-ui/src/shared/components/dynamic-size-container/default-size.ts#withWidgetHeaderHeight`.

## Invariants and traps

1. A new event type needs a `case` in `widgetChangeEventToDelta`; without one it reduces to `{}`
   and the dashboard dispatches an empty `widget/update`.
2. Both drilldown events share the `type` `'drilldownSelections/changed'` with different payloads.
   The reducer checks widget type and payload shape and returns `{}` on a mismatch (`event-to-delta.ts#isChartDrilldownPayload`, `#isPivotDrilldownPayload`).
3. The `chart` host is `ChartFamilyHost`, which passes `highlightSelectionDisabled={true}` after
   the props spread (`common-widget.tsx#ChartFamilyHost`), so a chart rendered through `Widget` never runs
   highlight selection, whatever its props say. Standalone `ChartWidget` defaults it to `false`.
4. A `widgetType` no family host holds renders `UnsupportedWidgetBox`, not nothing. A typed caller
   cannot reach it — `widgetType` is a closed union — and a Fusion dashboard cannot either, since
   `getWidgetType` rejects an unknown Fusion type earlier with its own message; it serves untyped
   callers.
5. Two `isTextWidgetProps` exist: the exported `widgetType` guard (`widget-by-id/utils.ts#isTextWidgetProps`) and
   a structural check on `styleOptions` taking `unknown` (`text-widget.tsx#isTextWidgetProps`). Use the first.
6. The change-event types are exported from no package entry, so they carry no release tags;
   `onChange` on `ChartWidgetProps` and `PivotTableWidgetProps` is `@internal`.
7. Stale TSDoc: `change-events.ts#CustomWidgetVisualizationStateChangedEvent` and `#WidgetChangeEvent` name `useWidgetUpdatesPersistence` and say
   `useWidgetRenaming` persists the title. The hook is `useWidgetUpdatesWiring` and the dashboard
   store persists the title — see [Widget actions](../sdk-ui-dashboarding/widget-actions.md).

## Related

- [Widgets overview](./overview.md) - module map of the widgets domain
- [Widget header](./widget-header.md) - `WidgetHeaderConfig`, title renaming, menu targets
- [Widget model](./widget-model.md) - `WidgetModel.config` carries the `WidgetConfig` union
- [Dashboard and DashboardById](../sdk-ui-dashboarding/dashboard-components.md) - the dashboard
  `onChange` union these widget events feed
