---
type: Component
title: Filter editor popover
description: The Apply/Cancel popover and the embeddable FilterEditor behind it, the textual, numerical and datetime editors, their radio-selected condition sections, the editor context and config, and the shared select controls.
resource: packages/sdk-ui/src/domains/filters/components/filter-editor-popover
tags: [sdk-ui, filters, component, filter-editor, popover]
---

## Purpose

`FilterEditorPopover` edits one filter as a draft and hands the result back only on Apply. `FilterEditor` is the body without the popover chrome: it picks an editor by the attribute's value type, and each editor is a column of radio-selected sections where the selected section's draft is the filter.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/filters/components/filter-editor-popover/`. Nothing in this directory is exported from the package: no entry in `public-api/` or `modules/internal/public-api/internal.ts` names it.

| What             | Where                                                                                                                                                                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Popover          | `FilterEditorPopover` — `filter-editor-popover.tsx:112`                                                                                                                                                                                                                                    |
| Editor           | `FilterEditor` — `filter-editor.tsx:42`                                                                                                                                                                                                                                                    |
| Per-type editors | `FilterEditorTextual` — `filter-editor-textual.tsx:50`; `FilterEditorNumerical` — `filter-editor-numerical.tsx:71`; `FilterEditorDatetime` — `filter-editor-datetime.tsx:71`                                                                                                               |
| Context          | `useFilterEditorContext` `:27`, `FilterEditorContextProvider` `:32` — `filter-editor-context.tsx`                                                                                                                                                                                          |
| Types            | `FilterEditorConfig` `:25`, `RankingMeasureHost` `:18`, `RankingMeasureRequest` `:4` — `types.ts`                                                                                                                                                                                          |
| Predicates       | `isSupportedByFilterEditor` `:21`, `isIncludeAllFilter` `:25`, `isIncludeMembersFilter` `:31`, `isExcludeMembersFilter` `:35`, `isConditionalFilter` `:39`, `isNumericBetweenFilter` `:49`, `isRelativeDateFilterWithAnchor` `:57`, `isRelativeDateFilterWithoutAnchor` `:61` — `utils.ts` |
| Toggle, layout   | `MultiSelectControl` — `multi-select-control.tsx:27`; `FilterEditorContainer` — `filter-editor-container.tsx:5`                                                                                                                                                                            |
| Hooks            | `useGetAttributeStats` — `hooks/use-get-attribute-stats.ts:49`; `useDatetimeFormatter` — `hooks/use-datetime-formatter.ts:9`                                                                                                                                                               |

## Contract

`FilterEditorPopover` props (`filter-editor-popover.tsx:23`, all optional): `filter?: Filter | null`, `parentFilters`, `position` (`{ anchorEl }`), `onChange(filter)`, `onClose`, `defaultDataSource`, `dataSources`, `config`.

```ts
// types.ts:25
export type FilterEditorConfig = {
  multiSelect?: { visible?: boolean };
  ranking?: { visible?: boolean };
  membersOnlyMode?: boolean;
};
// types.ts:18
export type RankingMeasureHost = {
  pick: (request: RankingMeasureRequest) => void;
  onWaitingChange?: (waiting: boolean) => void;
};
```

`FilterEditor` (`filter-editor.tsx:24`) takes a required `filter`, `onChange?: (filter: Filter | null) => void`, the same data-source and config props, and `rankingMeasureHost`, which the popover does not forward. Context value and defaults (`filter-editor-context.tsx:8-24`): `defaultDataSource: null`, `dataSources: []`, `parentFilters: []`, `membersOnlyMode: false`, `rankingVisible: true`, `rankingMeasureHost?`. `FilterEditor` resolves `dataSources` as: the prop → `[defaultDataSource]` → a data source rebuilt from `filter.attribute.dataSource` → `[]` (`filter-editor.tsx:55-66`).

### Editors and their sections

`getFilterAttributeValueType(filter.attribute)` (`packages/sdk-ui/src/domains/filters/shared/filter-attribute-value-type.ts:20`) returns `'text' | 'numeric' | 'datetime' | null`; `null` renders nothing inside the provider. Each editor's `getSelectedSection` picks the initial radio in the order below, first match wins. Sections marked ¹ are not rendered in `membersOnlyMode`.

| Section (`sections/`)                                                                        | Textual | Numerical | Datetime | Initially selected when                           | Builds                                                    |
| -------------------------------------------------------------------------------------------- | :-----: | :-------: | :------: | ------------------------------------------------- | --------------------------------------------------------- |
| `NotSupportedSection` — `not-supported-section.tsx:11`                                       |    ✓    |     ✓     |    ✓     | `!isSupportedByFilterEditor` (a custom filter)    | nothing; rendered only in that case                       |
| `IncludeAllSection` — `include-all-section.tsx:16`                                           |    ✓    |     ✓     |    ✓     | members filter with no members and no deactivated | `filterFactory.members(attribute, [], config)`            |
| `MembersSection` — `members-section.tsx:41`                                                  |    ✓    |     ✓     |          | include-members filter                            | `filterFactory.members`, `excludeMembers: false`          |
| `DatetimeMembersSection` — `datetime-members-section.tsx:62`                                 |         |           |    ✓     | include-members filter                            | members at a chosen granularity; Days uses a calendar     |
| `DatetimeRelativeSection` — `datetime-relative-section.tsx:113`                              |         |           |   ✓ ¹    | relative date filter without `anchor`             | `filterFactory.dateRelativeTo` / `dateRelative`           |
| `NumericRangeSection` — `numeric-range-section.tsx:46`                                       |         |    ✓ ¹    |          | numeric filter with `From` + `To` operators       | `filterFactory.between`                                   |
| `DatetimeRangeSection` — `datetime-range-section.tsx:26`                                     |         |           |   ✓ ¹    | `isDateRangeFilter`                               | `filterFactory.dateRange`                                 |
| `TextConditionSection` — `text-condition-section.tsx:159`                                    |    ✓    |           |          | anything else                                     | exclude members, a text criteria filter, or a ranking     |
| `NumericConditionSection` — `numeric-condition-section/numeric-condition-section.tsx:87`     |         |     ✓     |          | anything else                                     | exclude members, a numeric criteria filter, or a ranking  |
| `DatetimeConditionSection` — `datetime-condition-section/datetime-condition-section.tsx:123` |         |           |    ✓     | anything else                                     | exclude members, "is within" (anchored relative), ranking |

Supporting files under `sections/`: `utils.ts` (`createExcludeMembersFilter` `:15`, `getMembersWithDeactivated` `:44`, `getMembersWithoutDeactivated` `:37`, `getConfigWithUpdatedDeactivated` `:57`, `withMembersLimitedToSelectionMode` `:50`, `getRestrictedGranularities` `:74`), `types.ts` (`DatetimeLimits` `:1`), `common/granularities.ts` (`dateLevelGranularities` `:3`, `granularities` `:19`), `common/days-calendar-props.ts` (`getDaysCalendarProps` `:21`), `datetime-condition-section/condition-forms/` (`DatetimeExcludeConditionForm` `:92`, `DatetimeIsWithinConditionForm` `:110`), `numeric-condition-section/utils.ts` (`createConditionalFilter` `:66`, `validateInputValue` `:30`).

### Condition values

Condition ids are sdk-ui `FilterOption` strings (`packages/sdk-ui/src/domains/filters/components/criteria-filter-tile/criteria-filter-operations.ts:26`) plus the editor-only ids below. Only the `FilterOption` ids are keys of `CRITERIA_FILTER_MAP` and build through `CRITERIA_FILTER_MAP[condition].fn` (`sections/utils.ts:11`, `ranking-condition/ranking-condition-utils.ts:74`). The editor-only ids are not keys of the map: `'isEmpty'` and `'isNotEmpty'` reuse the `EQUALS_TEXT` and `NOT_EQUALS_TEXT` entries (`text-condition-section.tsx:108-116`), `'exclude'` builds a members filter through `createExcludeMembersFilter` (`sections/utils.ts:15`), and `'isWithin'` and the relative section call `filterFactory` directly (`datetime-is-within-condition-form.tsx:59-64`, `datetime-relative-section.tsx:89-95`).

```text
text     (text-condition-section.tsx:39)  'exclude' | CONTAINS | NOT_CONTAIN | STARTS_WITH | NOT_STARTS_WITH | ENDS_WITH
         | NOT_ENDS_WITH | EQUALS_TEXT | NOT_EQUALS_TEXT | 'isEmpty' | 'isNotEmpty' | TOP | BOTTOM
