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

| What                                                                                                                                                                            | Where                                                                                                                                                                                                       | API level                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `CriteriaFilterTile` (`asSisenseComponent`, `componentName: 'CriteriaFilterTile'`)                                                                                              | `components/criteria-filter-tile/criteria-filter-tile.tsx#CriteriaFilterTile`                                                                                                                               | @public (`packages/sdk-ui/src/public-api/public.ts#CriteriaFilterTile`) |
| `CriteriaFilterTileProps`                                                                                                                                                       | `criteria-filter-tile.tsx#CriteriaFilterTileProps`                                                                                                                                                          | @public (`public.ts#CriteriaFilterTileProps`)                           |
| `FilterVariant` (`'vertical' \| 'horizontal'`), `isVertical`                                                                                                                    | `components/common/filter-utils.ts#FilterVariant`, `#isVertical`                                                                                                                                            | type @public (`public.ts#FilterVariant`); `isVertical` not exported     |
| `FilterOption`, `FilterOptionType`, `FilterInfo`, `CRITERIA_FILTER_MAP`                                                                                                         | `components/criteria-filter-tile/criteria-filter-operations.ts#FilterOption`, `#FilterOptionType`, `#FilterInfo`, `#CRITERIA_FILTER_MAP`                                                                    | not exported                                                            |
| `filterToOption`, `filterToDefaultValues`, `valuesToDisplayValues`, `CriteriaFilterValueType`                                                                                   | `criteria-filter-operations.ts#filterToOption`, `#filterToDefaultValues`, `#valuesToDisplayValues`, `#CriteriaFilterValueType`                                                                              | not exported                                                            |
| `getRankingTypeLabel`, `translatedMsgNoVal`, `filterTypeToInputType`                                                                                                            | `criteria-filter-operations.ts#getRankingTypeLabel`, `#translatedMsgNoVal`, `#filterTypeToInputType`                                                                                                        | not exported                                                            |
| `CriteriaFilterMenu` (editor; picks `Single` `criteria-filter-menu.tsx#CriteriaFilterMenuSingle`, `Double` `#CriteriaFilterMenuDouble` or `Ranked` `#CriteriaFilterMenuRanked`) | `components/criteria-filter-tile/criteria-filter-menu.tsx#CriteriaFilterMenu`                                                                                                                               | not exported                                                            |
| `CriteriaFilterDisplay` (collapsed, read-only text)                                                                                                                             | `components/criteria-filter-tile/criteria-filter-display.tsx#CriteriaFilterDisplay`                                                                                                                         | not exported                                                            |
| Angular `CriteriaFilterTileComponent`; Vue `CriteriaFilterTile`                                                                                                                 | `packages/sdk-ui-angular/src/lib/components/filters/criteria-filter-tile.component.ts#CriteriaFilterTileComponent`; `packages/sdk-ui-vue/src/components/filters/criteria-filter-tile.ts#CriteriaFilterTile` | public in each wrapper                                                  |

## Contract

Props (`criteria-filter-tile.tsx#CriteriaFilterTileProps`): `title`, `filter`, `onUpdate` are required; `arrangement` defaults to `'vertical'` (`#CriteriaFilterTile`); `measures` feeds the ranking picker; `onDelete`, `onEdit`, `config` are optional. `tileDesignOptions`, `renderHeaderTitle` and `linked` are `@internal`.

Option keys, quoted from `criteria-filter-operations.ts#FilterOption`. Each value is `filterType + operatorA + operatorB`:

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

`CRITERIA_FILTER_MAP` (`#CRITERIA_FILTER_MAP`) is keyed by those values. `FilterInfo` is `{ fn, inputCount, symbols, message, ranked, type }` (`#FilterInfo`):

