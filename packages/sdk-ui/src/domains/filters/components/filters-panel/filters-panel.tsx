import { useCallback, useMemo, useRef } from 'react';

import { arrayMove } from '@dnd-kit/sortable';
import styled from '@emotion/styled';
import type { DataSource, Filter, FilterRelations } from '@sisense/sdk-data';
import { isCascadingFilter, mergeFilters } from '@sisense/sdk-data';

import { getDividerStyle } from '@/domains/dashboarding/utils';
import { FilterTile, type FilterTileConfig } from '@/domains/filters/components/filter-tile';
import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';
import { asSisenseComponent } from '@/infra/decorators/component-decorators/as-sisense-component';
import { useDefaults } from '@/shared/hooks/use-defaults';
import {
  calculateNewRelations,
  combineFiltersAndRelations,
  hasOrOperator,
  splitFiltersAndRelations,
} from '@/shared/utils/filter-relations';

import { ReorderableList } from '../common/reorderable-list';
import { BORDER_COLOR, BORDER_THICKNESS, DEFAULT_FILTERS_PANEL_CONFIG } from './constants';
import { FilterRelationsTile } from './filter-relations-tile';
import { FiltersPanelHeader } from './filters-panel-header';
import {
  isFilterSupportEditing,
  useExistingFilterEditing,
} from './hooks/use-existing-filter-editing';
import { useNewFilterCreation } from './hooks/use-new-filter-adding';
import type { FiltersPanelConfig } from './types';
import { UpdateOnEveryChange } from './update-on-every-change';

const PanelWrapper = styled.div<Themable>`
  background-color: ${({ theme }) => theme.filter.panel.backgroundColor};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  ${({ theme }) =>
    (theme.filter.panel.borderWidth === 0 || theme.filter.panel.borderWidth === undefined) &&
    `border-left: ${getDividerStyle(
      theme.filter.panel.dividerLineColor,
      theme.filter.panel.dividerLineWidth,
    )};`}
  ${({ theme }) =>
    theme.filter.panel.borderWidth > 0 &&
    `border: ${getDividerStyle(theme.filter.panel.borderColor, theme.filter.panel.borderWidth)};`}
  width: fit-content;
  min-width: 240px;
  max-height: 100%;
  overflow: hidden;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
`;

const PanelBody = styled.div`
  background-color: transparent;
  /* The header and the Update on Every Change block keep their height; the tiles scroll in what is left. */
  min-height: 0;
  overflow-y: auto;
  flex-grow: 1;
`;

const PanelBodyInner = styled.div`
  padding: 0px 12px 8px 10px;
`;

const FilterDraggingElement = styled.div<Themable>`
  background-color: ${({ theme }) => theme.general.backgroundColor};
  border: ${BORDER_THICKNESS} solid ${BORDER_COLOR};
  color: ${({ theme }) => theme.typography.primaryTextColor};
  padding: 4px 4px 4px 27px;
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
`;

/**
 * Props of the {@link FiltersPanel} component.
 *
 * @public
 */
export interface FiltersPanelProps {
  /** Array of filters to display. */
  filters: Filter[] | FilterRelations;
  /** Callback to handle changes in filters. */
  onFiltersChange: (filters: Filter[] | FilterRelations) => void;
  /** Default data source used for filter tiles. */
  defaultDataSource?: DataSource;
  /**
   * All data sources available for filter tiles.
   *
   * @internal
   */
  dataSources?: DataSource[];
  /** The configuration for the filters panel. */
  config?: FiltersPanelConfig;
  /**
   * Filter guids to hide from the panel tiles. Hidden filters still apply to widgets
   * and their dimensions still count as occupied in the add-filter browser.
   * Computed by the dashboarding layer from live filter-widget claims.
   *
   * @alpha
   */
  hiddenFilterIds?: string[];
  /**
   * Guids of filters linked to a live FilterWidget. Their tiles render read-only and
   * cannot be reordered. Derived by the dashboarding layer.
   *
   * @alpha
   */
  filterWidgetLinkedIds?: readonly string[];
  /**
   * Extra props for individual filter tiles, keyed by filter guid (`filter.config.guid`).
   *
   * Only the tile header config is taken — e.g. `config.header.menu.items` adds custom menu items
   * to that tile. The tile actions keep following the panel `config.actions`.
   *
   * @internal
   */
  filterTilePropsMap?: Record<string, { config?: Pick<FilterTileConfig, 'header'> }>;
  /**
   * Whether filter changes are applied as soon as they are made, and what to do when the user
   * switches it. The switch block shows when `config.actions.toggleUpdateOnEveryChange.enabled`
   * is on and this is given. Computed by the dashboarding layer.
   *
   * @internal
   */
  updateOnEveryChange?: {
    /** Are filter changes applied as soon as they are made? */
    value: boolean;
    /** Called with the new value when the user flips the switch. */
    onChange: (updateOnEveryChange: boolean) => void;
  };
}