numeric  (numeric-condition-section/types.ts:5)  'exclude' | EQUALS_NUMERIC | NOT_EQUALS_NUMERIC | LESS_THAN
         | LESS_THAN_OR_EQUAL | GREATER_THAN | GREATER_THAN_OR_EQUAL | TOP | BOTTOM
datetime (datetime-condition-section.tsx:39)  'exclude' | 'isWithin' | TOP | BOTTOM
relative (datetime-relative-section.tsx:49)   'last' | 'this' | 'next'
position (datetime-is-within-condition-form.tsx:38)  'before' | 'after'
'isEmpty' / 'isNotEmpty' = EQUALS_TEXT / NOT_EQUALS_TEXT with value '' (text-condition-section.tsx:90-96, :108-116)
```

Ranking (`sections/ranking-condition/`): `RankingConditionControls` — `ranking-condition-controls.tsx:148`; `createRankingFilter` `:62`, `withoutRankingConditions` `:28`, `isRankingCondition` `:14`, `getRankingStateFromFilter` `:49` — `ranking-condition-utils.ts`.

```text
QUERY_MEMBERS_COUNT = 50                 constants.ts:1
LIST_SCROLL_LOAD_MORE_THRESHOLD = 0.75   constants.ts:2
DEFAULT_RANKING_COUNT = 10               sections/ranking-condition/ranking-condition-utils.ts:9
DEFAULT_DATETIME_RANKING_COUNT = 1       sections/ranking-condition/ranking-condition-utils.ts:10
```

### Shared controls (`common/`)

| Control                                                        | Where                                                                                                                                  | Role                                                                  |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `SelectableSection`                                            | `common/selectable-section.tsx:24`                                                                                                     | radio + content row; children may be `(select) => ReactNode`          |
| `Input`, `SearchInput`, `SmallLoader`                          | `common/input.tsx:67`, `common/search-input.tsx:17`, `common/small-loader.tsx:11`                                                      | themed text input, search field, list loading indicator               |
| `ScrollWrapper`, `ScrollWrapperOnScrollEvent`                  | `common/scroll-wrapper.tsx:21`, `:8`                                                                                                   | scroll container reporting `{ top, direction }`                       |
| `SingleSelect`                                                 | `common/select/single-select.tsx:49`                                                                                                   | plain dropdown (conditions, granularities)                            |
| `SearchableSingleSelect`                                       | `common/select/searchable-single-select.tsx:62`                                                                                        | dropdown with search and paged list                                   |
| `SearchableMultiSelect`                                        | `common/select/searchable-multi-select.tsx:50`                                                                                         | multi dropdown with search, Select All / Clear All                    |
| `MembersListSelect`                                            | `common/select/members-list-select.tsx:30`                                                                                             | the two searchable selects wired to the member query                  |
| Select primitives                                              | `common/select/base.tsx:33`, `single-select-item.tsx:16`, `multi-select-item.tsx:24`, `searchable-select-content.tsx:14`, `utils.ts:5` | trigger field, list rows, dropdown body, placement                    |
| `CalendarSelect`, `CalendarRangeSelect`, `CalendarSelectTypes` | `common/select/calendar-select/calendar-select.tsx:34`, `calendar-range-select.tsx:31`, `types.ts:1`                                   | day calendar, `'single-select'` / `'multi-select'`, and From/To range |

### Strings read by tests and hosts

```text
data-testid: csdk-filter-editor-popover-root, filter-editor-popover-header-attribute,
  filter-editor-popover-header-datasource, csdk-filter-editor-apply-button, csdk-select-field,
  csdk-searchable-multi-select-content, filter-widget-date-level-select-content
