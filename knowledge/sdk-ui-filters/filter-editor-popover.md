---
type: Component
title: Filter editor popover
description: The Apply/Cancel popover with its footer description and the embeddable FilterEditor behind it, the textual, numerical and datetime editors, their radio-selected condition sections, the editor context and config, and the shared select controls.
resource: packages/sdk-ui/src/domains/filters/components/filter-editor-popover
tags: [sdk-ui, filters, component, filter-editor, popover]
---

## Purpose

`FilterEditorPopover` edits one filter as a draft and hands the result back only on Apply. `FilterEditor` is the body without the popover chrome: it picks an editor by the attribute's value type, and each editor is a column of radio-selected sections where the selected section's draft is the filter.

## Entry point

Short paths are relative to `packages/sdk-ui/src/domains/filters/components/filter-editor-popover/`; a path that starts with `packages/` is relative to the repository root. Nothing in this directory is exported from the package: no entry in `public-api/` or `modules/internal/public-api/internal.ts` names it.

| What               | Where                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Popover            | `FilterEditorPopover` — `filter-editor-popover.tsx#FilterEditorPopover`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Editor             | `FilterEditor` — `filter-editor.tsx#FilterEditor`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Per-type editors   | `FilterEditorTextual` — `packages/sdk-ui/src/domains/filters/components/filter-editor-popover/filter-editor-textual.tsx#FilterEditorTextual`; `FilterEditorNumerical` — `packages/sdk-ui/src/domains/filters/components/filter-editor-popover/filter-editor-numerical.tsx#FilterEditorNumerical`; `FilterEditorDatetime` — `packages/sdk-ui/src/domains/filters/components/filter-editor-popover/filter-editor-datetime.tsx#FilterEditorDatetime`                                                                                                                                                                                              |
| Context            | `useFilterEditorContext` `filter-editor-context.tsx#useFilterEditorContext`, `#FilterEditorContextProvider`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Types              | `FilterEditorConfig` `types.ts#FilterEditorConfig`, `#RankingMeasureHost`, `#RankingMeasureRequest`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Predicates         | `isSupportedByFilterEditor` `utils.ts#isSupportedByFilterEditor`, `#isIncludeAllFilter`, `#isIncludeMembersFilter`, `#isExcludeMembersFilter`, `#isConditionalFilter`, `#isNumericBetweenFilter`, `#isRelativeDateFilterWithAnchor`, `#isRelativeDateFilterWithoutAnchor`                                                                                                                                                                                                                                                                                                                                                                      |
| Footer description | `FilterEditorFooterDescription` — `packages/sdk-ui/src/domains/filters/components/filter-editor-popover/filter-editor-footer-description.tsx#FilterEditorFooterDescription`; `getFilterEditorDescription` — `packages/sdk-ui/src/domains/filters/components/filter-editor-popover/filter-editor-description.ts#getFilterEditorDescription`; `FilterEditorDescription` — `packages/sdk-ui/src/domains/filters/components/filter-editor-popover/filter-editor-description.ts#FilterEditorDescription`; `formatRangeBound` — `packages/sdk-ui/src/domains/filters/components/filter-editor-popover/filter-editor-description.ts#formatRangeBound` |
| Toggle, layout     | `MultiSelectControl` — `multi-select-control.tsx#MultiSelectControl`; `FilterEditorContainer` — `filter-editor-container.tsx#FilterEditorContainer`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Hooks              | `useGetAttributeStats` — `hooks/use-get-attribute-stats.ts#useGetAttributeStats`; `useDatetimeFormatter` — `hooks/use-datetime-formatter.ts#useDatetimeFormatter`                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

## Contract

