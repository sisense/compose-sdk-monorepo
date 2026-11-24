---
type: Component
title: CriteriaFilterTile
description: The filter tile for numeric, text and ranking conditions, and the operations table that maps a filter's type and operators to its inputs, labels and sdk-data filter factory.
resource: packages/sdk-ui/src/domains/filters/components/criteria-filter-tile
tags: [sdk-ui, filters, component, criteria, tile]
---

## Purpose

`CriteriaFilterTile` edits one condition filter (numeric comparison, text match, top/bottom ranking) in place: it reads the filter's type and operators, looks the condition up in one table, renders one or two inputs, and rebuilds the filter with the matching `filterFactory` function on every change. The same table (`CRITERIA_FILTER_MAP`) is the condition registry for the filter editor popover and the filter widget, so it is the place to add a condition. Paths are relative to `packages/sdk-ui/src/domains/filters` (`F`) unless they start with `packages/`.

## Entry point

| What                                                                                          | Where                                                                                                                                                              | API level                                                 |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| `CriteriaFilterTile` (`asSisenseComponent`, `componentName: 'CriteriaFilterTile'`)            | `components/criteria-filter-tile/criteria-filter-tile.tsx:99`                                                                                                      | @public (`packages/sdk-ui/src/public-api/public.ts:247`)  |
| `CriteriaFilterTileProps`                                                                     | `criteria-filter-tile.tsx:33`                                                                                                                                      | @public (`public.ts:248`)                                 |
| `FilterVariant` (`'vertical' \| 'horizontal'`), `isVertical`                                  | `components/common/filter-utils.ts:7`, `:14`                                                                                                                       | type @public (`public.ts:268`); `isVertical` not exported |
| `FilterOption`, `FilterOptionType`, `FilterInfo`, `CRITERIA_FILTER_MAP`                       | `components/criteria-filter-tile/criteria-filter-operations.ts:26`, `:52`, `:60`, `:73`                                                                            | not exported                                              |
| `filterToOption`, `filterToDefaultValues`, `valuesToDisplayValues`, `CriteriaFilterValueType` | `criteria-filter-operations.ts:234`, `:265`, `:293`, `:264`                                                                                                        | not exported                                              |
| `getRankingTypeLabel`, `translatedMsgNoVal`, `filterTypeToInputType`                          | `criteria-filter-operations.ts:300`, `:306`, `:310`                                                                                                                | not exported                                              |
| `CriteriaFilterMenu` (editor; picks `Single` `:46`, `Double` `:90` or `Ranked` `:196`)        | `components/criteria-filter-tile/criteria-filter-menu.tsx:314`                                                                                                     | not exported                                              |
| `CriteriaFilterDisplay` (collapsed, read-only text)                                           | `components/criteria-filter-tile/criteria-filter-display.tsx:34`                                                                                                   | not exported                                              |
| Angular `CriteriaFilterTileComponent`; Vue `CriteriaFilterTile`                               | `packages/sdk-ui-angular/src/lib/components/filters/criteria-filter-tile.component.ts:73`; `packages/sdk-ui-vue/src/components/filters/criteria-filter-tile.ts:53` | public in each wrapper                                    |

## Contract

Props (`criteria-filter-tile.tsx:33-71`): `title`, `filter`, `onUpdate` are required; `arrangement` defaults to `'vertical'` (`:104`); `measures` feeds the ranking picker; `onDelete`, `onEdit`, `config` are optional. `tileDesignOptions`, `renderHeaderTitle` and `linked` are `@internal`.

Option keys, quoted from `criteria-filter-operations.ts:26-50`. Each value is `filterType + operatorA + operatorB`:

```ts
NOT_BETWEEN: `${FilterTypes.exclude}${NumericOperators.From}${NumericOperators.To}`,
TOP: `${FilterTypes.ranking}${RankingOperators.Top}`,
BOTTOM: `${FilterTypes.ranking}${RankingOperators.Bottom}`,
BETWEEN: `${FilterTypes.numeric}${NumericOperators.From}${NumericOperators.To}`,
EQUALS_NUMERIC: `${FilterTypes.numeric}${NumericOperators.Equals}`,
NOT_EQUALS_NUMERIC: `${FilterTypes.numeric}${NumericOperators.DoesntEqual}`,
LESS_THAN: `${FilterTypes.numeric}${NumericOperators.ToNotEqual}`,
LESS_THAN_OR_EQUAL: `${FilterTypes.numeric}${NumericOperators.To}`,
GREATER_THAN: `${FilterTypes.numeric}${NumericOperators.FromNotEqual}`,
GREATER_THAN_OR_EQUAL: `${FilterTypes.numeric}${NumericOperators.From}`,
EQUALS_TEXT: `${FilterTypes.text}${TextOperators.Equals}`,
NOT_EQUALS_TEXT: `${FilterTypes.text}${TextOperators.DoesntEqual}`,
CONTAINS: `${FilterTypes.text}${TextOperators.Contains}`,
NOT_CONTAIN: `${FilterTypes.text}${TextOperators.DoesntContain}`,
STARTS_WITH: `${FilterTypes.text}${TextOperators.StartsWith}`,
NOT_STARTS_WITH: `${FilterTypes.text}${TextOperators.DoesntStartWith}`,
ENDS_WITH: `${FilterTypes.text}${TextOperators.EndsWith}`,
NOT_ENDS_WITH: `${FilterTypes.text}${TextOperators.DoesntEndWith}`,
LIKE: `${FilterTypes.text}${TextOperators.Like}`,
```