aria-label: Filter editor popover, Filter editor {textual|numerical|datetime}, Not supported section,
  Include all section, Members section, {Text|Numeric|Datetime} condition section, Numeric range section,
  Datetime relative section, Datetime range section, Select button, Condition select, Value input,
  Ranking count input, Date level select, Select ranked by measure, Granularity select, Position select
switch: role="switch", name="multiselect-switch", aria-labelledby="multiselect-switch-label"
i18n namespaces: filterEditor.buttons.*, .tooltips.*, .labels.*, .placeholders.*, .conditions.*,
  .validationErrors.*, .datetimeLevels.*, .relativeTypes.*, .datetimePositions.*
  (packages/sdk-ui/src/infra/translation/resources/en.ts:618-710)
theme: general.popover.{header, content, footer, input, cornerRadius, shadow}
```

## How it connects

- Opened by the filters panel's two flows, which also derive `parentFilters` and `membersOnlyMode` for cascading levels: [FiltersPanel](./filters-panel.md) (`../filters-panel/hooks/use-existing-filter-editing.tsx:70`, `../filters-panel/hooks/use-new-filter-adding.tsx:58`). `config` there is `FiltersPanelConfig.actions.addFilter` / `.editFilter`.
- `FilterEditor` is embedded without the popover by the formula editor's filter step, which supplies a `rankingMeasureHost` (`packages/sdk-ui/src/domains/formulas/formula-editor/components/filter-step.tsx:165`).
- Members: `MembersListSelect` and the two datetime member lists query through the member hook with `parentFilters` from context; see [useGetFilterMembers and useSynchronizedFilter](./filter-members-hooks.md).
- Bounds: `useGetAttributeStats` runs `countDistinct` (+ `min`, `max` for non-text) through `useExecuteQueryInternal`, filtered by `parentFilters`. The numerical editor uses it for range defaults, the datetime editor (at Days granularity) for calendar limits. `FilterWidget` reuses the hook (`packages/sdk-ui/src/domains/widgets/components/filter-widget/filter-widget-dropdown.tsx:1160`, `:1180`); see [FilterWidget](../sdk-ui-widgets/filter-widget.md).
- Reuse outside the editor: `ScrollWrapper` and `SmallLoader` by the member tile's list (`../member-filter-tile/member-list.tsx:14-15`); see [Member filter tile](./member-filter-tile.md).
- Condition builders and `FilterOption` come from the criteria tile: [Criteria filter tile](./criteria-filter-tile.md). Filter classes and factories: [Filters](../sdk-data/filters.md).
- Ranked-by picker without a host: `AddMeasurePopover` (`packages/sdk-ui/src/domains/data-browser/add-measure-popover/add-measure-popover.tsx:36`).

## Invariants and traps

1. Draft flow is three levels of state: section draft → editor `editedFilter` (pushed up in a `useEffect`, e.g. `filter-editor-textual.tsx:64-66`) → popover `editedFilter` → `onChange` on Apply only (`filter-editor-popover.tsx:182`). A section emits `null` for an incomplete draft (no members, ranking without a measure), which disables Apply.
2. A section calls `onChange` from its own inputs, from its radio being selected, and, while selected, from a multi-select toggle; the editor then marks that section selected. Unselected sections keep their drafts, so switching radios restores what was typed.
3. Every editor seeds its state from `filter` once, with `useState`. Changing the `filter` prop on a mounted `FilterEditor` does not reset it; remount with a `key`. The popover is safe because it returns `null` while `filter` or `position` is missing (`:129-131`).
4. Sections preserve the edited filter's `config` (and so its `guid`) by passing it to the factory. The panel replaces filters by guid, so a section that drops `config` produces an edit that is ignored.
5. Deactivated members are edited together with selected ones and split again on save (`sections/utils.ts:37-66`); members read from a filter are normalised to strings because JAQL-deserialised filters hold numbers (`:33-35`).
6. Turning multi-select off keeps one member: the first after an in-place `sort()` (`members-section.tsx:68-71`, `text-condition-section.tsx:221-224`). `enableMultiSelection` is written to the filter config by the members and exclude paths only.
7. `ranking.visible: false` hides Top/Bottom unless the edited filter is already a ranking filter (`withoutRankingConditions`, `ranking-condition-utils.ts:28-33`). `membersOnlyMode` reduces every condition list to `'exclude'` and removes the relative and range sections.
8. Dates in the editor are UTC-midnight values: members are written as `YYYY-MM-DDT00:00:00` from UTC fields (`utils.ts:81-86`) and read with `parseISOWithTimezoneCheck`. Use `asUtcDate` / `convertDateToMemberString`, never local-time getters.
9. In a cascading level, date granularities already used by a parent level on the same dimension are removed from the granularity list (`getRestrictedGranularities`, `sections/utils.ts:74`).
10. Deviations, do not copy: `MembersListSelect` redeclares the paging constants (`members-list-select.tsx:26-28`) instead of importing `constants.ts`, and calls the tracked public `useGetFilterMembers` (`:8`, `:57`) where the other sections call `useGetFilterMembersInternal`; `SingleSelect`'s dropdown carries the test id `filter-widget-date-level-select-content` (`single-select.tsx:123`) for every use, not only a date-level select.
11. `MembersListSelect` search is server-side: a `filterFactory.contains(attribute, searchValue)` appended to `parentFilters`, debounced by 300 ms (`:27`, `:58-61`). Initially selected members are pinned to the top and filtered client-side (`:67-75`).

## Related

- [Filters domain overview](./overview.md), [FiltersPanel and filter relations tile](./filters-panel.md) - the add and edit flows that open the popover
- [useGetFilterMembers and useSynchronizedFilter](./filter-members-hooks.md) - the member query behind the lists
- [Criteria filter tile](./criteria-filter-tile.md) - `FilterOption` and `CRITERIA_FILTER_MAP`
- [Filters](../sdk-data/filters.md) - filter classes and `filterFactory`