`FilterEditorPopover` props (`filter-editor-popover.tsx#FilterEditorPopoverProps`, all optional): `filter?: Filter | null`, `parentFilters`, `position` (`{ anchorEl, anchorOrigin?, contentOrigin? }`; by default the popover's top-right corner meets the anchor's top-left one, so it opens to the anchor's left), `onChange(filter)`, `onClose`, `defaultDataSource`, `dataSources`, `config`, and `emptyMembersIncludeAll` (default off), which it forwards to `FilterEditor`, and `readOnlyNote`: with it, the editor opens read-only, its content inert (set on the element by `#makeInert`, because React 18, which Fusion's runtime ships, drops an `inert` prop), dimmed and without pointer events, Apply disabled, and the note in the footer (`#ReadOnlyContent`, `#ReadOnlyNote`).

```ts
// types.ts#FilterEditorConfig
export type FilterEditorConfig = {
  multiSelect?: { visible?: boolean };
  ranking?: { visible?: boolean };
  membersOnlyMode?: boolean;
};
// types.ts#RankingMeasureHost
export type RankingMeasureHost = {
  pick: (request: RankingMeasureRequest) => void;
  onWaitingChange?: (waiting: boolean) => void;
};
```

`FilterEditor` (`filter-editor.tsx#FilterEditorProps`) takes a required `filter`, `onChange?: (filter: Filter | null) => void`, the same data-source and config props, `rankingMeasureHost`, which the popover does not forward, and `emptyMembersIncludeAll`. Context value and defaults (`filter-editor-context.tsx#FilterEditorContextValue`): `defaultDataSource: null`, `dataSources: []`, `parentFilters: []`, `membersOnlyMode: false`, `rankingVisible: true`, `emptyMembersIncludeAll: false`, `rankingMeasureHost?`. `FilterEditor` resolves `dataSources` as: the prop → `[defaultDataSource]` → a data source rebuilt from `filter.attribute.dataSource` → `[]` (`filter-editor.tsx#dataSourcesInternal`).

### Footer description

The popover footer reads the edited filter back next to Apply / Cancel, as Fusion does. `getFilterEditorDescription` derives it from the popover's `editedFilter` alone, not from the selected section, and `FilterEditorFooterDescription` renders it (test id `csdk-filter-editor-description`):

| Edited filter                                                         | Footer text (`filterEditor.description.*`)                                                         |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `null`, custom (not supported), include all                           | none                                                                                               |
| include members on a text or numeric field                            | `{{count}} selected` (`selectedCount_*`, plural); none when no member is active                    |
| numeric `From` + `To` (`isNumericBetweenFilter`)                      | `From {{from}} to {{to}}` (`range`), bounds formatted for the active language (`formatRangeBound`) |
| anything else on a text or numeric field (exclude, criteria, ranking) | `According to the condition` (`accordingToCondition`)                                              |
| date include members, relative without anchor, `isDateRangeFilter`    | none (a resolved date range is not computed yet)                                                   |
| any other date filter (exclude, is within, ranking)                   | `Showing:` (`showing`, muted) + `According to the condition`                                       |

The footer's keys, under `filterEditor.description` in `packages/sdk-ui/src/infra/translation/resources/en.ts` and every locale. The count picks its plural form by i18next's `_one` / `_few` / `_many` / `_other` suffixes:

```text
filterEditor.description.selectedCount         looked up with {{count}}; resolves to one of:
filterEditor.description.selectedCount_one     {{count}}
filterEditor.description.selectedCount_few     {{count}}
filterEditor.description.selectedCount_many    {{count}}
filterEditor.description.selectedCount_other   {{count}}
filterEditor.description.range                                       {{from}}, {{to}}
filterEditor.description.accordingToCondition
filterEditor.description.showing
```

### Editors and their sections

`getFilterAttributeValueType(filter.attribute)` (`packages/sdk-ui/src/domains/filters/shared/filter-attribute-value-type.ts#getFilterAttributeValueType`) returns `'text' | 'numeric' | 'datetime' | null`; `null` renders nothing inside the provider. Each editor's `getSelectedSection` picks the initial radio in the order below, first match wins. Sections marked ¹ are not rendered in `membersOnlyMode`.