`CRITERIA_FILTER_MAP` (`:73-228`) is keyed by those values. `FilterInfo` is `{ fn, inputCount, symbols, message, ranked, type }` (`:60-67`):

| Option                  | `fn` (`filterFactory.`)               | inputs | `symbols`          | `message`                           | `type`    |
| ----------------------- | ------------------------------------- | ------ | ------------------ | ----------------------------------- | --------- |
| `EQUALS_NUMERIC`        | `equals`                              | 1      | `['=']`            | `criteriaFilter.equals`             | `numeric` |
| `NOT_EQUALS_NUMERIC`    | `doesntEqual`                         | 1      | `['≠']`            | `criteriaFilter.notEquals`          | `numeric` |
| `LESS_THAN`             | `lessThan`                            | 1      | `['<']`            | `criteriaFilter.lessThan`           | `numeric` |
| `LESS_THAN_OR_EQUAL`    | `lessThanOrEqual`                     | 1      | `['≤']`            | `criteriaFilter.lessThanOrEqual`    | `numeric` |
| `GREATER_THAN`          | `greaterThan`                         | 1      | `['>']`            | `criteriaFilter.greaterThan`        | `numeric` |
| `GREATER_THAN_OR_EQUAL` | `greaterThanOrEqual`                  | 1      | `['≥']`            | `criteriaFilter.greaterThanOrEqual` | `numeric` |
| `BETWEEN`               | `between`                             | 2      | `['≥', '≤']`       | `criteriaFilter.between`            | `numeric` |
| `NOT_BETWEEN`           | inline `exclude(between(...))` `:131` | 2      | `['≤', '≥']`       | `criteriaFilter.notBetween`         | `exclude` |
| `TOP` (`ranked`)        | `topRanking`                          | 2      | `['Top', 'by']`    | `criteriaFilter.top`                | `ranking` |
| `BOTTOM` (`ranked`)     | `bottomRanking`                       | 2      | `['Bottom', 'by']` | `criteriaFilter.bottom`             | `ranking` |
| `EQUALS_TEXT`           | `equals`                              | 1      | `[]`               | `criteriaFilter.equals`             | `text`    |
| `NOT_EQUALS_TEXT`       | `doesntEqual`                         | 1      | `[]`               | `criteriaFilter.notEquals`          | `text`    |
| `CONTAINS`              | `contains`                            | 1      | `[]`               | `criteriaFilter.contains`           | `text`    |
| `NOT_CONTAIN`           | `doesntContain`                       | 1      | `[]`               | `criteriaFilter.notContains`        | `text`    |
| `STARTS_WITH`           | `startsWith`                          | 1      | `[]`               | `criteriaFilter.startsWith`         | `text`    |
| `NOT_STARTS_WITH`       | `doesntStartWith`                     | 1      | `[]`               | `criteriaFilter.notStartsWith`      | `text`    |
| `ENDS_WITH`             | `endsWith`                            | 1      | `[]`               | `criteriaFilter.endsWith`           | `text`    |
| `NOT_ENDS_WITH`         | `doesntEndWith`                       | 1      | `[]`               | `criteriaFilter.notEndsWith`        | `text`    |
| `LIKE`                  | `like`                                | 1      | `[]`               | `criteriaFilter.like`               | `text`    |

Other i18n keys read here, and the error key thrown for an unmapped filter (`:324`):

```text
criteriaFilter.displayModePrefix  criteriaFilter.byMeasure  criteriaFilter.by
filterEditor.conditions.top  filterEditor.conditions.bottom
errors.unsupportedFilter
```

Value order: `filterToDefaultValues` returns `[valueA, valueB]`, and for ranking `[count, measure]` (`:274-277`). Factory call order for ranking is `fn(attribute, measure, count, config)`, so the tile swaps the two (`criteria-filter-tile.tsx:141-147`).

## How it connects

