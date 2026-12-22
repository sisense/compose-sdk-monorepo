---
type: Component
title: FiltersPanel and filter relations tile
description: The vertical panel that lists one filter tile per filter, its action config and defaults, the add / edit / delete / reorder write-back over a filters-or-relations value, and the read-only tile that announces an OR relation.
resource: packages/sdk-ui/src/domains/filters/components/filters-panel
tags: [sdk-ui, filters, component, filters-panel, filter-relations]
---

## Purpose

`FiltersPanel` renders a header plus one `FilterTile` per filter and reports every change as a whole new `Filter[] | FilterRelations` value through `onFiltersChange`. It is fully controlled: it holds no filter state, only the transient state of the add-filter and edit-filter popovers.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/filters/components/filters-panel/`.

| What             | Where                                                                                                                                                                                                                                                  | API level                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Component        | `FiltersPanel` — `filters-panel.tsx#FiltersPanel` (`asSisenseComponent`, `componentName: 'FiltersPanel'`)                                                                                                                                              | `@public` (`packages/sdk-ui/src/public-api/public.ts#FiltersPanel`)       |
| Props            | `FiltersPanelProps` — `filters-panel.tsx#FiltersPanelProps`                                                                                                                                                                                            | `@public` (`packages/sdk-ui/src/public-api/public.ts#FiltersPanelProps`)  |
| Config           | `FiltersPanelConfig` — `types.ts#FiltersPanelConfig`                                                                                                                                                                                                   | `@public` (`packages/sdk-ui/src/public-api/public.ts#FiltersPanelConfig`) |
| Hook configs     | `UseExistingFilterEditingConfig` `types.ts#UseExistingFilterEditingConfig`, `#UseNewFilterCreationConfig` — `types.ts` (`FilterEditorConfig & { enabled? }`)                                                                                           | not exported                                                              |
| Defaults         | `DEFAULT_FILTERS_PANEL_CONFIG` — `constants.ts#DEFAULT_FILTERS_PANEL_CONFIG`                                                                                                                                                                           | not exported                                                              |
| Layout constants | `#BORDER_COLOR`, `#BORDER_THICKNESS`, `#FILTER_TILE_MIN_WIDTH` — `constants.ts`                                                                                                                                                                        | not exported                                                              |
| Header           | `FiltersPanelHeader` — `filters-panel-header.tsx#FiltersPanelHeader`                                                                                                                                                                                   | not exported                                                              |
| Add flow         | `useNewFilterCreation` — `hooks/use-new-filter-adding.tsx#useNewFilterCreation` (file name and hook name differ)                                                                                                                                       | not exported                                                              |
| Edit flow        | `useExistingFilterEditing` `hooks/use-existing-filter-editing.tsx#useExistingFilterEditing`, `#isFilterSupportEditing`                                                                                                                                 | not exported                                                              |
| Relations tile   | `FilterRelationsTile` — `filter-relations-tile/filter-relations-tile.tsx#FilterRelationsTile`                                                                                                                                                          | not exported                                                              |
| Relations text   | `FilterRelationsTooltip` — `filter-relations-tile/filter-relations-tooltip.tsx#FilterRelationsTooltip`; `generateTooltipLines`, `trimUnnecessaryBrackets` — `filter-relations-tile/tooltip-utils.tsx#generateTooltipLines`, `#trimUnnecessaryBrackets` | not exported                                                              |

## Contract

### Props (`filters-panel.tsx#FiltersPanelProps`)