| Option                  | `fn` (`filterFactory.`)                   | inputs | `symbols`          | `message`                           | `type`    |
| ----------------------- | ----------------------------------------- | ------ | ------------------ | ----------------------------------- | --------- |
| `EQUALS_NUMERIC`        | `equals`                                  | 1      | `['=']`            | `criteriaFilter.equals`             | `numeric` |
| `NOT_EQUALS_NUMERIC`    | `doesntEqual`                             | 1      | `['≠']`            | `criteriaFilter.notEquals`          | `numeric` |
| `LESS_THAN`             | `lessThan`                                | 1      | `['<']`            | `criteriaFilter.lessThan`           | `numeric` |
| `LESS_THAN_OR_EQUAL`    | `lessThanOrEqual`                         | 1      | `['≤']`            | `criteriaFilter.lessThanOrEqual`    | `numeric` |
| `GREATER_THAN`          | `greaterThan`                             | 1      | `['>']`            | `criteriaFilter.greaterThan`        | `numeric` |
| `GREATER_THAN_OR_EQUAL` | `greaterThanOrEqual`                      | 1      | `['≥']`            | `criteriaFilter.greaterThanOrEqual` | `numeric` |
| `BETWEEN`               | `between`                                 | 2      | `['≥', '≤']`       | `criteriaFilter.between`            | `numeric` |
| `NOT_BETWEEN`           | inline `exclude(between(...))` `#exclude` | 2      | `['≤', '≥']`       | `criteriaFilter.notBetween`         | `exclude` |
| `TOP` (`ranked`)        | `topRanking`                              | 2      | `['Top', 'by']`    | `criteriaFilter.top`                | `ranking` |
| `BOTTOM` (`ranked`)     | `bottomRanking`                           | 2      | `['Bottom', 'by']` | `criteriaFilter.bottom`             | `ranking` |
| `EQUALS_TEXT`           | `equals`                                  | 1      | `[]`               | `criteriaFilter.equals`             | `text`    |
| `NOT_EQUALS_TEXT`       | `doesntEqual`                             | 1      | `[]`               | `criteriaFilter.notEquals`          | `text`    |
| `CONTAINS`              | `contains`                                | 1      | `[]`               | `criteriaFilter.contains`           | `text`    |
| `NOT_CONTAIN`           | `doesntContain`                           | 1      | `[]`               | `criteriaFilter.notContains`        | `text`    |
| `STARTS_WITH`           | `startsWith`                              | 1      | `[]`               | `criteriaFilter.startsWith`         | `text`    |
| `NOT_STARTS_WITH`       | `doesntStartWith`                         | 1      | `[]`               | `criteriaFilter.notStartsWith`      | `text`    |
| `ENDS_WITH`             | `endsWith`                                | 1      | `[]`               | `criteriaFilter.endsWith`           | `text`    |
| `NOT_ENDS_WITH`         | `doesntEndWith`                           | 1      | `[]`               | `criteriaFilter.notEndsWith`        | `text`    |
| `LIKE`                  | `like`                                    | 1      | `[]`               | `criteriaFilter.like`               | `text`    |

Other i18n keys read here, and the error key thrown for an unmapped filter (`#UnsupportedFilterError`):

```text
criteriaFilter.displayModePrefix  criteriaFilter.byMeasure  criteriaFilter.by
filterEditor.conditions.top  filterEditor.conditions.bottom
errors.unsupportedFilter
```

Value order: `filterToDefaultValues` returns `[valueA, valueB]`, and for ranking `[count, measure]` (`#filterToDefaultValues`). Factory call order for ranking is `fn(attribute, measure, count, config)`, so the tile swaps the two (`criteria-filter-tile.tsx#createFilter`).

## How it connects

- Dispatched by `FilterTile` for `isNumericFilter || isTextFilter || isRankingFilter` (`components/filter-tile/filter-tile.tsx#FilterTile`) and by `CascadingLevelFilterTile` (`components/cascading-filter-tile/cascading-level-filter.tsx#CascadingLevelFilterTile`). See [FilterTile](./filter-tile.md), [CascadingFilterTile](./cascading-filter-tile.md).
- Calls `useSynchronizedFilter` (`hooks/use-synchronized-filter.ts#useSynchronizedFilter`), `useFilterTileMenuItems` (`shared/use-filter-tile-menu-items/use-filter-tile-menu-items.ts#useFilterTileMenuItems`), `getFilterTileCollapseProps` (`shared/filter-tile-collapsed.ts#getFilterTileCollapseProps`), and renders [FilterTileContainer](./filter-tile-container.md) (`criteria-filter-tile.tsx#CriteriaFilterTile`).
- Collapsed and vertical renders `CriteriaFilterDisplay`; expanded, or any horizontal arrangement, renders `CriteriaFilterMenu` (`#CriteriaFilterMenu`).
- Ranking: measure names come from `getRankingMeasureDisplayName` (`packages/sdk-ui/src/domains/data-browser/add-measure-popover/measure-ranking-title`). With `measures`, vertical shows a `RadioGroup` and horizontal a `Dropdown`; without `measures`, the current measure name is shown read-only (`criteria-filter-menu.tsx#CriteriaFilterMenuRanked`). A level attribute adds its lower-cased granularity after the count (`#dateLevelLabel`, `#CriteriaFilterMenuRanked`).
- Theme: `themeSettings.typography.primaryTextColor` and `themeSettings.general.backgroundColor` through `useThemeContext` (`criteria-filter-menu.tsx#CriteriaFilterMenu`, `#displayName`).
- `CRITERIA_FILTER_MAP`, `FilterOption` and `filterToOption` are also used by:
  - the [filter editor popover](./filter-editor-popover.md): `components/filter-editor-popover/sections/utils.ts#getCriteriaFilterBuilder`, `sections/text-condition-section.tsx#TextCondition`, `datetime-condition-section.tsx#condition`, `sections/numeric-condition-section/types.ts#EQUALS`, `sections/datetime-condition-section/datetime-condition-section.tsx#TOP`, `#getDatetimeConditionFilterData`, `sections/ranking-condition/ranking-condition-utils.ts#builder`;
  - the [FilterWidget](../sdk-ui-widgets/filter-widget.md) condition presentations: `packages/sdk-ui/src/domains/widgets/components/filter-widget/components/condition-numeric.ts#OP_TO_FILTER_OPTION`, `condition-text.ts#OP_TO_FILTER_OPTION`, `rank.ts#info`, `criteria-filter-tile.tsx#filter`.