- Dispatched by `FilterTile` for `isMeasureFilter || isNumericFilter || isTextFilter || isRankingFilter` (`components/filter-tile/filter-tile.tsx:115-122`) and by `CascadingLevelFilterTile` (`components/cascading-filter-tile/cascading-level-filter.tsx:138-142`). See [FilterTile](./filter-tile.md), [CascadingFilterTile](./cascading-filter-tile.md).
- Calls `useSynchronizedFilter` (`hooks/use-synchronized-filter.ts:20`), `useFilterTileMenuItems` (`shared/use-filter-tile-menu-items/use-filter-tile-menu-items.ts:21`), `getFilterTileCollapseProps` (`shared/filter-tile-collapsed.ts:33`), and renders [FilterTileContainer](./filter-tile-container.md) (`criteria-filter-tile.tsx:169`).
- Collapsed and vertical renders `CriteriaFilterDisplay`; expanded, or any horizontal arrangement, renders `CriteriaFilterMenu` (`:173-185`).
- Ranking: measure names come from `getRankingMeasureDisplayName` (`packages/sdk-ui/src/domains/data-browser/add-measure-popover/measure-ranking-title`). With `measures`, vertical shows a `RadioGroup` and horizontal a `Dropdown`; without `measures`, the current measure name is shown read-only (`criteria-filter-menu.tsx:302-306`). A level attribute adds its lower-cased granularity after the count (`:210-211`, `:298`).
- Theme: `themeSettings.typography.primaryTextColor` and `themeSettings.general.backgroundColor` through `useThemeContext` (`criteria-filter-menu.tsx:323`, `:267`).
- `CRITERIA_FILTER_MAP`, `FilterOption` and `filterToOption` are also used by:
  - the [filter editor popover](./filter-editor-popover.md): `components/filter-editor-popover/sections/utils.ts:11`, `sections/text-condition-section.tsx:41-52`, `:87`, `sections/numeric-condition-section/types.ts:7-14`, `sections/datetime-condition-section/datetime-condition-section.tsx:42-43`, `:103`, `sections/ranking-condition/ranking-condition-utils.ts:74`;
  - the [FilterWidget](../sdk-ui-widgets/filter-widget.md) condition presentations: `packages/sdk-ui/src/domains/widgets/components/filter-widget/components/condition-numeric.ts:259-304`, `condition-text.ts:244-260`, `rank.ts:167`, `:193`.
- Framework wrappers pass the component through `@sisense/sdk-ui-preact`: Angular renames `onUpdate` to the `filterChange` output (`criteria-filter-tile.component.ts:26-27`); Vue keeps the props as they are (`criteria-filter-tile.ts:13`, `:98`).
- Factories and filter classes: [sdk-data filters](../sdk-data/filters.md).

## Invariants and traps

1. `filterToOption` returns the option **value** (`'numericfromto'`), cast to `FilterOptionType`, which is typed as the **key** union (`'BETWEEN'`) (`criteria-filter-operations.ts:52`, `:261`). Index `CRITERIA_FILTER_MAP` with `FilterOption.X` or a `filterToOption` result, never with a key name.
2. `FilterTile` routes a `MeasureFilter` here, but `filterToOption` has no `FilterTypes.measure` case and throws `UnsupportedFilterError` (`:237-255`). An `ExcludeFilter` is the opposite: the table supports `NOT_BETWEEN`, but `FilterTile` has no exclude branch and renders the unsupported tile (`filter-tile.tsx:115-138`).
3. `NOT_BETWEEN.fn` takes three arguments and drops the trailing config (`:131-133`), so the rebuilt filter loses `guid` and `disabled`; the enable/disable switch has no effect on a not-between filter built through the tile.
4. Every edit rebuilds the filter with config `{ guid, disabled }` only (`criteria-filter-tile.tsx:143-151`). `collapsed` is restored by `useSynchronizedFilter` (`use-synchronized-filter.ts:49-53`); every other config field is dropped. `guid` comes from the prop filter, not the synchronized one.
5. The error key `errors.unsupportedFilter` (`criteria-filter-operations.ts:324`) has no English resource: `packages/sdk-ui/src/infra/translation/resources/en.ts:476` defines only a top-level `unsupportedFilter`. unverified: the thrown message is then the raw key.
6. Numeric inputs fall back to the previous value when the entry is empty or not a number (`criteria-filter-menu.tsx:44`, `:76-80`); the ranked count input ignores an empty entry (`:285`).
7. `CriteriaFilterDisplay` lower-cases the first character of the translated message and prefixes `criteriaFilter.displayModePrefix`, except for ranked options (`criteria-filter-display.tsx:55-57`). `translatedMsgNoVal` derives an input label by translating with `val: '---'` and stripping it (`criteria-filter-operations.ts:306-308`), so a translation must keep `{{val}}` as one token.
8. `EQUALS_TEXT` and `EQUALS_NUMERIC` share `filterFactory.equals` and `criteriaFilter.equals`; only `type` and `symbols` differ. The keys `criteriaFilter.is` and `criteriaFilter.isNot` exist in `en.ts:176-177` and are not referenced by the table.
9. Horizontal arrangement never shows the collapsed text: the header, footer and collapse control belong to the vertical layout of the container (`criteria-filter-tile.tsx:173`).

## Related

- [FilterTile](./filter-tile.md) - the dispatcher and `FilterTileConfig`
- [FilterTileContainer](./filter-tile-container.md) - header, footer, collapse, lock and linked states
- [Filter editor popover](./filter-editor-popover.md) - the second consumer of the operations table
- [CascadingFilterTile](./cascading-filter-tile.md) - renders this tile as a level
- [Overview](./overview.md) - domain map and shared invariants
- [sdk-data filters](../sdk-data/filters.md) - `filterFactory`, `FilterTypes`, operator constants
- [FilterWidget](../sdk-ui-widgets/filter-widget.md) - condition and rank presentations built on the same table
