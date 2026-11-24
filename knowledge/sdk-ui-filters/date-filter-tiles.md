---
type: Component
title: Date range and relative date tiles
description: The two date filter tiles, the DateFilter range picker they share with the internal entry, the calendar selector, and the date limits query.
resource: packages/sdk-ui/src/domains/filters/components/date-filter
tags: [sdk-ui, filters, component, date, tile]
---

## Purpose

`DateRangeFilterTile` edits a `DateRangeFilter` (from/to) and `RelativeDateFilterTile` edits a `RelativeDateFilter` (last/next N periods from an anchor). Both sit on `FilterTileContainer`; the range tile wraps the standalone `DateFilter` picker, and both reuse `CalendarDateSelector`. Paths are relative to `packages/sdk-ui/src/domains/filters/components/date-filter` (`D`) unless they start with `packages/`; `F` is `packages/sdk-ui/src/domains/filters`.

## Entry point

| What                                                                      | Where                                                                                                                                    | API level                                                                       |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `DateRangeFilterTile`, `DateRangeFilterTileProps`                         | `date-range-filter-tile/date-range-filter-tile.tsx:134`, `:27`                                                                           | @public (`packages/sdk-ui/src/public-api/public.ts:239-240`)                    |
| `RelativeDateFilterTile`, `RelativeDateFilterTileProps`                   | `relative-date-filter-tile/relative-date-filter-tile.tsx:89`, `:26`                                                                      | @public (`public.ts:243-244`)                                                   |
| `DateFilter`, `DateRangeFilterProps`                                      | `date-filter/date-filter.tsx:98`, `:23`                                                                                                  | @internal (`packages/sdk-ui/src/modules/internal/public-api/internal.ts:76-77`) |
| `DateFilterRange`, `DateRange`                                            | `types.ts:4`, `:10`                                                                                                                      | `DateFilterRange` @internal (`internal.ts:78`); `DateRange` not exported        |
| `DEFAULT_FORMAT`                                                          | `consts.ts:1`                                                                                                                            | not exported                                                                    |
| `useDateLimits`, `DateLimits`                                             | `date-range-filter-tile/use-date-limits.ts:43`, `:14`                                                                                    | not exported                                                                    |
| `EditableDateRangeFilter`, `DateRangeFilterDisplay`                       | `date-range-filter-tile/editable-date-range-filter.tsx:18`, `date-range-filter-display.tsx:14`                                           | not exported                                                                    |
| `RelativeDateFilter` (editor), `DATE_OPS_MAP`, `DATE_LEVELS_MAP`          | `relative-date-filter-tile/relative-date-filter.tsx:47`, `:221`, `:225`                                                                  | not exported                                                                    |
| `RelativeDateFilterDisplay`, `createAnchorDateFromRelativeDateFilter`     | `relative-date-filter-tile/relative-date-filter-display.tsx:25`, `helpers.ts:16`                                                         | not exported                                                                    |
| `CalendarDateSelector`, `SelectorMode`, `isRangeSelectorMode`             | `date-filter/calendar-date-selector.tsx:63`, `:25`, `:29`                                                                                | not exported                                                                    |
| `calculateNewDateRange`; `QuickDateSelectionButtons`, `ButtonId`          | `date-filter/date-range-calculator.ts:10`; `date-filter/quick-date-selection-buttons.tsx:57`, `:14`                                      | not exported                                                                    |
| Angular `DateRangeFilterTileComponent`, `RelativeDateFilterTileComponent` | `packages/sdk-ui-angular/src/lib/components/filters/date-range-filter-tile.component.ts:78`, `relative-date-filter-tile.component.ts:79` | public in the wrapper                                                           |
| Vue `DateRangeFilterTile`, `RelativeDateFilterTile`                       | `packages/sdk-ui-vue/src/components/filters/date-range-filter-tile.ts:55`, `relative-date-filter-tile.ts:54`                             | public in the wrapper                                                           |

The barrel `index.ts:1-3` re-exports all three subdirectories, but only the symbols with an API level above leave the package.

## Contract

Constants and types, verbatim (`consts.ts:1`, `types.ts:4-13`, `date-filter.tsx:15`, `calendar-date-selector.tsx:25`, `quick-date-selection-buttons.tsx:14`):

```ts
export const DEFAULT_FORMAT = 'YYYY-MM-DD';

export type DateFilterRange = {
  type: 'date-range';
  filter: DateRange;
};
export type DateRange = {
  from?: string; // example string format '2023-05-02'
  to?: string;
};

const DATE_RANGE = 'date-range';
export type SelectorMode = 'fromSelector' | 'toSelector' | 'pointSelector' | 'multiPointsSelector';
export type ButtonId = 'earliest' | 'today' | 'latest';
```

