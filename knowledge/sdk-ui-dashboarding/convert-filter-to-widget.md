---
type: Module
title: Convert a dashboard filter into a filter widget
description: The pure classifier and planner that decide which filter widget type reproduces a dashboard filter, what is lost and what a host must write, the confirmation dialog that lists what will change, and the optimistic orchestration the SDK dashboard runs for the filter tile action.
resource: packages/sdk-ui/src/domains/dashboarding/convert-filter-to-widget
tags: [sdk-ui, dashboarding, module, filters, filter-widget]
---

## Purpose

A dashboard designer can move a filter from the filters panel onto the canvas as a filter widget. More than one host does it (the SDK dashboard and the hosts that embed it), so the decision is made once, here, over the filter's **raw JAQL** and returned as a plain-JSON plan. A host keeps only its own orchestration: confirming with the user, writing the widget, and persisting. The planner, the classifier and the dialog text touch no state, translations or network; the SDK dashboard's own orchestration (`useConvertFilterToWidget`, below) is the one stateful piece.

Cascading (dependent) filters are not converted: they yield no plan, so a host offers no option on any of their levels.

## Entry point

| What           | Where                                                                                                                                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Planner        | `planFilterConversion` — `packages/sdk-ui/src/domains/dashboarding/convert-filter-to-widget/plan-filter-conversion.ts:110` (`@sisenseInternal`, exported from `sisense-internal`)                                   |
| Classifier     | `classifyFilter` — `classify-filter.ts:117` (not exported); the clause rules are `classifyJaql` — `:89`                                                                                                             |
| Clause helpers | `splitClause` — `filter-clause.ts:42`; `asRecord` — `:14`                                                                                                                                                           |
| Dialog         | `ConvertToWidgetDialog` — `convert-to-widget-dialog.tsx:100` (not exported); test ids `CONVERT_TO_WIDGET_DIALOG_TEST_IDS` — `:31`                                                                                   |
| Dialog text    | `buildConfirmationText` — `confirmation-text.ts:33` (not exported)                                                                                                                                                  |
| Plan types     | `FilterToWidgetPlan` — `types.ts:89`; `PlannedWidget` — `:62`; `ConversionReasonCode` — `:26`; `FilterConversionOptions` — `:100`                                                                                   |
| Raw adapter    | `toRawDashboardFilter` — `to-raw-dashboard-filter.ts:57` (not exported): a dashboard `Filter` → the stored `FilterDto` the planner reads                                                                            |
| Widget props   | `plannedWidgetToProps` — `planned-widget-to-props.ts:20` (not exported): a `PlannedWidget` → filter-widget `WidgetProps`, through the stored-widget translation                                                     |
| Orchestration  | `useConvertFilterToWidget` — `use-convert-filter-to-widget.ts:114` (not exported); tile item id `CONVERT_TO_WIDGET_MENU_ITEM_ID` — `:31`                                                                            |
| Wiring         | `useComposedDashboardInternal` — `use-composed-dashboard.tsx:547` (result field `convertFilterToWidget`, `:230`); `Dashboard` — `dashboard.tsx:372-374`; layout `withWidgetPrependedToPanelLayout` — `utils.ts:128` |

## Contract

`planFilterConversion(item, options)` takes `FilterDto | CascadingFilterDto` (`infra/api/types/dashboard-dto.ts`) and returns `FilterToWidgetPlan | null`. `null` means the option is not offered: a cascading filter, a filter with no `dim` (a calculated dimension), or no known data source (`jaql.datasource ?? options.defaultDataSource`).

```ts
type FilterToWidgetPlan = {
  reasons: ConversionReasonCode[]; // 'locked' | 'primary' | 'isWithin' | 'custom' | 'unsupported', in dialog order; empty = no dialog
  widget: PlannedWidget;
};
```

Widget type (`classifyJaql`, `classify-filter.ts:89`), read from the foreground clause, in this order:

| Raw clause                                                           | Widget                                       | Reason        |
| -------------------------------------------------------------------- | -------------------------------------------- | ------------- |
| `isAdvanced` / `custom: true` (but not an exclusive date bound)      | empty `members` (List), reset to include-all | `custom`      |
| `all: true`, `members`, `exclude.members` (incl. turned-off members) | `members`                                    | —             |
| `last` / `next` carrying `anchor` (_is within_)                      | empty `condition`, reset to include-all      | `isWithin`    |
| `top` / `bottom` with a `by` measure                                 | `rank` (`style.rankBy = by`)                 | —             |
| `top` / `bottom` without `by`                                        | empty List, reset to include-all             | `unsupported` |
| datetime `from` and `to`, readable by `isEditableRangeFilter`        | `range`                                      | —             |
| numeric `from` and `to` without `isBetween`                          | `range`                                      | —             |
| anything the widget's `isEditable*Condition*` predicates accept      | `condition`                                  | —             |
| anything else                                                        | empty List, reset to include-all             | `unsupported` |