| Section (`sections/`)                                                                                                      | Textual | Numerical | Datetime | Initially selected when                           | Builds                                                    |
| -------------------------------------------------------------------------------------------------------------------------- | :-----: | :-------: | :------: | ------------------------------------------------- | --------------------------------------------------------- |
| `NotSupportedSection` — `sections/not-supported-section.tsx#NotSupportedSection`                                           |    ✓    |     ✓     |    ✓     | `!isSupportedByFilterEditor` (a custom filter)    | nothing; rendered only in that case                       |
| `IncludeAllSection` — `sections/include-all-section.tsx#IncludeAllSection`                                                 |    ✓    |     ✓     |    ✓     | members filter with no members and no deactivated | `filterFactory.members(attribute, [], config)`            |
| `MembersSection` — `sections/members-section.tsx#MembersSection`                                                           |    ✓    |     ✓     |          | include-members filter                            | `filterFactory.members`, `excludeMembers: false`          |
| `DatetimeMembersSection` — `sections/datetime-members-section.tsx#DatetimeMembersSection`                                  |         |           |    ✓     | include-members filter                            | members at a chosen granularity; Days uses a calendar     |
| `DatetimeRelativeSection` — `sections/datetime-relative-section.tsx#DatetimeRelativeSection`                               |         |           |   ✓ ¹    | relative date filter without `anchor`             | `filterFactory.dateRelativeTo` / `dateRelative`           |
| `NumericRangeSection` — `sections/numeric-range-section.tsx#NumericRangeSection`                                           |         |    ✓ ¹    |          | numeric filter with `From` + `To` operators       | `filterFactory.between`                                   |
| `DatetimeRangeSection` — `sections/datetime-range-section.tsx#DatetimeRangeSection`                                        |         |           |   ✓ ¹    | `isDateRangeFilter`                               | `filterFactory.dateRange`                                 |
| `TextConditionSection` — `sections/text-condition-section.tsx#TextConditionSection`                                        |    ✓    |           |          | anything else                                     | exclude members, a text criteria filter, or a ranking     |
| `NumericConditionSection` — `sections/numeric-condition-section/numeric-condition-section.tsx#NumericConditionSection`     |         |     ✓     |          | anything else                                     | exclude members, a numeric criteria filter, or a ranking  |
| `DatetimeConditionSection` — `sections/datetime-condition-section/datetime-condition-section.tsx#DatetimeConditionSection` |         |           |    ✓     | anything else                                     | exclude members, "is within" (anchored relative), ranking |

Supporting files under `sections/`: `utils.ts` (`createExcludeMembersFilter` `sections/utils.ts#createExcludeMembersFilter`, `#getMembersWithDeactivated`, `#getMembersWithoutDeactivated`, `#getDeactivatedMembers`, `#getConfigWithUpdatedDeactivated`, `#withMembersLimitedToSelectionMode`, `#getRestrictedGranularities`), `types.ts` (`DatetimeLimits` `sections/types.ts#DatetimeLimits`), `common/granularities.ts` (`sections/common/granularities.ts#dateLevelGranularities`, `#granularities`), `common/days-calendar-props.ts` (`sections/common/days-calendar-props.ts#getDaysCalendarProps`), `datetime-condition-section/condition-forms/` (`sections/datetime-condition-section/condition-forms/datetime-exclude-condition-form.tsx#DatetimeExcludeConditionForm`, `sections/datetime-condition-section/condition-forms/datetime-is-within-condition-form.tsx#DatetimeIsWithinConditionForm`), `numeric-condition-section/utils.ts` (`sections/numeric-condition-section/utils.ts#createConditionalFilter`, `#validateInputValue`).

### Condition values