Relative-date option tables (`relative-date-filter.tsx:221-231`); the key order is the dropdown order:

```ts
export const DATE_OPS_MAP = {
  [DateOperators.Last]: 'dateFilter.last',
  [DateOperators.Next]: 'dateFilter.next',
} as const;
export const DATE_LEVELS_MAP = {
  [DateLevels.Days]: 'dateFilter.days',
  [DateLevels.Weeks]: 'dateFilter.weeks',
  [DateLevels.Months]: 'dateFilter.months',
  [DateLevels.Quarters]: 'dateFilter.quarters',
  [DateLevels.Years]: 'dateFilter.years',
} as const;
```

Other strings read by tests, translations and error handling:

```text
i18n:        dateFilter.from  dateFilter.to  dateFilter.select  dateFilter.today  dateFilter.count
             dateFilter.earliestDate  dateFilter.latestDate  dateFilter.todayOutOfRange
             dateFilter.dateRange.fromTo  dateFilter.dateRange.from  dateFilter.dateRange.to
errors:      errors.invalidFilterType  errors.dateFilterIncorrectOperator
             errors.filter.unsupportedDatetimeLevel
aria-label:  date range filter
             date range filter calendar container
popover id:  simple-popover
calendar header format: MMM YYYY
```

Props that differ between the two tiles:

| Prop            | `DateRangeFilterTile` (`date-range-filter-tile.tsx:27-104`) | `RelativeDateFilterTile` (`relative-date-filter-tile.tsx:26-77`) |
| --------------- | ----------------------------------------------------------- | ---------------------------------------------------------------- |
| change callback | `onChange`                                                  | `onUpdate`                                                       |
| attribute       | `attribute: LevelAttribute` (required)                      | taken from `filter.attribute`                                    |
| limits          | `earliestDate`, `lastDate`, else queried                    | `limit?: { maxDate, minDate }`, never queried                    |
| layout          | `tiled` (@internal, default `false`)                        | `arrangement` (default `'horizontal'`, `:95`)                    |
| query scope     | `dataSource`, `parentFilters`                               | none                                                             |

## How it connects

- `FilterTile` renders the range tile for `isDateRangeFilter` with `tiled`, and the relative tile for `isRelativeDateFilter` with `arrangement="vertical"` (`F/components/filter-tile/filter-tile.tsx:100-113`). `CascadingLevelFilterTile` does the same for a level (`F/components/cascading-filter-tile/cascading-level-filter.tsx:134-137`). See [FilterTile](./filter-tile.md), [CascadingFilterTile](./cascading-filter-tile.md).
- Both tiles call `useSynchronizedFilter` (`F/hooks/use-synchronized-filter.ts:20`), `useFilterTileMenuItems` (`F/shared/use-filter-tile-menu-items/use-filter-tile-menu-items.ts:21`), `getFilterTileCollapseProps` (`F/shared/filter-tile-collapsed.ts:33`), `cloneFilterAndToggleDisabled`, and render [FilterTileContainer](./filter-tile-container.md).
- Range tile data flow: `useDateLimits` runs `executeQuery` with `measureFactory.min(attribute)` and `measureFactory.max(attribute)` under `parentFilters`, on the app from `useSisenseContext` (`use-date-limits.ts:54-62`, `:71`); errors go to `useSetError`. `EditableDateRangeFilter` turns each `DateFilterRange` from `DateFilter` into `filterFactory.dateRange(attribute, from, to, filter.config)` (`editable-date-range-filter.tsx:36-43`).
- Relative tile data flow: `RelativeDateFilter` rebuilds the filter with `filterFactory.dateRelativeTo` (Last) or `dateRelativeFrom` (Next) on every change (`relative-date-filter.tsx:84-107`).
- `CalendarDateSelector` is also the calendar of the [filter editor popover](./filter-editor-popover.md): `F/components/filter-editor-popover/common/select/calendar-select/calendar-select.tsx:103`, `calendar-range-select.tsx:114`. It wraps `react-datepicker` through `date-filter/styled-date-picker.tsx:1`.
- Theme: `themeSettings.general.popover.input.datepicker.{backgroundColor, cornerRadius, shadow}` (`calendar-date-selector.tsx:16-18`); field buttons take the whole theme (`date-filter.tsx:142`).
- `DateFilter` reaches other packages only through `@sisense/sdk-ui/internal`; its consumer outside this directory is the component test `e2e/tests/component-tests/date-range-filter.spec.tsx:3`.
- Wrappers: Angular renames `onChange` / `onUpdate` to the `filterChange` output (`date-range-filter-tile.component.ts:26-27`, `relative-date-filter-tile.component.ts:27-28`); Vue keeps the props (`date-range-filter-tile.ts:13`, `relative-date-filter-tile.ts:13`).
- Filter classes and factories: [sdk-data filters](../sdk-data/filters.md).

