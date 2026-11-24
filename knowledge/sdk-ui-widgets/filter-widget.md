---
type: Component
title: FilterWidget
description: The dashboard-embeddable filter control for one dimension or a row of several, its seven filter types and their controls, the Time Frame catalogue, the dimension restriction it publishes, its theming, and the change events that link it to a dashboard filter.
resource: packages/sdk-ui/src/domains/widgets/components/filter-widget
tags: [sdk-ui, widgets, component, filters, filter-widget]
---

## Purpose

`FilterWidget` renders a compact control (list, calendar, range, Time Frame, condition, rank or chips) for a single attribute and reports the filter the reader builds through one `onChange` channel. With `dimensions` (`@beta`) it renders several such controls in a row, each with its own type, settings and filter. Inside a dashboard the common-filters layer injects `filter` (one per dimension) and `onChange`, so the widget edits one dashboard filter per dimension, linked by `filterWidgetOptions.filterIds[i]`; standalone, the caller owns both.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/widgets/components/filter-widget/`.

| What               | Where                                                                                                                                                                                                                                                                                                                               |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component          | `FilterWidget` (`@alpha`, `public-api/alpha.ts:32`) — `filter-widget.tsx:59`                                                                                                                                                                                                                                                        |
| Props and types    | `FilterWidgetProps` `:264`, `FilterWidgetFilterType` `:166`, `FilterWidgetStyleOptions` `:128`, `FilterWidgetControlStyleOptions` `:83`, `FilterWidgetControlSize` `:19`, `…CornerRadius` `:32`, `…AlignHorizontal` `:44`, `…AlignVertical` `:56` — `types.ts` (all `@beta`, `public-api/beta.ts:46-54`)                            |
| Type labels        | `filterWidgetFilterTypeLabels` (`@alpha`, `public-api/alpha.ts:33`) — `types.ts:187`                                                                                                                                                                                                                                                |
| Several dimensions | `FilterWidgetRow` — `filter-widget-row.tsx:92`; `FILTER_WIDGET_ROW_GAP` `:23`, `…_PADDING` `:25`, `…_FIELD_WIDTH` `:27`, `…_RANGE_WIDTH` `:29` (not exported). `FilterWidgetDimension` — `types.ts:213` (`@beta`, `public-api/beta.ts:47`); `FilterWidgetProps.dimensions` `:299`, `showTitleInViewMode` `:306`, `renderKey` `:254` |
| Dimension access   | `isMultiDimensionFilterWidget` `:23`, `getFilterWidgetDimensions` `:37`, `withFilterWidgetDimension` `:64`, `getFilterWidgetRowItemKind` `:94` — `filter-widget-dimensions.ts` (not exported)                                                                                                                                       |
| Control host       | `FilterWidgetDropdown` — `filter-widget-dropdown.tsx:208`; `getEffectiveMultiselect` `:179`, `asSingleSelectionMembers` `:192` (not exported from the package)                                                                                                                                                                      |
| Empty state        | `FilterWidgetSetup` — `filter-widget-setup.tsx:49` (not exported)                                                                                                                                                                                                                                                                   |
| Chips predicates   | `isChipsControl` `:39`, `isTimeFrameChipsControl` `:25` — `chips-control.ts` (not exported)                                                                                                                                                                                                                                         |
| Value chips        | `ValueChips` `:85`, `selectedChipKey` `:65` — `value-chips.tsx` (not exported)                                                                                                                                                                                                                                                      |
| Restriction        | `asBackgroundFilter` `:20`, `withBackgroundFilter` `:44`, `withoutBackgroundFilter` `:72` — `dimension-restriction.ts` (not exported)                                                                                                                                                                                               |
| Theme              | `filterWidgetThemeColors` `:112`, `resolveFilterWidgetPalette` `:260` (not exported); `filterWidgetThemeColorsFromDesignSettings` `:159`, `getFilterWidgetControlDefaults` `:200` (`@sisenseInternal`, `sisense-internal.ts:82-83`) — `filter-widget-theme.ts`                                                                      |
| Design             | `FILTER_WIDGET_DESIGN_DEFAULTS` `:57`, `extractFilterWidgetControlStyle` `:111`, `resolveFilterWidgetControlStyle` `:167`, `membersFilterWidgetDesign` `:221` — `filter-widget-design.ts` (not exported)                                                                                                                            |
| Renderer           | `CommonWidget`, as the `filter` family host — `../common-widget/common-widget.tsx:38`                                                                                                                                                                                                                                               |

## Contract

### Change events

`FilterWidgetProps.onChange` (`@internal`, `types.ts:440`) takes a `FilterWidgetChangeEvent` (`packages/sdk-ui/src/domains/widgets/change-events.ts:110`, not exported from the package):

```text
{ type: 'filter/changed'; payload: { filter: Filter | null; index?: number } }      filter-widget.tsx:219, row :203
{ type: 'dateLevel/changed'; payload: { attribute: Attribute; index?: number } }     filter-widget.tsx:225, row :206
{ type: 'title/changed'; payload: { title: string } }               filter-widget.tsx:189, header editor
```

`payload.filter` is `null` when a Time Frame is cleared (`filter-widget-dropdown.tsx:546`); the Condition, Rank and Range callbacks accept `null` too. The list and chips controls publish an include-all `MembersFilter` instead.

`index` is the dimension's place in `dimensions`, set by every widget that has them — one with a single entry too, which renders the row and sends `index: 0` (`change-events.ts:84`, `:103`); a widget without `dimensions` sends none, so a host built before several dimensions reads its events as before.

### Several dimensions

With `dimensions` set (`isMultiDimensionFilterWidget`: a non-empty list, even of one), `FilterWidget` renders `FilterWidgetRow` (`filter-widget.tsx:195-210`): each dimension's `FilterWidgetDropdown` (`inRow`) under a label with its name, in order, wrapping to the widget's width — 24 px apart, 16 px from the edge; a dropdown takes 200 px, a range 400 px (the widget's width when less), chips what their values need (`getFilterWidgetRowItemKind`). Align places the whole row; each control sits top-left in its own box. The label is the accessible name of its filter's `role="group"` (`filter-widget-row.tsx:222-223`).

- The top-level `attribute`, `filter`, `filterType`, `isMultiselect`, `timeFrames`, `showAsChips`, `rankBy` and `excludedDateLevels` are ignored; every dimension carries its own. `parentFilters`, `dimensionFilters` and `styleOptions` apply to every dimension.
- Code that reads or changes a dimension goes through `getFilterWidgetDimensions` (a widget without `dimensions` is a list of one, read from the top-level props) and `withFilterWidgetDimension` (writes `dimensions[i]`, or the top-level props of a widget without them; a new first `attribute` is mirrored onto the top-level `attribute`, which stays the widget's identity).
- The title is the designer's alone: none is taken from a dimension (`filter-widget.tsx:156`), and no `title/changed` auto-title is emitted (`:181`).
- `onReady` fires once every filter has reported ready, counted by each filter's key (`renderKey`, else expression, granularity and place): a filter remounted under a new key must report again, a key that left the row is dropped as soon as the row changes, and a row left with every filter ready — the one still loading was removed — reports from that change (`filter-widget-row.tsx:154-190`).
- `onValuesCountChange(count, index)` carries the dimension's place; `onContentHeightChange` reports the height of the whole row, every line included, and only once every filter in it has reported its own (`filter-widget-row.tsx:127-152`) — value chips report only when they are on screen, so a row is never fitted to the List a chips dimension shows while its values load.

### Filter type to control

Resolved in `FilterWidgetDropdown` from `filterType` and the attribute's value type (`getFilterAttributeValueType`, `filter-widget-dropdown.tsx:242-289`). A type the attribute cannot carry falls through to the list.

| `filterType`          | Attribute               | Control (JSX at `filter-widget-dropdown.tsx`)                             | Publishes                                      |
| --------------------- | ----------------------- | ------------------------------------------------------------------------- | ---------------------------------------------- |
| `'members'` (default) | text, numeric           | `FilterSelect` `:1323`                                                    | `MembersFilter`                                |
| `'members'`           | datetime                | `PeriodFilter` `:1745` (level + members, Apply)                           | `MembersFilter` at the drafted level           |
| `'calendar'`          | datetime                | `DatePickerFilter` `:1632`                                                | `MembersFilter` at Days                        |
| `'range'`             | datetime                | `DateRangePickerFilter` `:1661`                                           | `DateRangeFilter` at Days                      |
| `'range'`             | numeric                 | `NumberRangeFilter` `:1681`                                               | numeric filter                                 |
| `'period'`            | datetime                | `TimeFrameFilter` `:1728`, or `TimeFrameChips` `:1700` when `showAsChips` | `RelativeDateFilter` at the frame's grain      |
| `'condition'`         | text, numeric, datetime | `ConditionFilter` `:1544`                                                 | text, numeric or date condition filter         |
| `'rank'`              | any                     | `RankFilter` `:1589` (measure from `rankBy`)                              | `RankingFilter`                                |
| `'chips'`             | text, numeric           | `ValueChips` `:1714` (first 50 values, single select)                     | `MembersFilter`, `enableMultiSelection: false` |

Members query: `useGetFilterMembersInternal` with `count: 50` (`QUERY_MEMBERS_COUNT`, `:100`), search debounced by 300 ms (`:421-432`), next page at 75 % scroll (`LIST_SCROLL_LOAD_MORE_THRESHOLD`, `:99`).

### Strings read by tests and hosts

```text
data-testid: filter-widget-dropdown, filter-widget-members-select, filter-widget-date-select,
  filter-widget-date-picker, filter-widget-date-range-picker, filter-widget-number-range-picker,
  filter-widget-time-frame, filter-widget-value-chips-control, filter-widget-condition,
  filter-widget-rank, filter-widget-condition-unsupported, filter-widget-rank-unsupported,
  filter-widget-range-unsupported, filter-widget-no-dimension, filter-widget-setup,
  filter-widget-setup-button