Condition ids are sdk-ui `FilterOption` strings (`packages/sdk-ui/src/domains/filters/components/criteria-filter-tile/criteria-filter-operations.ts#FilterOption`) plus the editor-only ids below. Only the `FilterOption` ids are keys of `CRITERIA_FILTER_MAP` and build through `CRITERIA_FILTER_MAP[condition].fn` (`sections/utils.ts#getCriteriaFilterBuilder`, `sections/ranking-condition/ranking-condition-utils.ts#createRankingFilter`). The editor-only ids are not keys of the map: `'isEmpty'` and `'isNotEmpty'` reuse the `EQUALS_TEXT` and `NOT_EQUALS_TEXT` entries (`sections/text-condition-section.tsx#getCriteriaFilterBuilder`), `'exclude'` builds a members filter through `createExcludeMembersFilter` (`sections/utils.ts#createExcludeMembersFilter`), and `'isWithin'` and the relative section call `filterFactory` directly (`sections/datetime-condition-section/condition-forms/datetime-is-within-condition-form.tsx#createIsWithinConditionFilterFilter`, `sections/datetime-relative-section.tsx#createRelativeFilter`).

```text
text     (sections/text-condition-section.tsx#TextCondition)  'exclude' | CONTAINS | NOT_CONTAIN | STARTS_WITH | NOT_STARTS_WITH | ENDS_WITH
         | NOT_ENDS_WITH | EQUALS_TEXT | NOT_EQUALS_TEXT | 'isEmpty' | 'isNotEmpty' | TOP | BOTTOM
numeric  (sections/numeric-condition-section/types.ts#NumericCondition)  'exclude' | EQUALS_NUMERIC | NOT_EQUALS_NUMERIC | LESS_THAN
         | LESS_THAN_OR_EQUAL | GREATER_THAN | GREATER_THAN_OR_EQUAL | TOP | BOTTOM
datetime (sections/datetime-condition-section/datetime-condition-section.tsx#DatetimeCondition)  'exclude' | 'isWithin' | TOP | BOTTOM
relative (sections/datetime-relative-section.tsx#RelativeFilterType) 'last' | 'this' | 'next'
position (sections/datetime-condition-section/condition-forms/datetime-is-within-condition-form.tsx#DatetimePosition)  'before' | 'after'
'isEmpty' / 'isNotEmpty' = EQUALS_TEXT / NOT_EQUALS_TEXT with value '' (sections/text-condition-section.tsx#getTextFilterCondition)
```

Ranking (`sections/ranking-condition/`): `RankingConditionControls` — `sections/ranking-condition/ranking-condition-controls.tsx#RankingConditionControls`; `createRankingFilter` `sections/ranking-condition/ranking-condition-utils.ts#createRankingFilter`, `#withoutRankingConditions`, `#isRankingCondition`, `#getRankingStateFromFilter`.

```text
QUERY_MEMBERS_COUNT = 50                 constants.ts#QUERY_MEMBERS_COUNT
LIST_SCROLL_LOAD_MORE_THRESHOLD = 0.75   constants.ts#LIST_SCROLL_LOAD_MORE_THRESHOLD
DEFAULT_RANKING_COUNT = 10               sections/ranking-condition/ranking-condition-utils.ts#DEFAULT_RANKING_COUNT
DEFAULT_DATETIME_RANKING_COUNT = 1       sections/ranking-condition/ranking-condition-utils.ts#DEFAULT_DATETIME_RANKING_COUNT
```

### Shared controls (`common/`)