## Invariants and traps

1. `DateRangeFilterTile` without `tiled` is the legacy bare picker: no container, so no header, title, menu, lock overlay, collapse or delete, and it renders `null` until limits are known (`date-range-filter-tile.tsx:171-186`). `FilterTile` and the cascading level always pass `tiled`.
2. The limits query waits for the first expand when tiled (`enabled: !tiled || expandedOnce`, `:168`); the collapsed text comes from the filter alone. With both `earliestDate` and `lastDate` set, no query runs (`use-date-limits.ts:50-51`, `:97-99`).
3. The limits query is compared by value with `haveQueryParamsChanged` (`use-date-limits.ts:19-20`, `:54-62`) because the tile receives a deep clone of its filter on every change. Do not swap it for a reference-keyed memo.
4. An attribute's own `dataSource` wins over the `dataSource` prop (`use-date-limits.ts:57`), for multi-source dashboards.
5. `DateRangeFilterTile` throws `errors.invalidFilterType` for any other filter (`date-range-filter-tile.tsx:157-159`); `RelativeDateFilterTile` casts without a check (`relative-date-filter-tile.tsx:106-109`).
6. The range tile does not forward `parentFilters` to `EditableDateRangeFilter` (`date-range-filter-tile.tsx:176-184`, `:200-207`), so `isDependent` is always falsy there and the triangle indicator never shows (`editable-date-range-filter.tsx:28-29`, `:50`). The parent filters still scope the limits query.
7. `calculateNewDateRange` drags the other end along when the new date crosses it (`date-range-calculator.ts:17-27`), and the selector flips between `fromSelector` and `toSelector` after each pick (`calendar-date-selector.tsx:81`). `DateFilter` emits only when both ends are set (`date-filter.tsx:179-181`), always formatted as `DEFAULT_FORMAT`.
8. `StyledDatePicker` is keyed by the limits (`calendar-date-selector.tsx:129`) so it remounts when they arrive; without the key it stays on today's month with every day disabled.
9. The relative editor always writes `offset` 0 and folds the previous offset into the anchor (`helpers.ts:34-39`, `relative-date-filter.tsx:86-101`). An anchor that is today is written as `undefined`.
10. Changing the level of a date column builds `new DimensionalLevelAttribute(newLevel, levelAttr.expression, newLevel)` (`relative-date-filter.tsx:82`): the attribute name becomes the level name, and nothing else of the original attribute is carried over. A calculated dimension at a date level goes through `asCalculatedLevelAttribute(levelAttr, newLevel)` instead (`:80-81`): it keeps its formula, context and title at the new level, with no format.
11. `createAnchorDateFromRelativeDateFilter` throws for granularities other than Years, Quarters, Months, Weeks, Days (`helpers.ts:22-32`). Its key `errors.filter.unsupportedDatetimeLevel` has no entry in `packages/sdk-ui/src/infra/translation/resources/en.ts`. unverified: the thrown message is then the raw key.
12. `RelativeDateFilterTile` defaults to `'horizontal'`, where the container renders no header: the tile menu and lock item need `arrangement="vertical"` (`relative-date-filter-tile.tsx:58-62`, `:95`).
13. `variant` on `DateFilter` exists only to keep the legacy untiled look (`'grey'`); the tiled path passes `'white'` (`editable-date-range-filter.tsx:51`, `date-filter.tsx:46-55`).

## Related

- [FilterTile](./filter-tile.md) - dispatcher that picks these tiles
- [FilterTileContainer](./filter-tile-container.md) - header, footer, collapse, lock and linked states
- [Filter editor popover](./filter-editor-popover.md) - reuses `CalendarDateSelector`
- [CascadingFilterTile](./cascading-filter-tile.md) - renders these tiles as levels
- [CriteriaFilterTile](./criteria-filter-tile.md) - sibling tile with the same synchronisation pattern
- [Overview](./overview.md) - domain map and shared invariants
- [sdk-data filters](../sdk-data/filters.md) - `dateRange`, `dateRelativeTo`, `dateRelativeFrom`, `DateOperators`
