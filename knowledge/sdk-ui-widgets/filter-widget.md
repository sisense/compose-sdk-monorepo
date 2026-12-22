---
type: Component
title: FilterWidget
description: The dashboard-embeddable row of filter controls, one per dimension, its seven filter types and their controls, the Time Frame catalogue, the dimension restriction it publishes, its theming, and the change events that link it to a dashboard filter.
resource: packages/sdk-ui/src/domains/widgets/components/filter-widget
tags: [sdk-ui, widgets, component, filters, filter-widget]
---

## Purpose

`FilterWidget` renders a compact control (list, calendar, range, Time Frame, condition, rank or chips) per dimension, each under a label, in a row, and reports the filter the reader builds through one `onChange` channel. The dimensions are its `dimensions` (`@beta`), each with its own type, settings and filter, or the one its top-level `attribute` props describe — drawn the same way, as a row of one. Inside a dashboard the common-filters layer injects `filter` (one per dimension) and `onChange`, so the widget edits one dashboard filter per dimension, linked by `filterWidgetOptions.filterIds[i]`; standalone, the caller owns both.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/widgets/components/filter-widget/`.

| What               | Where                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component          | `FilterWidget` (`@alpha`, `public-api/alpha.ts#FilterWidget`) — `filter-widget.tsx#FilterWidget`                                                                                                                                                                                                                                                                                                                                                                 |
| Props and types    | `FilterWidgetProps` `types.ts#FilterWidgetProps`, `#FilterWidgetFilterType`, `#FilterWidgetStyleOptions`, `#FilterWidgetControlStyleOptions`, `#FilterWidgetControlSize`, `…CornerRadius` `#FilterWidgetControlCornerRadius`, `…AlignHorizontal` `#FilterWidgetControlAlignHorizontal`, `…AlignVertical` `#FilterWidgetControlAlignVertical` — `types.ts` (all `@beta`, `public-api/beta.ts#FilterWidgetProps`)                                                  |
| Type labels        | `filterWidgetFilterTypeLabels` (`@alpha`, `public-api/alpha.ts#filterWidgetFilterTypeLabels`) — `types.ts#filterWidgetFilterTypeLabels`                                                                                                                                                                                                                                                                                                                          |
| Several dimensions | `FilterWidgetRow` — `filter-widget-row.tsx#FilterWidgetRow`; `#FILTER_WIDGET_ROW_GAP`, `…_PADDING` `#FILTER_WIDGET_ROW_PADDING`, `…_FIELD_WIDTH` `#FILTER_WIDGET_ROW_FIELD_WIDTH`, `…_RANGE_WIDTH` `#FILTER_WIDGET_ROW_RANGE_WIDTH` (not exported). `FilterWidgetDimension` — `types.ts#FilterWidgetDimension` (`@beta`, `public-api/beta.ts#FilterWidgetDimension`); `FilterWidgetProps.dimensions` `types.ts#dimensions`, `#showTitleInViewMode`, `#renderKey` |
| Dimension access   | `getFilterWidgetDimensions` `filter-widget-dimensions.ts#getFilterWidgetDimensions`, `#withFilterWidgetDimension`, `#getFilterWidgetRowItemKind` — `filter-widget-dimensions.ts` (not exported)                                                                                                                                                                                                                                                                  |
| Control host       | `FilterWidgetDropdown` — `filter-widget-dropdown.tsx#FilterWidgetDropdown`; `#getEffectiveMultiselect`, `#asSingleSelectionMembers` (not exported from the package)                                                                                                                                                                                                                                                                                              |
| Empty state        | `FilterWidgetSetup` — `filter-widget-setup.tsx#FilterWidgetSetup` (not exported)                                                                                                                                                                                                                                                                                                                                                                                 |
| Chips predicates   | `isChipsControl` `chips-control.ts#isChipsControl`, `#isTimeFrameChipsControl` — `chips-control.ts` (not exported)                                                                                                                                                                                                                                                                                                                                               |
| Value chips        | `ValueChips` `value-chips.tsx#ValueChips`, `#selectedChipKey` — `value-chips.tsx` (not exported)                                                                                                                                                                                                                                                                                                                                                                 |
| Restriction        | `asBackgroundFilter` `dimension-restriction.ts#asBackgroundFilter`, `#withBackgroundFilter`, `#withoutBackgroundFilter` — `dimension-restriction.ts` (not exported)                                                                                                                                                                                                                                                                                              |
| Theme              | `filterWidgetThemeColors` `filter-widget-theme.ts#filterWidgetThemeColors`, `#resolveFilterWidgetPalette` (not exported); `#filterWidgetThemeColorsFromDesignSettings`, `#getFilterWidgetControlDefaults` (`@sisenseInternal`, `sisense-internal.ts#filterWidgetThemeColorsFromDesignSettings`) — `filter-widget-theme.ts`                                                                                                                                       |
| Design             | `FILTER_WIDGET_DESIGN_DEFAULTS` `filter-widget-design.ts#FILTER_WIDGET_DESIGN_DEFAULTS`, `#extractFilterWidgetControlStyle`, `#resolveFilterWidgetControlStyle`, `#membersFilterWidgetDesign` — `filter-widget-design.ts` (not exported)                                                                                                                                                                                                                         |
| Renderer           | `CommonWidget`, as the `filter` family host — `../common-widget/common-widget.tsx#FAMILY_HOSTS`                                                                                                                                                                                                                                                                                                                                                                  |