| Prop                    | Type                                                            | Level       | Notes                                                                                                                                              |
| ----------------------- | --------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `filters`               | `Filter[] \| FilterRelations`                                   | `@public`   | required                                                                                                                                           |
| `onFiltersChange`       | `(filters: Filter[] \| FilterRelations) => void`                | `@public`   | required; receives the full next value                                                                                                             |
| `defaultDataSource`     | `DataSource`                                                    | `@public`   | passed to every tile and both popovers                                                                                                             |
| `config`                | `FiltersPanelConfig`                                            | `@public`   | merged over the defaults by `useDefaults` (`#FiltersPanel`)                                                                                        |
| `dataSources`           | `DataSource[]`                                                  | `@internal` | falls back to `[defaultDataSource]`, else `[]` (`#FiltersPanel`)                                                                                   |
| `hiddenFilterIds`       | `string[]`                                                      | `@alpha`    | guids left out of the tiles but kept in every write-back                                                                                           |
| `filterWidgetLinkedIds` | `readonly string[]`                                             | `@alpha`    | guids whose tile is read-only: no drag handle, no edit, `linked`                                                                                   |
| `filterTilePropsMap`    | `Record<string, { config?: Pick<FilterTileConfig, 'header'> }>` | `@internal` | keyed by guid; only `config.header` is taken (`#filterTileConfigsByGuid`)                                                                          |
| `updateOnEveryChange`   | `{ value: boolean; onChange: (value: boolean) => void }`        | `@internal` | with `config.actions.toggleUpdateOnEveryChange.enabled`, renders the "Update on Every Change" block (`update-on-every-change.tsx`) below the tiles |

### Config defaults (`constants.ts#DEFAULT_FILTERS_PANEL_CONFIG`, values verbatim, one line per action)

```text
actions.addFilter        { enabled: false, multiSelect: { visible: true }, ranking: { visible: true } }
actions.editFilter       { enabled: false, multiSelect: { visible: true }, ranking: { visible: true } }
actions.deleteFilter     { enabled: false }
actions.reorderFilters   { enabled: false }
actions.lockFilter       { enabled: true }
actions.convertToWidget  { enabled: false }
actions.toggleFilter     { visible: true }
actions.expandFilter     { visible: true }
actions.toggleUpdateOnEveryChange { enabled: false }
```

`@internal` members of `FiltersPanelConfig.actions` (`types.ts#FiltersPanelConfig`): `addFilter.multiSelect` `#multiSelect`, `addFilter.ranking` `#ranking`, `editFilter.multiSelect` `#multiSelect`, `editFilter.ranking` `#ranking`, `#reorderFilters`, `#convertToWidget`, `#expandFilter`. `#toggleFilter` is `@sisenseInternal`, `#toggleUpdateOnEveryChange` is `@beta`. The rest (`addFilter.enabled`, `editFilter.enabled`, `deleteFilter`, `lockFilter`) is `@public`.

```text
BORDER_COLOR = '#dadada'    BORDER_THICKNESS = '1px'    FILTER_TILE_MIN_WIDTH = 214
```

### Where each action flag lands

| Flag                                                  | Effect                                                                                                                                                                                                                                          |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `addFilter.enabled`                                   | shows the header `+` button (`filters-panel.tsx#FiltersPanel`) and mounts `NewFilterCreator`                                                                                                                                                    |
| `addFilter` / `editFilter` `.multiSelect`, `.ranking` | forwarded whole as the editor's `FilterEditorConfig` (`#FiltersPanel`)                                                                                                                                                                          |
| `editFilter.enabled`                                  | passes `onEdit` to the tile, only if not linked and `isFilterSupportEditing(filter)` (`hooks/use-existing-filter-editing.tsx#isFilterSupportEditing`)                                                                                           |
| `deleteFilter.enabled`                                | passes `onDelete` to the tile (`filters-panel.tsx#FiltersPanel`)                                                                                                                                                                                |
| `reorderFilters.enabled`                              | enables `ReorderableList` (`#FiltersPanel`)                                                                                                                                                                                                     |
| `lockFilter`, `toggleFilter`, `expandFilter`          | forwarded as the tile's `config.actions` (`#filterTileConfig`)                                                                                                                                                                                  |
| `convertToWidget.enabled`                             | not read by the panel; the dashboarding layer reads it and injects menu items via `filterTilePropsMap`                                                                                                                                          |
| `toggleUpdateOnEveryChange.enabled`                   | shows the Update on Every Change block, together with the `updateOnEveryChange` prop; the panel only reports the flip — holding changes back is the dashboarding layer's ([useComposedDashboard](../sdk-ui-dashboarding/composed-dashboard.md)) |