/**
 * Filters panel component that renders a list of filter tiles.
 *
 * @example
 * Here's how to render a filters panel with a set of filters.
 * ```tsx
 * import { useState } from 'react';
 * import { FiltersPanel } from '@sisense/sdk-ui';
 * import { filterFactory, type Filter, type FilterRelations } from '@sisense/sdk-data';
 * import * as DM from './sample-ecommerce-model';
 *
 * export function Example() {
 *   const [filters, setFilters] = useState<Filter[]>([
 *     filterFactory.members(DM.Commerce.Gender, ['Male', 'Female']),
 *     filterFactory.members(DM.Commerce.AgeRange, ['0-18', '19-24']),
 *   ]);
 *
 *   const handleFiltersChange = (updatedFilters: Filter[] | FilterRelations) => {
 *     console.log('Filters changed:', updatedFilters);
 *   };
 *
 *   return (
 *     <FiltersPanel
 *       filters={filters}
 *       defaultDataSource={DM.DataSource}
 *       onFiltersChange={handleFiltersChange}
 *     />
 *   );
 * }
 * ```
 * @group Filter Tiles
 * @public
 */
export const FiltersPanel = asSisenseComponent({
  componentName: 'FiltersPanel',
})(
  ({
    filters: filtersOrFilterRelations,
    onFiltersChange,
    defaultDataSource,
    dataSources,
    config: propConfig,
    hiddenFilterIds,
    filterWidgetLinkedIds,
    filterTilePropsMap,
    updateOnEveryChange,
  }: FiltersPanelProps) => {
    const filtersPanelRef = useRef<HTMLDivElement>(null);
    const filterTilesRef = useRef<(HTMLElement | null)[]>([]);
    const { themeSettings } = useThemeContext();
    const { filters: allFilters, relations } = splitFiltersAndRelations(filtersOrFilterRelations);
    const config = useDefaults(propConfig, DEFAULT_FILTERS_PANEL_CONFIG);
    const filters = hiddenFilterIds?.length
      ? allFilters.filter((f) => !hiddenFilterIds.includes(f.config.guid))
      : allFilters;

    const filterTileConfig = useMemo(
      () => ({
        actions: {
          lockFilter: {
            enabled: config?.actions?.lockFilter?.enabled,
          },
          toggleFilter: {
            visible: config?.actions?.toggleFilter?.visible,
          },
          expandFilter: {
            visible: config?.actions?.expandFilter?.visible,
          },
        },
      }),
      [
        config?.actions?.lockFilter?.enabled,
        config?.actions?.toggleFilter?.visible,
        config?.actions?.expandFilter?.visible,
      ],
    );

    // Memoized per guid so each tile keeps a stable config reference across panel renders.
    const filterTileConfigsByGuid = useMemo<Record<string, FilterTileConfig>>(
      () =>
        Object.fromEntries(
          Object.entries(filterTilePropsMap ?? {}).map(([guid, tileProps]) => [
            guid,
            { ...filterTileConfig, header: tileProps.config?.header },
          ]),
        ),
      [filterTileConfig, filterTilePropsMap],
    );

    // Write-back operates on `allFilters` (not the visible-only `filters`) so hidden
    // filters — e.g. FilterWidget-linked ones excluded via `hiddenFilterIds` — are
    // preserved in the payload; editing/reordering/adding/deleting a visible filter
    // must never drop them from `commonFilters`.
    const handleFilterChange = useCallback(
      (changedFilter: Filter) => {
        const newFilters: Filter[] = allFilters.map((originalFilter) =>
          originalFilter.config.guid === changedFilter.config.guid ? changedFilter : originalFilter,
        );
        const newRelations = calculateNewRelations(allFilters, relations, newFilters);
        onFiltersChange(combineFiltersAndRelations(newFilters, newRelations));
      },
      [allFilters, relations, onFiltersChange],
    );

    const handleFilterReorder = useCallback(
      (fromIndex: number, toIndex: number) => {
        // fromIndex/toIndex address the visible tiles; reorder them, then splice the
        // reordered visible filters back into their slots in `allFilters`, leaving
        // hidden filters at their original positions.
        const reorderedVisible = arrayMove(filters, fromIndex, toIndex);
        let visibleIndex = 0;
        const newFilters = allFilters.map((f) =>
          hiddenFilterIds?.includes(f.config.guid) ? f : reorderedVisible[visibleIndex++],
        );
        const newRelations = calculateNewRelations(allFilters, relations, newFilters);
        onFiltersChange(combineFiltersAndRelations(newFilters, newRelations));
      },
      [onFiltersChange, filters, allFilters, hiddenFilterIds, relations],
    );

    const handleFilterAdd = useCallback(
      (newFilter: Filter) => {
        const newFilters = mergeFilters(allFilters, [newFilter]);
        const newRelations = calculateNewRelations(allFilters, relations, newFilters);
        onFiltersChange(combineFiltersAndRelations(newFilters, newRelations));
      },
      [allFilters, relations, onFiltersChange],
    );

    const handleFilterDelete = useCallback(
      (filter: Filter) => {
        const newFilters = allFilters.filter((f) => f.config.guid !== filter.config.guid);
        const newRelations = calculateNewRelations(allFilters, relations, newFilters);
        onFiltersChange(combineFiltersAndRelations(newFilters, newRelations));
      },
      [allFilters, onFiltersChange, relations],
    );

    const { ExistingFilterEditor, startEditingFilter } = useExistingFilterEditing({
      onFilterChanged: handleFilterChange,
      defaultDataSource: defaultDataSource,
      dataSources: dataSources ? dataSources : defaultDataSource ? [defaultDataSource] : [],
      config: config?.actions?.editFilter,
    });

    const { NewFilterCreator, startFilterCreation } = useNewFilterCreation({
      dataSources: dataSources ? dataSources : defaultDataSource ? [defaultDataSource] : [],
      onFilterCreated: handleFilterAdd,
      defaultDataSource: defaultDataSource,
      config: config?.actions?.addFilter,
      // Use allFilters (not the visible list): hidden filters still occupy their dimension slot
      // in the add-filter browser — one filter per dimension is a hard constraint.
      disabledAttributes: allFilters.flatMap((filter) =>
        isCascadingFilter(filter)
          ? filter.filters.map((levelFilter) => levelFilter.attribute)
          : [filter.attribute],
      ),
    });

    return (
      <PanelWrapper theme={themeSettings} ref={filtersPanelRef}>
        <FiltersPanelHeader
          onAddFilterButtonClick={useCallback(() => {
            // The button renders inside the panel, so the panel element is set by the time it is clicked
            if (filtersPanelRef.current) {
              startFilterCreation(filtersPanelRef.current);
            }
          }, [startFilterCreation])}
          shouldShowAddFilterButton={config?.actions?.addFilter?.enabled}
        />
        <PanelBody>
          <PanelBodyInner>
            {relations && hasOrOperator(relations) && (
              <FilterRelationsTile relations={relations} filters={filters} />
            )}
            {<ExistingFilterEditor />}
            {<NewFilterCreator />}
            <ReorderableList
              disabled={!config?.actions?.reorderFilters?.enabled}
              items={filters.map((filter) => filter.config.guid)}
              onReorder={handleFilterReorder}
              renderItem={({ index, withDragHandle, isDragging }) => {
                const filter = filters[index];
                // A linked tile is read-only — it must not expose a drag handle.
                const isLinked = !!(filter && filterWidgetLinkedIds?.includes(filter.config.guid));

                if (filter && isDragging) {
                  return withDragHandle(
                    <FilterDraggingElement theme={themeSettings}>
                      {isCascadingFilter(filter)
                        ? filter.filters
                            .map((levelFilter) => levelFilter.attribute.title)
                            .join(', ')
                        : filter.attribute.title}
                    </FilterDraggingElement>,
                  );
                }

                return filter ? (
                  <div
                    className="csdk-mt-[6px]"
                    ref={(el) => {
                      filterTilesRef.current[index] = el;
                    }}
                  >
                    <FilterTile
                      onDelete={
                        config?.actions?.deleteFilter?.enabled
                          ? () => handleFilterDelete(filter)
                          : undefined
                      }
                      filter={filter}
                      onChange={(newFilter) => newFilter && handleFilterChange(newFilter)}
                      defaultDataSource={defaultDataSource}
                      renderHeaderTitle={isLinked ? (title) => title : withDragHandle}
                      onEdit={
                        !isLinked &&
                        config?.actions?.editFilter?.enabled &&
                        isFilterSupportEditing(filter)
                          ? (levelIndex) =>
                              startEditingFilter(filterTilesRef.current[index], filter, levelIndex)
                          : undefined
                      }
                      config={filterTileConfigsByGuid[filter.config.guid] ?? filterTileConfig}
                      linked={isLinked}
                    />
                  </div>
                ) : null;
              }}
            />
          </PanelBodyInner>
        </PanelBody>
        {updateOnEveryChange && config?.actions?.toggleUpdateOnEveryChange?.enabled && (
          <UpdateOnEveryChange
            updateOnEveryChange={updateOnEveryChange.value}
            onUpdateOnEveryChangeChange={updateOnEveryChange.onChange}
          />
        )}
      </PanelWrapper>
    );
  },
);