root attributes: data-filter-type, data-filter-attribute-value-type, data-multiselect
i18n: filterWidget.emptySetup, filterWidget.setupTitle, filterWidget.setupSubtitle,
  filterWidget.placeholders.setFilter, filterWidget.conditionUnsupported,
  filterWidget.conditionNotRepresentable, filterWidget.rangeNotRepresentable,
  filterWidget.chips.listboxLabel, filterWidget.chips.moreValues
CSS custom properties: --csdk-fw-*   (components/field-palette.ts:54)
```

### Time Frame (`time-frame/`)

| File                       | Holds                                                                                                                                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `time-frame-catalogue.ts`  | `RelativeSpec` `:36`, `LEVEL_FRAMES` `:62` (47 frames), `CATALOGUE_ORDER` `:129`, `DEFAULT_TIME_FRAME_KEYS` `:162`, `specKey` `:173`, `resolveTimeFrameKey` `:189`, `readTimeFramesInput` `:212` |
| `time-frame-jaql.ts`       | `timeFrameToFilter` `:118`, `filterToTimeFrame` `:147`, `offsetOf` `:88`, `countOf` `:102`, `withoutClaimedGrains` `:70`                                                                         |
| `time-frame-arithmetic.ts` | `resolveRelative` `:93`, `startOfGrain` `:39`, `addGrains` `:67`: the dates a frame covers today, for previews and tooltips                                                                      |
| `time-frame-filter.tsx`    | `TimeFrameFilter` `:86`, `PreviewBar` `:378`                                                                                                                                                     |
| `time-frame-chips.tsx`     | `TimeFrameChips` `:59`, an adapter over `components/chips.tsx`                                                                                                                                   |

Frame key, the persisted identity of a frame (`FilterWidgetProps.timeFrames`):

```text
tense:count:grain[:c]      e.g. last:7:Day, this:1:Month, last:2:Month:c
tense = last | this | next;  grain = Day | Week | Month | Quarter | Year
```

`@sisenseInternal` exports are renamed in the barrel (`sisense-internal.ts:92-104`): `CATALOGUE_ORDER` → `TIME_FRAME_CATALOGUE_ORDER`, `LEVEL_FRAMES` → `TIME_FRAME_LEVEL_FRAMES`, `RANGE_GRAINS` → `TIME_FRAME_RANGE_GRAINS`, `specKey` → `timeFrameSpecKey`, `RelativeSpec` → `TimeFrameSpec`, `RangeGrain` → `TimeFrameGrain`, `Tense` → `TimeFrameTense`; `DEFAULT_TIME_FRAME_KEYS`, `readTimeFramesInput` and `resolveTimeFrameKey` keep their names.

### `components/` subsystems

| Subsystem        | Files                                                                                                                                                                                                                                      | Role                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| Field primitives | `field.tsx`, `selector.tsx`, `dropdown.tsx`, `icons.tsx`, `design-tokens.ts`, `field-palette.ts`, `use-hover.ts`, `use-dismiss.ts`, `use-field-id.ts`                                                                                      | Trigger field, listbox, size and radius steps, palette variables   |
| Panel chrome     | `filter-widget-panel.tsx`, `panel-*-input.tsx`, `panel-between-inputs.tsx`                                                                                                                                                                 | Styled panel, footer buttons and inputs shared by drill-in panels  |
| List             | `filter-select.tsx`, `trigger-label.ts`, `use-trigger-label.ts`, `fit-names.ts`, `member-label.ts`                                                                                                                                         | Searchable members select and its `+N` trigger label               |
| Date list        | `period-filter.tsx`, `drill-choice-list.tsx`                                                                                                                                                                                               | Level screen plus members list with Apply and Cancel               |
| Calendar         | `date-picker-filter.tsx`, `calendar-grid.tsx`, `calendar-keys.ts`, `calendar-a11y.ts`, `date-picker-members.ts`                                                                                                                            | Day calendar, members ↔ masked text                                |
| Date entry       | `masked-date-input.tsx`, `date-entry.tsx`, `date-text.ts`, `use-date-mask.ts`                                                                                                                                                              | Locale date mask and typed entry                                   |
| Date range       | `date-range-picker-filter.tsx`, `date-range-calendar-grid.tsx`, `range-date.ts`                                                                                                                                                            | From/To draft ↔ `DateRangeFilter`                                  |
| Number range     | `number-range-filter.tsx`, `number-range.ts`                                                                                                                                                                                               | Min/Max fields and slider ↔ numeric filter                         |
| Condition        | `condition-filter.tsx` (router), `condition-filter-{text,numeric,date}.tsx`, `condition-{text,numeric,date}.ts`, `condition-filter-shell.tsx`, `condition-filter-layout.tsx`, `use-condition-filter-panel.ts`, `condition-member-hints.ts` | Draft ↔ filter per value type, AND/OR chaining                     |
| Rank             | `rank-filter.tsx`, `rank.ts`, `use-rank-filter-panel.ts`, `panel-count-input.tsx`                                                                                                                                                          | Top/Bottom N draft ↔ `RankingFilter`                               |
| Chips            | `chips.tsx`, `chips-layout.ts`                                                                                                                                                                                                             | Generic single-select chips, `line`/`wrap`/`stack` plan, `+N` menu |

Each `*.ts` beside a `*-filter.tsx` is the pure draft ↔ filter mapping; its `isEditable…Filter` guard decides whether the dropdown shows the control or the "cannot be edited here" note.

## How it connects

- `Widget` → `CommonWidget` renders it for `widgetType: 'filter'`; see [Widget](./widget-component.md).
- In a dashboard, `useCommonFilters` resolves each dimension's linked filter, injects `filter` (and `dimensions[i].filter`), appends opted-in dashboard filters to `parentFilters`, and wraps `onChange` so `'filter/changed'` writes the dashboard filter of the dimension at `payload.index` (`packages/sdk-ui/src/domains/dashboarding/common-filters/use-common-filters.tsx:94-157`). Adoption rules and `excludedDateLevels` are in [Common filters](../sdk-ui-dashboarding/common-filters.md).
- `'dateLevel/changed'` becomes a widget-prop delta that swaps `attribute` — on a widget with `dimensions`, `{ dimensions, attribute }` with the dimension at `payload.index` re-levelled and the first mirrored onto `attribute` (`packages/sdk-ui/src/domains/widgets/event-to-delta.ts:67-87`) — and `Dashboard` re-emits it as `'widget/dateLevelChanged'`, with `index` when the event has one (`dashboarding/dashboard.tsx:276-286`); `'filter/changed'` produces no delta (`event-to-delta.ts:63`).
- Height fit: `onFitHeightChange` — reported for every filter type once a host sets `fitHeight`, not chips alone (`filter-widget.tsx:140`) — is consumed by `useChipsHeightFit` (`dashboarding/components/editable-layout/use-chips-height-fit.ts:27`); see [Editable layout](../sdk-ui-dashboarding/editable-layout.md).
- Members come from `useGetFilterMembersInternal`, data span from `useGetAttributeStats`, selection helpers from `domains/filters/shared/members-filter-selection`.
- Header: `useWidgetHeaderTitle` and `useWidgetHeaderMenu`; see [Widget header](./widget-header.md).
- Fusion DTO type `'filter'` ↔ props: [WidgetModel](./widget-model.md). A dashboard filter becomes a filter widget through [Convert a filter into a widget](../sdk-ui-dashboarding/convert-filter-to-widget.md).

## Invariants and traps

1. `PeriodFilter` (`components/period-filter.tsx`) is the date variant of the **list**, not `filterType: 'period'`. `'period'` is Time Frame and renders `TimeFrameFilter`.
2. Event order is load-bearing. List, calendar, range and Time Frame emit `dateLevel/changed` before `filter/changed` (`filter-widget-dropdown.tsx:522-558`, `:1089-1140`), because hosts drop a selection captured against the old level. Condition and Rank emit the filter first (`publishConditionFilter`, `:495`), because a preceding level event remounts some hosts and loses the Apply.
3. The level is read from the linked filter when it has one, and from `attribute` only as a fallback (`:329-346`): some hosts forward filter updates but drop `dateLevel/changed`.
4. The restriction is derived from `dimensionFilters`, never `parentFilters` (`:577`), and is attached only to selections that mean "everything" (`excludeMembers`); an include selection carries none (`dimension-restriction.ts:49`). The members query strips it again (`withoutBackgroundFilter`, `filter-widget-dropdown.tsx:681`), or the list narrows itself for good.
5. The members-rebuild effect skips condition, rank, range and Time Frame modes (`:613`); without the guard a grain move overwrites the just-published filter with an empty `MembersFilter`.
6. `getEffectiveMultiselect` ignores the filter's `enableMultiSelection`: the flag is not serialised to JAQL and reads back as `true` (`:158-183`).
7. `readTimeFramesInput` drops unknown keys, reorders by `CATALOGUE_ORDER`, and returns the default 11 when fewer than two valid keys remain; `withoutClaimedGrains` runs after it and can return fewer than two frames or none (`time-frame/time-frame-jaql.ts:69`).
8. `Last N days` with N ≥ 2 includes today (`offset: 0`); every other `Last N` excludes the current period (`offsetOf`, `time-frame-jaql.ts:87`). `filterToTimeFrame` reverses this exactly.
9. Auto height applies only to chips controls and to a row of several dimensions, with the widget's own container (`filter-widget.tsx:108-115`); `styleOptions.isAutoHeight` is ignored otherwise. The floor is 64 px (`AUTO_HEIGHT_MIN_BODY`, `:27`). `containerless` returns the control without `WidgetContainer` (`:256`): header, title editor and height are then the host's.
10. The auto title is emitted once per `attribute.expression`, not per name (`:178-191`), so a granularity change does not rename the widget and its linked filter tile. A widget with `dimensions` emits none.
11. The container background defaults to `themeSettings.filter.panel.backgroundColor`, and an inner `ThemeProvider` restores `chart.backgroundColor` for the control (`:261-276`).
12. Colour comes from the theme (`filter-widget-theme.ts`); size, radius and alignment are fixed defaults (`FILTER_WIDGET_DESIGN_DEFAULTS`), validated against their token sets because they arrive from persisted host payloads (`filter-widget-design.ts:177-195`).
13. In a dashboard the header of a filter widget with `showTitleInViewMode: false` is hidden outside edit mode (`withFilterWidgetTitleBar`, `dashboarding/filter-widget-title-bar.ts:12`, applied at `use-composed-dashboard.tsx:427`); an absent setting — every widget saved before it existed — keeps the header in both modes.
14. Deviation: `components/index.ts:4` states nothing in the folder imports from the folder above, but `components/field-palette.ts:33-34` and `components/chips.tsx:31` import `../filter-widget-theme` and `../types`.

## Related

- [Widget](./widget-component.md) - dispatcher and the widget change-event union
- [Widget header](./widget-header.md) - title editing and header menu
- [WidgetModel](./widget-model.md) - Fusion `'filter'` widget DTO ↔ `FilterWidgetProps`
- [Common filters](../sdk-ui-dashboarding/common-filters.md) - linking, adoption, `excludedDateLevels`
- [Convert a filter into a widget](../sdk-ui-dashboarding/convert-filter-to-widget.md) - filter → filter widgets
- [Filters](../sdk-data/filters.md) - the filter classes each control publishes