### Write-back

Every handler follows one shape (`filters-panel.tsx#handleFilterChange`): edit the flat `allFilters` array → `calculateNewRelations(allFilters, relations, newFilters)` → `onFiltersChange(combineFiltersAndRelations(newFilters, newRelations))`.

| Action  | New array                                                               | Anchor                 |
| ------- | ----------------------------------------------------------------------- | ---------------------- |
| change  | replace by `config.guid`                                                | `#handleFilterChange`  |
| reorder | `arrayMove` on the visible filters, spliced back around the hidden ones | `#handleFilterReorder` |
| add     | sdk-data `mergeFilters(allFilters, [newFilter])`                        | `#handleFilterAdd`     |
| delete  | drop by `config.guid`                                                   | `#handleFilterDelete`  |

### Add and edit flows (`hooks/`)

Both hooks return a component plus a start function; the panel renders the component above the tile list (`filters-panel.tsx#FiltersPanel`).

| Hook                       | Returns                                                                       | Flow                                                                                                                                          |
| -------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `useNewFilterCreation`     | `{ NewFilterCreator, startFilterCreation(anchorEl) }`                         | `AddFilterPopover` (attribute picker, anchored to the panel root) yields an empty filter → `FilterEditorPopover` → `onFilterCreated` on Apply |
| `useExistingFilterEditing` | `{ ExistingFilterEditor, startEditingFilter(anchorEl, filter, levelIndex?) }` | `FilterEditorPopover` anchored to the tile's wrapper `div`; `onFilterChanged` on Apply                                                        |

Cascading rules in `useExistingFilterEditing`: the popover edits the single level at `levelIndex`; the levels above it become `parentFilters`, as does a members filter's `config.backgroundFilter` (`getParentFilters`, `hooks/use-existing-filter-editing.tsx#getParentFilters`); Apply rebuilds the filter with `filterFactory.cascading(withLevelsBelowCleared(levelIndex)(levels), config)` (`#handleChange`). A cascading filter, or a members filter with a background filter, opens the editor with `membersOnlyMode: true` (`#extendedConfig`, `#checkForMembersOnlyModeCase`).

### Strings read by tests and hosts

```text
data-testid: filters-panel-header, add-filter-button, filter-relations-tooltip
i18n: filters, filterRelations.andOrFormulaApplied, filterRelations.and, filterRelations.or
theme: filter.panel.{backgroundColor, titleColor, borderWidth, borderColor, dividerLineColor, dividerLineWidth}
```

## How it connects

- `DashboardContainer` renders it in a 240 px column inside a `ThemeProvider` that forces `filter.panel.borderWidth: 0` (`packages/sdk-ui/src/domains/dashboarding/components/dashboard-container.tsx#DashboardContainer`), with `config={config?.filtersPanel}`; see [Dashboard and DashboardById](../sdk-ui-dashboarding/dashboard-components.md). `DashboardFiltersPanelConfig extends FiltersPanelConfig` (`packages/sdk-ui/src/domains/dashboarding/types.ts#DashboardFiltersPanelConfig`) and the dashboard keeps its own copy of the action defaults (`packages/sdk-ui/src/domains/dashboarding/constants.ts#DEFAULT_DASHBOARD_CONFIG`).
- On a Fusion dashboard the action defaults come from user permissions, not from `DEFAULT_FILTERS_PANEL_CONFIG`: see the mapping in [DashboardModel](../sdk-ui-dashboarding/dashboard-model.md).
- `filterWidgetLinkedIds` and `filterTilePropsMap` are computed by the dashboarding layer: [Common filters](../sdk-ui-dashboarding/common-filters.md), [Convert a filter into a widget](../sdk-ui-dashboarding/convert-filter-to-widget.md).
- Wrappers: Angular `csdk-filters-panel` (`packages/sdk-ui-angular/src/lib/components/filters/filters-panel.component.ts#FiltersPanelComponent`), Vue `FiltersPanel` (`packages/sdk-ui-vue/src/components/filters/filters-panel.ts#FiltersPanel`), both over `FiltersPanel` from `@sisense/sdk-ui-preact`.
- Renders [FilterTile](./filter-tile.md) per filter; `ReorderableList` (`../common/reorderable-list.tsx#ReorderableList`) supplies drag and drop; [Filter editor popover](./filter-editor-popover.md) is the editor in both flows; `AddFilterPopover` lives in `packages/sdk-ui/src/domains/data-browser/add-filter-popover/add-filter-popover.tsx#AddFilterPopover`.
- Relation maths is sdk-data's, imported through `@/shared/utils/filter-relations`: see [Filter relations](../sdk-data/filter-relations.md). `FilterRelationsTile` shows `getFilterRelationsDescription(relations, filters)` as tooltip lines.
- `FILTER_TILE_MIN_WIDTH`, `BORDER_COLOR` and `BORDER_THICKNESS` are also imported by [FilterTileContainer](./filter-tile-container.md) (`../filter-tile-container.tsx#FilterTileContainer`).