| Control                                                        | Where                                                                                                                                                                                                                                                                          | Role                                                                  |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| `SelectableSection`                                            | `common/selectable-section.tsx#SelectableSection`                                                                                                                                                                                                                              | radio + content row; children may be `(select) => ReactNode`          |
| `Input`, `SearchInput`, `SmallLoader`                          | `common/input.tsx#Input`, `common/search-input.tsx#SearchInput`, `common/small-loader.tsx#SmallLoader`                                                                                                                                                                         | themed text input, search field, list loading indicator               |
| `ScrollWrapper`, `ScrollWrapperOnScrollEvent`                  | `common/scroll-wrapper.tsx#ScrollWrapper`, `#ScrollWrapperOnScrollEvent`                                                                                                                                                                                                       | scroll container reporting `{ top, direction }`                       |
| `SingleSelect`                                                 | `common/select/single-select.tsx#SingleSelect`                                                                                                                                                                                                                                 | plain dropdown (conditions, granularities)                            |
| `SearchableSingleSelect`                                       | `common/select/searchable-single-select.tsx#SearchableSingleSelect`                                                                                                                                                                                                            | dropdown with search and paged list                                   |
| `SearchableMultiSelect`                                        | `common/select/searchable-multi-select.tsx#SearchableMultiSelect`                                                                                                                                                                                                              | multi dropdown with search, Select All / Clear All                    |
| `MembersListSelect`                                            | `common/select/members-list-select.tsx#MembersListSelect`                                                                                                                                                                                                                      | the two searchable selects wired to the member query                  |
| Select primitives                                              | `common/select/base.tsx#SelectField`, `common/select/single-select-item.tsx#SingleSelectItem`, `common/select/multi-select-item.tsx#MultiSelectItem`, `common/select/searchable-select-content.tsx#SearchableSelectContent`, `common/select/utils.ts#calculatePopoverPosition` | trigger field, list rows, dropdown body, placement                    |
| `CalendarSelect`, `CalendarRangeSelect`, `CalendarSelectTypes` | `common/select/calendar-select/calendar-select.tsx#CalendarSelect`, `common/select/calendar-select/calendar-range-select.tsx#CalendarRangeSelect`, `common/select/calendar-select/types.ts#CalendarSelectTypes`                                                                | day calendar, `'single-select'` / `'multi-select'`, and From/To range |

Styling: the controls set no inline styles of their own. A caller sizes or spaces one with
`styled(Control)` from `@emotion/styled`; `SingleSelect`, `SearchableSingleSelect`,
`SearchableMultiSelect`, `CalendarSelect` and `SearchInput` take `Styleable` (`common/types.ts#Styleable`),
whose `className` lands on their root, while `Input`'s `className` lands on the `<input>` itself.
Two `style` props remain on purpose: `ScrollWrapper` passes `style` through because the member
filter tile's list sets it, and `SearchableMultiSelect` caps the shared `Popper` with
`style={{ maxHeight: 300 }}`, since that `Popper` takes no `className`.

### Strings read by tests and hosts

```text
data-testid: csdk-filter-editor-popover-root, filter-editor-popover-header-attribute,
  filter-editor-popover-header-datasource, csdk-filter-editor-apply-button, csdk-filter-editor-description, csdk-select-field,
  csdk-searchable-multi-select-content, filter-widget-date-level-select-content
aria-label: Filter editor popover, Filter editor {textual|numerical|datetime}, Not supported section,
  Include all section, Members section, {Text|Numeric|Datetime} condition section, Numeric range section,
  Datetime relative section, Datetime range section, Select button, Condition select, Value input,
  Ranking count input, Date level select, Select ranked by measure, Granularity select, Position select
switch: role="switch", name="multiselect-switch", aria-labelledby="multiselect-switch-label"
i18n namespaces: filterEditor.buttons.*, .tooltips.*, .labels.*, .placeholders.*, .conditions.*,
  .validationErrors.*, .datetimeLevels.*, .relativeTypes.*, .datetimePositions.*, .description.*
  (packages/sdk-ui/src/infra/translation/resources/en.ts#filterEditor)
theme: general.popover.{header, content, footer, input, cornerRadius, shadow}
```

## How it connects