## Contract

### Change events

`FilterWidgetProps.onChange` (`@internal`, `types.ts#onChange`) takes a `FilterWidgetChangeEvent` (`packages/sdk-ui/src/domains/widgets/change-events.ts#FilterWidgetChangeEvent`, not exported from the package):

```text
{ type: 'filter/changed'; payload: { filter: Filter | null; index?: number } }      filter-widget.tsx#onFilterUpdate; row: filter-widget-row.tsx#onFilterUpdate
{ type: 'dateLevel/changed'; payload: { attribute: Attribute; index?: number } }     filter-widget.tsx#onDateLevelChange; row: filter-widget-row.tsx#onDateLevelChange
{ type: 'filterDisabled/changed'; payload: { disabled: boolean; index?: number } }  row: filter-widget-row.tsx#onToggleDisabled
{ type: 'title/changed'; payload: { title: string } }               header editor only
```

`payload.filter` is `null` when a Time Frame is cleared (`filter-widget-dropdown.tsx#publishTimeFrameFilter`); the Condition, Rank and Range callbacks accept `null` too. The list and chips controls publish an include-all `MembersFilter` instead.

`index` is the dimension's place in the row, sent by every widget, as every widget draws the row: a widget without `dimensions` sends `index: 0` (`change-events.ts#FilterWidgetDateLevelChangedEvent`, `#FilterWidgetFilterChangedEvent`). The consumers read an absent `index` as `0`, so events from an older bundle still resolve.

### Several dimensions

Every widget with a dimension renders `FilterWidgetRow` (`filter-widget.tsx#FilterWidget`) over `getFilterWidgetDimensions` — its `dimensions`, or one read from the top-level props — and no code path draws a lone control instead; a widget with no dimension yet (no `attribute.expression`, `#hasDimension`) draws the empty state through `FilterWidgetDropdown` (`emptyState`, `onSetup`). The row draws each dimension's `FilterWidgetDropdown` (`inRow`) under a label with its name, in order, wrapping to the widget's width — 24 px apart, 16 px from the edge; a dropdown takes 200 px, a range 400 px (the widget's width when less), chips what all their values need, side by side, but never under 200 px (the widget's width when less) and never more: chips that fit beside the others share the line at that width, chips that do not take a line of their own, up to the widget's width (`getFilterWidgetRowItemKind`). A chips control reports that width from its out-of-sight measure row, which holds every chip but not `+N`, so what it shows now does not size it. A label never widens its filter: it has no width of its own to offer (`width: 0; min-width: 100%`) and ends with an ellipsis at the control's width, as over a dropdown. Align places the whole row; each control sits top-left in its own box. The label is the accessible name of its filter's `role="group"` (`filter-widget/filter-widget-row.tsx#role`).