`locked` and `primary` come from the filter's `locked` and `jaql.isPrimary`; they do not change the widget type. The reasons are listed in the order `locked`, `primary`, `isWithin`, `custom`, `unsupported`; a host shows one dialog built from them, and the "Include all" line appears once for `isWithin`, `custom` and `unsupported` together.

Exclusive date bounds (`fromNotEqual` / `toNotEqual` on a datetime) are stored with `isAdvanced` and `custom: true`, so they are exempted from the custom rule (`isExclusiveDateBound`). The classifier does not reuse sdk-data's `getFilterType`: that names the filter editor's tab and folds exclude members, Top / Bottom, one-sided date bounds and anchored relative filters into other types. Ranking is judged on the raw clause because translating a `top` without `by` logs a warning.

Per widget (`planWidget`, `plan-filter-conversion.ts:68`):

- `dimension.jaql` — identity of the filter (`dim`, `datatype`, `datasource`, and `table`, `column`, `level`, `bucket` when the filter names them; dashboards also store a filter with only a `dim`) with **no clause**. `title` is the filter's own `jaql.title`, so the widget is titled like its tile: that title is the name the filter editor generated for the dimension and date level, or the one the user gave by renaming. An empty title falls back to the column part of `dim`.
- `style` — `filterType`, and the multi-select flag under **both** `allowMultiselect` and `multiSelection` (a List keeps the filter's `multiSelection`; every other type, and every emptied List, is multi-select). `toFilterWidgetDtoStyle` writes both keys because some hosts read only `allowMultiselect`.
- `dimensionFilter` — the background clause (`filter.filter`), when there is one; the linked filter keeps it too.
- `linkedFilter` — the filter the widget owns afterwards, with its own `instanceid` unchanged: `locked: false`, `isPrimary: false` (both removed from its JAQL) and `collapsed: true`, its clause unchanged, or include-all when the filter was reset. The collapsed flag makes the dashboard filter the conversion leaves behind come back collapsed, like the one a filter widget creates; the tile follows it because `useSynchronizedFilter` re-syncs on a `collapsed` change, which the filter `name` hash ignores. Nothing else about the filter is promised, so no relation and no other widget's ignore list is touched.

Turned-off members stay in their member list and are named in a nested `turnedOff` clause. `splitClause` (`filter-clause.ts:42`) drops that clause, at the foreground level and inside a background clause, so the member lists stay whole and those members become applied. This is the one conversion without a dialog that can change other widgets' data.

Applying the plan is the host's job, and it is optimistic: rewrite the filter in place first, so the widget created next finds a filter it can read, then create the widget. The saves are fire-and-forget and a failed write is only logged — nothing is rolled back. A host should prepare everything before it applies anything, so that a failure while preparing leaves the dashboard untouched. `useConvertFilterToWidget` does exactly this for the SDK dashboard:

## SDK dashboard orchestration

`useComposedDashboardInternal` calls `useConvertFilterToWidget` (`use-composed-dashboard.tsx:547-560`) with the common filters, `filterWidgetLinkedIds`, the pre-tabber layout, the dashboard (or app) default data source, `setFilters` and `addWidget`, and returns it as `convertFilterToWidget`. Both writers are the hook's own internal dispatches to the dashboard store (`:528-545`): `setFilters` dispatches `filters/set`, `addWidget` dispatches `widgets/add` with the data source resolved by `withResolvedWidgetDataSource({ fallbackDataSources, registry })`; the store persists both ([Dashboard store and DashboardController](./dashboard-controller.md)). `Dashboard` hands `convertFilterToWidget.filterTilePropsMap` to the container and renders `<ConvertToWidgetDialog {...convertFilterToWidget.dialogProps} />` inside its theme.

- **Offer.** The map is `undefined` unless the host turned on `config.filtersPanel.actions.convertToWidget.enabled` **and** the dashboard is being edited: `widgetsPanel.editMode.enabled`, the runtime `isEditing`, and no `applyChangesAsBatch` (the writes are saved at once, so Apply and Cancel could not undo them) — the same conditions as duplicate widget. sdk-ui cannot see the user's rights, so the host must also derive the flag from them; the edit-mode condition keeps the item out of a view-only dashboard even when it does not. It then holds one entry per filter that is not cascading, not disabled, not owned by a filter widget and whose plan is not `null` (a filter with no known data source gets none). Each entry is one `type: 'action'` item with id `CONVERT_TO_WIDGET_MENU_ITEM_ID` and the caption `filterTile.convertToWidget.menuItem` ("Add to dashboard" in English). The code names the operation, not the caption, so a caption change stays a copy change.
- **Click.** The item closes over the guid only. The state it acts on (the flag, the filters, the link list, the layout) is read at click time from a ref that an effect refreshes after every render, so a stale item does nothing once the action is switched off or the filter became linked. No reasons: it converts at once. Reasons: it opens the dialog; Cancel, Escape and the backdrop only close it. **Confirm** plans again from the state of that moment, because the dashboard can change while the dialog is open: a switched-off action, a filter that is gone, linked or no longer convertible applies nothing, and if the changes the dialog listed are no longer the ones that apply it asks again before writing.
- **Prepare, then apply.** Inside one `try`: the rewritten filter (`linkedFilter` through `extractDashboardFilters`, guid kept, put back with `withReplacedFilter`, so position and filter relations stay), the widget props (`plannedWidgetToProps`, a fresh uuid) and the layout (a full-width row first in the first column, sized like a filter widget made any other way — `FILTER_WIDGET_CELL_SIZE`, `use-convert-filter-to-widget.ts:71`: 64 high, from 64 to 512, at least 200 wide; a row without a size is stored with the generic 500 px). If anything throws, nothing is applied and `console.error('[useConvertFilterToWidget] …', { guid, error })` is logged. Then, if the filter has to be written, `setFilters(rewritten)` runs, and `addWidget(widget, { widgetOptions, widgetsPanelLayout })` runs after it (it always runs), not awaited and never undone. The filter is written unless it comes out as it went in (compared as stored filters) and the plan lacks the `primary` reason: the stored form never holds the flag, so the write is what clears it.
- **Widget options.** `{ filtersOptions: { ignoreFilters: { all: true, ids: [] } } }`, so the widget's own list is never narrowed by the dashboard filters.

The raw filter is rebuilt by `toRawDashboardFilter` through the translation every filter write goes through (`filterToFilterDto`), so the planner sees what the dashboard would save for the filter now. That translation adds default keys to a saved clause (a multi-select flag that is on, a sort order on date filters) and drops `isPrimary`; the adapter restores `isPrimary` from the filter's original JAQL. It also puts back the `isBetween` flag of a numeric Between condition, which the translation drops and which tells it from a numeric range (the filter's original JAQL keeps it, and it counts only while the bounds are still the original ones, so an edited Between reads as a range), and it folds a members filter's query form, an `and` of the selection and the background filter, back into the selection with the nested background clause that the stored form has. Any other `and`, such as two conditions on one attribute, passes through as translated, so the planner still reads it as a condition when `isReadableByCondition` accepts every clause on the one attribute, and as `unsupported` (an empty List, with the confirmation) when a clause is not editable, such as a text `like`. **Known limit:** a dashboard translates an include-all filter without keeping its original JAQL, so the primary flag of an include-all filter is unknown here and its confirmation cannot name it. The adapter is tested against the same filters as the classifier and plans them identically (modulo the default keys).