- Framework wrappers pass the component through `@sisense/sdk-ui-preact`: Angular renames `onUpdate` to the `filterChange` output (`criteria-filter-tile.component.ts#CriteriaFilterTileProps`); Vue keeps the props as they are (`criteria-filter-tile.ts#CriteriaFilterTileProps`, `#setup`).
- Factories and filter classes: [sdk-data filters](../sdk-data/filters.md).

## Invariants and traps

1. `filterToOption` returns the option **value** (`'numericfromto'`), cast to `FilterOptionType`, which is typed as the **key** union (`'BETWEEN'`) (`criteria-filter-operations.ts#FilterOptionType`, `#filterToOption`). Index `CRITERIA_FILTER_MAP` with `FilterOption.X` or a `filterToOption` result, never with a key name.
2. `filterToOption` has no `FilterTypes.measure` case and throws `UnsupportedFilterError` (`#UnsupportedFilterError`), so `FilterTile` does not route a `MeasureFilter` here and it renders the unsupported tile. `CascadingLevelFilterTile` (`components/cascading-filter-tile/cascading-level-filter.tsx#CascadingLevelFilterTile`) still routes a `MeasureFilter` level here, so that path still throws. An `ExcludeFilter` is the same case: the table supports `NOT_BETWEEN`, but `FilterTile` has no exclude branch and renders the unsupported tile (`filter-tile.tsx#FilterTile`).
3. `NOT_BETWEEN.fn` takes three arguments and drops the trailing config (`criteria-filter-operations.ts#CRITERIA_FILTER_MAP`), so the rebuilt filter loses `guid` and `disabled`; the enable/disable switch has no effect on a not-between filter built through the tile.
4. Every edit rebuilds the filter with config `{ guid, disabled }` only (`criteria-filter-tile.tsx#createFilter`). `collapsed` is restored by `useSynchronizedFilter` (`use-synchronized-filter.ts#filterToSet`); every other config field is dropped. `guid` comes from the prop filter, not the synchronized one.
5. The error key `errors.unsupportedFilter` (`criteria-filter-operations.ts#UnsupportedFilterError`) has no English resource: `packages/sdk-ui/src/infra/translation/resources/en.ts#openCalendar` defines only a top-level `unsupportedFilter`. unverified: the thrown message is then the raw key.
6. Numeric inputs fall back to the previous value when the entry is empty or not a number (`criteria-filter-menu.tsx#isValidNumericValue`, `#callback`); the ranked count input ignores an empty entry (`#callback`).
7. `CriteriaFilterDisplay` lower-cases the first character of the translated message and prefixes `criteriaFilter.displayModePrefix`, except for ranked options (`criteria-filter-display.tsx#displayText`). `translatedMsgNoVal` derives an input label by translating with `val: '---'` and stripping it (`criteria-filter-operations.ts#translatedMsgNoVal`), so a translation must keep `{{val}}` as one token.
8. `EQUALS_TEXT` and `EQUALS_NUMERIC` share `filterFactory.equals` and `criteriaFilter.equals`; only `type` and `symbols` differ. The keys `criteriaFilter.is` and `criteriaFilter.isNot` exist in `en.ts#greaterThanOrEqual` and are not referenced by the table.
9. Horizontal arrangement never shows the collapsed text: the header, footer and collapse control belong to the vertical layout of the container (`criteria-filter-tile.tsx#renderContent`).

## Related

- [FilterTile](./filter-tile.md) - the dispatcher and `FilterTileConfig`
- [FilterTileContainer](./filter-tile-container.md) - header, footer, collapse, lock and linked states
- [Filter editor popover](./filter-editor-popover.md) - the second consumer of the operations table
- [CascadingFilterTile](./cascading-filter-tile.md) - renders this tile as a level
- [Overview](./overview.md) - domain map and shared invariants
- [sdk-data filters](../sdk-data/filters.md) - `filterFactory`, `FilterTypes`, operator constants
- [FilterWidget](../sdk-ui-widgets/filter-widget.md) - condition and rank presentations built on the same table