- With `dimensions` set (a non-empty list), the top-level `attribute`, `filter`, `filterType`, `isMultiselect`, `timeFrames`, `showAsChips`, `rankBy` and `excludedDateLevels` are ignored; every dimension carries its own. A label without `label` is the attribute's name. `parentFilters`, `dimensionFilters` and `styleOptions` apply to every dimension.
- Code that reads or changes a dimension goes through `getFilterWidgetDimensions` — the only place that tells the two shapes apart: a widget without `dimensions` (or with an empty list) is a list of one, read from the top-level props — and `withFilterWidgetDimension`, which always writes `dimensions[i]`: a widget without them gets the list of its one dimension. A new first `attribute` is mirrored onto the top-level `attribute`, which stays the widget's identity.
- The title is the designer's alone, for every widget: none is taken from a dimension or from `attribute` (`filter-widget.tsx#headerConfigWithTitle`), and no `title/changed` auto-title is emitted.
- `onReady` fires once every filter has reported ready, counted by each filter's key (`renderKey`, else expression, granularity and place): a filter remounted under a new key must report again, a key that left the row is dropped as soon as the row changes, and a row left with every filter ready — the one still loading was removed — reports from that change (`filter-widget-row.tsx#FilterWidgetRow`).
- The on/off switch (`toggleVisible`, `@sisenseInternal`, default `false`, `types.ts#toggleVisible`): with it, every dimension whose `filter` is set and not locked gets the panel's switch (`SisenseSwitchButton`, `domains/filters/components/common/switch.tsx#SisenseSwitchButton`) at the end of its label line (`filter-widget-row.tsx#canToggle`); a locked filter that is off gets it inert (next item). Its state is the filter's `config.disabled`, read, never stored: a flip only reports `filterDisabled/changed` with the dimension's `index` (`filter-widget.tsx#onToggleDisabled`), and whoever owns the filter writes the flag — `widgetChangeEventToDelta` returns `{}` for it. Shown on the filter's hover and `:focus-within`, always while off (`filter-widget-row.tsx#RowItem`, by opacity so it stays in the tab order); `role="switch"`, `aria-checked`, the panel's stable name `filterTile.toggleSwitch` and the tooltip `filterWidget.switch.disable` / `…enable` as its description; Space and Enter toggle; hit area at least 24 × 24 (`#SWITCH_HIT_SIZE`); ON track the palette's `accent`, OFF track and an off filter's label the secondary ink. Test ids `filter-widget-row-switch-<index>` with `data-state` `on` / `off`. The switch sits over the label line's end (`#SWITCH_ROOM` kept clear of the label), so the row's height does not change. A filter that is off is drawn off whether or not the switch shows: the row passes `disabled` to its control (`FilterWidgetDropdown`, `filter-widget-dropdown.tsx#disabled`), which draws every control in its own disabled look — value still readable, no focus, nothing opens, clears or drags: the List, date List, Calendar, Condition, Rank and Time Frame fields, a Range's fields and slider (the numeric slider's handles leave the tab order, `components/number-range-filter.tsx#sliderOn`), and value or Time Frame chips; chips (`components/chips.tsx#disabled`) are native disabled buttons on the muted surface, the selected one's ring in the secondary ink.
- A locked filter (`config.locked`, `filter-widget-row.tsx#isLocked`) is read-only in the widget for every user: a 12 px padlock right after its label, in the label's ink (`components/icons.tsx#LockIcon`, `role="img"`, named `filterWidget.lock.locked`, never focusable), and its control drawn through the off state's `disabled` path above — never the Selector's own `locked` prop, a focusable hint look Rank uses. On, it shows no switch, on hover either; off, with `toggleVisible`, its OFF switch is always shown but inert — native disabled, out of the tab order, no tooltip, no event (`filter-widget-row.tsx#hasInertSwitch`); without `toggleVisible` it has none, as any off filter. The label keeps its colour rule (secondary only while off). The line is a flex box (`filter-widget-row.tsx#labelLineStyle`), so a long name ends with an ellipsis and the lock stays shown after it. Each dimension's lock is its own. A dimension the host marks `isFilterPlaceholder` (`@sisenseInternal`, `types.ts#isFilterPlaceholder`) — its `filter` only a stand-in while the host has none, which must still reach the control so a removed selection clears — gets neither a switch nor a lock, whatever the stand-in's flags. The widget's own rebuilds — the attribute moved, Multi-select turned off, chips dropping a value no longer offered, a date-panel or calendar level move — carry `locked` with `disabled` (`filter-widget-dropdown.tsx#FilterWidgetDropdown`), so a host that stores what it is given never unlocks a filter; whether a locked filter is written at all is the dashboard's call ([Common filters](../sdk-ui-dashboarding/common-filters.md), invariant 6), and a designer's tool such as an editor preview may still write it. Test ids `filter-widget-row-lock-<index>`, and `data-locked` `true` / `false` on `filter-widget-row-item-<index>`.
- `onValuesCountChange(count, index)` carries the dimension's place; `onContentHeightChange` reports the height of the whole row, every line included, and only once every filter in it has reported its own (`filter-widget-row.tsx#itemKeys`) — value chips report only when they are on screen, so a row is never fitted to the List a chips dimension shows while its values load.

### Filter type to control

Resolved in `FilterWidgetDropdown` from `filterType` and the attribute's value type (`getFilterAttributeValueType`, `filter-widget-dropdown.tsx#attributeValueType`). A type the attribute cannot carry falls through to the list.

| `filterType`          | Attribute               | Control (JSX at `filter-widget-dropdown.tsx`)               | Publishes                                      |
| --------------------- | ----------------------- | ----------------------------------------------------------- | ---------------------------------------------- |
| `'members'` (default) | text, numeric           | `#FilterSelect`                                             | `MembersFilter`                                |
| `'members'`           | datetime                | `#PeriodFilter` (level + members, Apply)                    | `MembersFilter` at the drafted level           |
| `'calendar'`          | datetime                | `#DatePickerFilter`                                         | `MembersFilter` at Days                        |
| `'range'`             | datetime                | `#DateRangePickerFilter`                                    | `DateRangeFilter` at Days                      |
| `'range'`             | numeric                 | `#NumberRangeFilter`                                        | numeric filter                                 |
| `'period'`            | datetime                | `#TimeFrameFilter`, or `#TimeFrameChips` when `showAsChips` | `RelativeDateFilter` at the frame's grain      |
| `'condition'`         | text, numeric, datetime | `#ConditionFilter`                                          | text, numeric or date condition filter         |
| `'rank'`              | any                     | `#RankFilter` (measure from `rankBy`)                       | `RankingFilter`                                |
| `'chips'`             | text, numeric           | `#ValueChips` (first 50 values, single select)              | `MembersFilter`, `enableMultiSelection: false` |

Members query: `useGetFilterMembersInternal` with `count: 50` (`QUERY_MEMBERS_COUNT`, `#QUERY_MEMBERS_COUNT`), search debounced by 300 ms (`#debouncedSetSearchFilter`), next page at 75 % scroll (`LIST_SCROLL_LOAD_MORE_THRESHOLD`, `#LIST_SCROLL_LOAD_MORE_THRESHOLD`).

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
  filterWidget.chips.listboxLabel, filterWidget.chips.moreValues, filterWidget.lock.locked,
  filterWidget.lock.lock, filterWidget.lock.unlock (the widget menu's Lock / Unlock filter captions)
CSS custom properties: --csdk-fw-*   (components/field-palette.ts#VAR)
```

### Time Frame (`time-frame/`)

| File                       | Holds                                                                                                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `time-frame-catalogue.ts`  | `time-frame/time-frame-catalogue.ts#RelativeSpec`, `#LEVEL_FRAMES` (47 frames), `#CATALOGUE_ORDER`, `#DEFAULT_TIME_FRAME_KEYS`, `#specKey`, `#resolveTimeFrameKey`, `#readTimeFramesInput` |
| `time-frame-jaql.ts`       | `time-frame/time-frame-jaql.ts#timeFrameToFilter`, `#filterToTimeFrame`, `#offsetOf`, `#countOf`, `#withoutClaimedGrains`                                                                  |
| `time-frame-arithmetic.ts` | `time-frame/time-frame-arithmetic.ts#resolveRelative`, `#startOfGrain`, `#addGrains`: the dates a frame covers today, for previews and tooltips                                            |
| `time-frame-filter.tsx`    | `time-frame/time-frame-filter.tsx#TimeFrameFilter`, `#PreviewBar`                                                                                                                          |
| `time-frame-chips.tsx`     | `time-frame/time-frame-chips.tsx#TimeFrameChips`, an adapter over `components/chips.tsx`                                                                                                   |

Frame key, the persisted identity of a frame (`FilterWidgetProps.timeFrames`):

```text
tense:count:grain[:c]      e.g. last:7:Day, this:1:Month, last:2:Month:c
tense = last | this | next;  grain = Day | Week | Month | Quarter | Year
```

`@sisenseInternal` exports are renamed in the barrel (`sisense-internal.ts#TIME_FRAME_CATALOGUE_ORDER`): `CATALOGUE_ORDER` → `TIME_FRAME_CATALOGUE_ORDER`, `LEVEL_FRAMES` → `TIME_FRAME_LEVEL_FRAMES`, `RANGE_GRAINS` → `TIME_FRAME_RANGE_GRAINS`, `specKey` → `timeFrameSpecKey`, `RelativeSpec` → `TimeFrameSpec`, `RangeGrain` → `TimeFrameGrain`, `Tense` → `TimeFrameTense`; `DEFAULT_TIME_FRAME_KEYS`, `readTimeFramesInput` and `resolveTimeFrameKey` keep their names.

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
- In a dashboard, `useCommonFilters` resolves each dimension's linked filter, injects `filter` (and `dimensions[i].filter`), appends opted-in dashboard filters to `parentFilters`, and wraps `onChange` so `'filter/changed'` writes the dashboard filter of the dimension at `payload.index` (`packages/sdk-ui/src/domains/dashboarding/common-filters/use-common-filters.tsx#setLink`). When something else changed a dimension's filter into one its `filterType` cannot show — a selection in a chart, a restored default — the dimension gets the `filterType` (and `rankBy`) that shows it, written into the widget in the same change as the filters, so it stays when the filter is cleared. Adoption, following and `excludedDateLevels` are in [Common filters](../sdk-ui-dashboarding/common-filters.md).
- While the Sisense instance allows it (`app.settings.filterWidgetCreateOnSelectionEnabled`: filter widgets and their create-on-selection switch both on) — and never inside a jump-to-dashboard popup or while edit mode applies changes as a batch, see [Composed dashboard](../sdk-ui-dashboarding/composed-dashboard.md) — a selection on a field no dimension shows adds a List dimension to the first filter widget a selection created before — marked by `style.createdByCrossFiltering: true` — that is not locked, or creates one, first in the layout, without a title bar in view mode and ignoring the dashboard filters ([Common filters](../sdk-ui-dashboarding/common-filters.md)). In a persisted dashboard a filter widget's dimensions and types are saved for every user role, through the filter widget persistence strategy ([Persistence manager](../sdk-ui-dashboarding/persistence-manager.md)).
- `'dateLevel/changed'` becomes a widget-prop delta that swaps `attribute` — on a widget with `dimensions`, `{ dimensions, attribute }` with the dimension at `payload.index` re-levelled and the first mirrored onto `attribute` (`packages/sdk-ui/src/domains/widgets/event-to-delta.ts#widgetChangeEventToDelta`) — and `Dashboard` re-emits it as `'widget/dateLevelChanged'`, with `index` when the event has one (`dashboarding/dashboard.tsx#onWidgetChangeEvent`); `'filter/changed'` produces no delta (`widgets/event-to-delta.ts#widgetChangeEventToDelta`).
- Height fit: `onFitHeightChange` — reported for every filter type once a host sets `fitHeight`, not chips alone (`filter-widget.tsx#reportsFitHeight`) — is consumed by `useChipsHeightFit` (`dashboarding/components/editable-layout/use-chips-height-fit.ts#useChipsHeightFit`); see [Editable layout](../sdk-ui-dashboarding/editable-layout.md).
- Members come from `useGetFilterMembersInternal`, data span from `useGetAttributeStats`, selection helpers from `domains/filters/shared/members-filter-selection`.
- Header: `useWidgetHeaderTitle` and `useWidgetHeaderMenu`; see [Widget header](./widget-header.md).
- NLQ JSON (the AI tools' dashboard format): `translateFilterWidgetToJSON` / `translateFilterWidgetFromJSON` (`packages/sdk-ui/src/modules/analytics-composer/nlq-v3-translator/widget/helpers/translate-filter-widget.ts#translateFilterWidgetToJSON`, `#translateFilterWidgetFromJSON`) write the settings only — attribute or `dimensions`, filter type, multiselect, frames, chips, `rankBy`, `dimensionFilters` (or `parentFilters` when there are none) as `filters` — never `filter`: the selection travels in the dashboard filters. A widget with `dimensions` is written by its dimensions alone and read back with the top level taken from the first. The link to the dashboard filters goes in `widgetsOptions[id].filterWidgetOptions.filterIndexes`, one entry per dimension: the index of its filter in the dashboard JSON `filters`, or `null` (`packages/sdk-ui/src/modules/analytics-composer/nlq-v3-translator/dashboard/translate-dashboard-from-json.ts#translateWidgetsOptionsFromJSON`); a link to an entry the merge of dashboard filters dropped reads back as none; without one, the widget adopts by attribute.

  ```json
  {
    "filters": [
      { "function": "filterFactory.members", "args": ["DM.Commerce.Gender", ["Female"]] },
      { "function": "filterFactory.members", "args": ["DM.Commerce.Condition", ["Used"]] }
    ],
    "widgetsOptions": {
      "fw-row": { "filterWidgetOptions": { "filterIndexes": [0, null, 1] } }
    }
  }
  ```

- Fusion DTO type `'filter'` ↔ props: [WidgetModel](./widget-model.md). A dashboard filter becomes a filter widget through [Convert a filter into a widget](../sdk-ui-dashboarding/convert-filter-to-widget.md).

## Invariants and traps

1. `PeriodFilter` (`components/period-filter.tsx`) is the date variant of the **list**, not `filterType: 'period'`. `'period'` is Time Frame and renders `TimeFrameFilter`.
2. Event order is load-bearing. List, calendar, range and Time Frame emit `dateLevel/changed` before `filter/changed` (`filter-widget-dropdown.tsx#publishRangeFilter`, `#handleDateClearFilter`), because hosts drop a selection captured against the old level. Condition and Rank emit the filter first (`publishConditionFilter`, `#publishConditionFilter`), because a preceding level event remounts some hosts and loses the Apply.
3. The level is read from the linked filter when it has one, and from `attribute` only as a fallback (`#levelCarrier`): some hosts forward filter updates but drop `dateLevel/changed`.
4. The restriction is derived from `dimensionFilters`, never `parentFilters` (`#backgroundFilter`), and is attached only to selections that mean "everything" (`excludeMembers`); an include selection carries none (`dimension-restriction.ts#restriction`). The members query strips it again (`withoutBackgroundFilter`, `filter-widget-dropdown.tsx#queryFilter`), or the list narrows itself for good.
5. The members-rebuild effect skips condition, rank, range and Time Frame modes (`#FilterWidgetDropdown`); without the guard a grain move overwrites the just-published filter with an empty `MembersFilter`.
6. `getEffectiveMultiselect` ignores the filter's `enableMultiSelection`: the flag is not serialised to JAQL and reads back as `true` (`#getEffectiveMultiselect`).
7. `readTimeFramesInput` drops unknown keys, reorders by `CATALOGUE_ORDER`, and returns the default 11 when fewer than two valid keys remain; `withoutClaimedGrains` runs after it and can return fewer than two frames or none (`time-frame/time-frame-jaql.ts#withoutClaimedGrains`).
8. `Last N days` with N ≥ 2 includes today (`offset: 0`); every other `Last N` excludes the current period (`offsetOf`, `time-frame-jaql.ts#offsetOf`). `filterToTimeFrame` reverses this exactly.
9. Which filter widgets get auto height is the host's rule — a dashboard sets it for chips controls only (`dashboarding/utils.ts#isAutoHeightEnabled`); the widget follows `styleOptions.isAutoHeight` whatever its filter type, with its own container (`filter-widget.tsx#isAutoHeight`). The floor is 64 px (`AUTO_HEIGHT_MIN_BODY`, `#AUTO_HEIGHT_MIN_BODY`). `containerless` returns the control without `WidgetContainer` (`#FilterWidget`): header, title editor and height are then the host's.
10. No widget names itself: a widget without a title has an empty header title, so neither a field nor a granularity change renames it or its linked filter tile (`#headerConfigWithTitle`).
11. The container background defaults to `themeSettings.filter.panel.backgroundColor`, and an inner `ThemeProvider` restores `chart.backgroundColor` for the control (`#filterPanelBackground`).
12. Colour comes from the theme (`filter-widget-theme.ts`); size, radius and alignment are fixed defaults (`FILTER_WIDGET_DESIGN_DEFAULTS`), validated against their token sets because they arrive from persisted host payloads (`filter-widget-design.ts#merged`).
13. In a dashboard the header of a filter widget is hidden outside edit mode unless `showTitleInViewMode` is `true` (`withFilterWidgetTitleBar`, `dashboarding/filter-widget-title-bar.ts#withFilterWidgetTitleBar`, applied at `dashboarding/use-composed-dashboard.tsx#widgetsWithTitleBar`); an absent setting — every widget saved before it existed — reads as off.
14. Deviation: `components/index.ts` states nothing in the folder imports from the folder above, but `components/field-palette.ts#filterWidgetThemeColors` and `components/chips.tsx#FilterWidgetControlAlignHorizontal` import `../filter-widget-theme` and `../types`.

## Related

- [Widget](./widget-component.md) - dispatcher and the widget change-event union
- [Widget header](./widget-header.md) - title editing and header menu
- [WidgetModel](./widget-model.md) - Fusion `'filter'` widget DTO ↔ `FilterWidgetProps`
- [Common filters](../sdk-ui-dashboarding/common-filters.md) - linking, adoption, `excludedDateLevels`
- [Convert a filter into a widget](../sdk-ui-dashboarding/convert-filter-to-widget.md) - filter → filter widgets
- [Filters](../sdk-data/filters.md) - the filter classes each control publishes