## Invariants and traps

1. Write back against `allFilters`, never the visible `filters` (`filters-panel.tsx#handleFilterChange`): a handler that maps over the visible list drops every filter in `hiddenFilterIds` from the dashboard.
2. `hiddenFilterIds` filters still occupy their dimension in the add-filter browser: `disabledAttributes` is built from `allFilters`, one entry per cascading level (`#FiltersPanel`).
3. Filters are matched by `config.guid` in every handler. An editor that returns a filter with a fresh guid is not replaced by `handleFilterChange`; it is silently ignored.
4. The relations tile appears only when the relations contain an OR (`hasOrOperator`, `#FiltersPanel`) and is display-only: the panel has no UI to edit relations. It receives the visible `filters`, so a hidden filter's node resolves against a list that lacks it.
5. `FilterTile`'s `onChange(null)` is discarded (`#FiltersPanel`); the panel never removes a filter through a tile change.
6. `NewFilterCreator` and `ExistingFilterEditor` are components created with `useCallback`, so their identity changes with any dependency. The panel passes freshly built arrays (the `dataSources` fallback and `disabledAttributes`, `#FiltersPanel`), so each panel re-render gives React a new component type and remounts the open popover, resetting the editor's draft.
7. `isFilterSupportEditing` (`hooks/use-existing-filter-editing.tsx#isFilterSupportEditing`) is true for any cascading filter and for attributes whose value type resolves to text, numeric or datetime; other filters get no edit affordance even with `editFilter.enabled`.
8. The header border is the literal `'#dadada'` (`filters-panel-header.tsx#PanelHeader`), not `BORDER_COLOR` and not a theme value.
9. The panel imports from the dashboarding domain (`getDividerStyle`, `filters-panel.tsx#PanelWrapper`): a filters → dashboarding dependency that runs against the usual direction. Do not add more.
10. `FilterRelationsTooltipContent` maps lines to keyless fragments (`filter-relations-tooltip.tsx#FilterRelationsTooltipContent`) and its styled block contains a stray `Floating effect` token after `box-shadow` (`#StyledMuiTooltip`); both are existing defects, do not copy.

## Related

- [Filters domain overview](./overview.md) - the domain map
- [FilterTile](./filter-tile.md) - the per-filter dispatcher the panel renders
- [Filter editor popover](./filter-editor-popover.md) - the editor behind add and edit
- [useGetFilterMembers and useSynchronizedFilter](./filter-members-hooks.md) - `helpers.ts` relation transformers for hosts that own the filters value
- [Cascading filter tile](./cascading-filter-tile.md) - the levels edited one at a time
- [Filter relations](../sdk-data/filter-relations.md) - `calculateNewRelations` and guid-keyed leaves
- [Dashboard and DashboardById](../sdk-ui-dashboarding/dashboard-components.md) - `DashboardFiltersPanelConfig`