- Opened by the filters panel's two flows, which also derive `parentFilters` and `membersOnlyMode` for cascading levels: [FiltersPanel](./filters-panel.md) (`../filters-panel/hooks/use-existing-filter-editing.tsx#useExistingFilterEditing`, `../filters-panel/hooks/use-new-filter-adding.tsx#useNewFilterCreation`). `config` there is `FiltersPanelConfig.actions.addFilter` / `.editFilter`.
- `FilterEditor` is embedded without the popover by the formula editor's filter step, which supplies a `rankingMeasureHost` (`packages/sdk-ui/src/domains/formulas/formula-editor/components/filter-step.tsx#FilterStep`).
- Members: `MembersListSelect` queries through the member hook with `parentFilters` from context. The members section, the text and numeric conditions, and the datetime members section and exclude form (descending sort, no search, pinned members formatted with the granularity's default date mask) all render it; see [useGetFilterMembers and useSynchronizedFilter](./filter-members-hooks.md).
- Bounds: `useGetAttributeStats` runs `countDistinct` (+ `min`, `max` for non-text) through `useExecuteQueryInternal`, filtered by `parentFilters`. The numerical editor uses it for range defaults, the datetime editor (at Days granularity) for calendar limits. `FilterWidget` reuses the hook (`packages/sdk-ui/src/domains/widgets/components/filter-widget/filter-widget-dropdown.tsx#FilterWidgetDropdown`); see [FilterWidget](../sdk-ui-widgets/filter-widget.md).
- Reuse outside the editor: `ScrollWrapper` and `SmallLoader` by the member tile's list (`../member-filter-tile/member-list.tsx#MemberList`); see [Member filter tile](./member-filter-tile.md).
- Reuse outside the filters domain: the pivot table's header filter opens `FilterEditorPopover` on its field, below the header's filter button and left-aligned to it (`EDITOR_ANCHOR_ORIGIN`, `EDITOR_CONTENT_ORIGIN`: the default placement would push it to the page's left edge), with the field's current widget filter or an include-all members filter, the filters panel's default config (multi-select toggle and ranking shown; `membersOnlyMode` for a members filter with a background filter) and the query's other filters as `parentFilters`. It sets `emptyMembersIncludeAll`, so Clear all then Apply clears the field the way "Include all" does, unless a background filter is kept (`packages/sdk-ui/src/domains/visualizations/components/pivot-table/header-filters/use-pivot-header-filters.tsx#usePivotHeaderFilters`). A field one of the pivot's `lockedFilters` filters opens with `readOnlyNote` `pivotTable.headerFilter.lockedNote` ("Locked by the dashboard owner"), and its Apply reports nothing.
- Condition builders and `FilterOption` come from the criteria tile: [Criteria filter tile](./criteria-filter-tile.md). Filter classes and factories: [Filters](../sdk-data/filters.md).
- Ranked-by picker without a host: `AddMeasurePopover` (`packages/sdk-ui/src/domains/data-browser/add-measure-popover/add-measure-popover.tsx#AddMeasurePopover`).

## Invariants and traps

1. Draft flow is three levels of state: section draft → editor `editedFilter` (pushed up in a `useEffect`, e.g. `packages/sdk-ui/src/domains/filters/components/filter-editor-popover/filter-editor-textual.tsx#FilterEditorTextual`) → popover `editedFilter` → `onChange` on Apply only (`filter-editor-popover.tsx#FilterEditorPopover`). A section emits `null` for an incomplete draft (no members, ranking without a measure), which disables Apply. With `emptyMembersIncludeAll` set, the members sections emit an include-all members filter for an empty selection instead, keeping the draft's config, background filter included, so Apply stays enabled (`packages/sdk-ui/src/domains/filters/components/filter-editor-popover/sections/utils.ts#createIncludeMembersFilter`).
2. A section calls `onChange` from its own inputs, from its radio being selected, and, while selected, from a multi-select toggle; the editor then marks that section selected. Unselected sections keep their drafts, so switching radios restores what was typed.
3. Every editor seeds its state from `filter` once, with `useState`. Changing the `filter` prop on a mounted `FilterEditor` does not reset it; remount with a `key`. `FilterEditorPopover` seeds its own `editedFilter`, which the footer description reads, the same way (`packages/sdk-ui/src/domains/filters/components/filter-editor-popover/filter-editor-popover.tsx#FilterEditorPopover`), and returning `null` while `filter` or `position` is missing (`#FilterEditorPopover`) does not reset it. It shows the right filter only because each caller remounts it per edit: both filters panel hooks return the popover from a `useCallback` that depends on the filter being edited, so a new filter is a new component (`../filters-panel/hooks/use-existing-filter-editing.tsx#useExistingFilterEditing`, `../filters-panel/hooks/use-new-filter-adding.tsx#useNewFilterCreation`). A caller that keeps one instance across filters must give it a `key`.
4. Sections preserve the edited filter's `config` (and so its `guid`) by passing it to the factory. The panel replaces filters by guid, so a section that drops `config` produces an edit that is ignored.
5. Deactivated members are edited together with selected ones and split again on save (`sections/utils.ts#getMembersWithoutDeactivated`). In the member dropdowns they stay checked with a dimmed label, as in Fusion and in the member filter tile: each members section passes `getDeactivatedMembers(filter)` to `MembersListSelect` as `inactiveMembers`, which dims only the members it shows as selected (in single-select mode just the first) and sets `SelectItem.inactive`; `MultiSelectItem` / `SingleSelectItem` mark that label `data-inactive`, which `DropdownSelectLabel` dims (`common/select/base.tsx#DropdownSelectLabel`). Unchecking one removes it as before; the editor cannot turn a member on or off. Members read from a filter are normalised to strings because JAQL-deserialised filters hold numbers (`sections/utils.ts#toMemberStrings`).
6. Turning multi-select off keeps one member: the first in sort order, without reordering the rest (`sections/utils.ts#withMembersLimitedToSelectionMode`), dropped while rendering so the filter the section then reports already holds one (`sections/members-section.tsx#MembersSection`, `sections/text-condition-section.tsx#TextConditionSection`). `enableMultiSelection` is written to the filter config by the members and exclude paths only. So the toggle shows only while "All" or the members list is selected (`isListSection`, e.g. `packages/sdk-ui/src/domains/filters/components/filter-editor-popover/filter-editor-textual.tsx#isListSection`): another section hides it and keeps its state, which comes back with the list.
7. `ranking.visible: false` hides Top/Bottom unless the edited filter is already a ranking filter (`withoutRankingConditions`, `sections/ranking-condition/ranking-condition-utils.ts#withoutRankingConditions`). `membersOnlyMode` reduces every condition list to `'exclude'` and removes the relative and range sections.
8. Dates in the editor are UTC-midnight values: members are written as `YYYY-MM-DDT00:00:00` from UTC fields (`utils.ts#convertDateToMemberString`) and read with `parseISOWithTimezoneCheck`. Use `asUtcDate` / `convertDateToMemberString`, never local-time getters.
9. In a cascading level, date granularities already used by a parent level on the same dimension are removed from the granularity list (`getRestrictedGranularities`, `sections/utils.ts#getRestrictedGranularities`).
10. Deviations, do not copy: `MembersListSelect` redeclares the paging constants (`common/select/members-list-select.tsx#QUERY_MEMBERS_COUNT`) instead of importing `constants.ts`, and calls the tracked public `useGetFilterMembers` (`common/select/members-list-select.tsx#MembersListSelect`) where the other sections call `useGetFilterMembersInternal`; `SingleSelect`'s dropdown carries the test id `filter-widget-date-level-select-content` (`common/select/single-select.tsx#SingleSelect`) for every use, not only a date-level select.
11. `MembersListSelect` search is server-side: a `filterFactory.contains(attribute, searchValue)` appended to `parentFilters`, debounced by 300 ms (`common/select/members-list-select.tsx#SEARCH_VALUE_UPDATE_DELAY`, `#MembersListSelect`); with `showSearch={false}` nothing is appended, so a datetime level never gets a text condition. Queried members display their `title`; initially selected members are pinned to the top, filtered client-side and displayed through `formatMember` (`common/select/members-list-select.tsx#MembersListSelect`).

## Related

- [Filters domain overview](./overview.md), [FiltersPanel and filter relations tile](./filters-panel.md) - the add and edit flows that open the popover
- [useGetFilterMembers and useSynchronizedFilter](./filter-members-hooks.md) - the member query behind the lists
- [Criteria filter tile](./criteria-filter-tile.md) - `FilterOption` and `CRITERIA_FILTER_MAP`
- [Filters](../sdk-data/filters.md) - filter classes and `filterFactory`