## Confirmation dialog

`ConvertToWidgetDialog` asks the designer to confirm when `plan.reasons` is not empty; it renders nothing while closed or when the reasons lead to no change. It is a MUI `Dialog` themed from `general.popover` (header, content and footer tokens) with the shared `Button`: **Add** (primary) then **Cancel**. Cancel, Escape and a click outside all call `onCancel`; MUI keeps focus inside the dialog and returns it to the control that was focused when it opened. For the tile action that control is the tile's ⋮ button: `FilterTileMenuButton` (`domains/filters/shared/filter-tile-menu-button.tsx`) gives the menu an `onClose` that focuses the button, and the menu closes before the clicked item runs, so the dialog records a button that still exists (the menu item is gone by then). The paper is the `role="dialog"` element, named by the header and described by the body.

`buildConfirmationText(reasons, t)` maps the reasons to the changes the user sees and lists each once, in this order: `locked` → _unlock it_, `primary` → _convert it to regular filter_, `isWithin` / `custom` / `unsupported` → _convert it to 'Include all' filter_ (one line however many of the three apply). One change gives a single sentence (`filterTile.convertToWidget.dialog.single.*`) and the question; several give the stem (`…dialog.stem`), a line per change (`…dialog.changes.*`) and the question once. Whole sentences are separate translation keys, because a sentence assembled from fragments cannot be translated into every word order; the list lines may be full clauses in a language that needs it.

Test ids (each settable through the `testIds` prop, the others keep their defaults): `convert-to-widget-dialog` (the paper), `-header`, `-body`, `-footer`, `-confirm`, `-cancel`. The two buttons never share an id.

The strings are in `infra/translation/resources/en.ts` under `filterTile.convertToWidget` (`menuItem`, `dialog.*`) and in the 12 locale files; **Cancel** reuses the top-level `cancel` key.

## Related

- [Common filters and cross-filtering](./common-filters.md) — the filter-widget adoption rules (`isReadableAdoption`) that decide whether a created widget claims the rewritten filter.
- [Dashboard model and DTO translation](./dashboard-model.md) — `FilterDto` translation and the widget model the planned widget is written through.
- [useComposedDashboard](./composed-dashboard.md) — where `useConvertFilterToWidget` runs and what `addWidget` does with the new widget.
- [Dashboard and DashboardById](./dashboard-components.md) — the `filtersPanel.actions.convertToWidget.enabled` flag and the dialog `Dashboard` renders.
