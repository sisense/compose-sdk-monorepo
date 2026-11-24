import type { CascadingFilter, DataSource, Filter } from '@sisense/sdk-data';
import { filterFactory, isCascadingFilter } from '@sisense/sdk-data';

import { useSynchronizedFilter } from '@/domains/filters/hooks/use-synchronized-filter.js';
import { withLevelsBelowCleared } from '@/domains/filters/shared/cascading-levels.js';
import { areFiltersEqual } from '@/shared/utils/filters-comparator.js';
import { cloneFilterAndToggleDisabled } from '@/shared/utils/filters.js';

import { asSisenseComponent } from '../../../../infra/decorators/component-decorators/as-sisense-component.js';
import type { FilterVariant } from '../common/filter-utils.js';
import { FilterTileContainer } from '../filter-tile-container.js';
import type { FilterTileConfig } from '../filter-tile/types.js';
import { CascadingLevelFilterTile } from './cascading-level-filter.js';
import { useCascadingFilterTileMenuItems } from './use-cascadding-filter-tile-menu-items/use-cascadding-filter-tile-menu-items.js';

/**
 * Props for {@link CascadingFilterTile}.
 *
 * @alpha
 */
export interface CascadingFilterTileProps {
  /** Cascading filter object to initialize filter type and default values. */
  filter: Filter;
  /**
   * Data source the query is run against - e.g. `Sample ECommerce`.
   *
   * If not specified, the query will use the `defaultDataSource` specified in the parent Sisense Context.
   */
  dataSource?: DataSource;
  /** Arrangement of the filter inputs. Use vertical for standard filter tiles and horizontal for toolbars. */
  arrangement?: FilterVariant;
  /** Callback returning filter object, or null for failure. */
  onChange: (filter: Filter) => void;
  /** Filter delete callback. */
  onDelete?: () => void;
  /** Filter edit callback. */
  onEdit?: (levelIndex: number) => void;
  /**
   * Configuration for the filter tile.
   */
  config?: FilterTileConfig;
  /**
   * Render header title (first cascading level filter only).
   *
   * @internal
   */
  renderHeaderTitle?: (title: React.ReactNode) => React.ReactNode;
}

/**
 * UI component representing group of cascading (dependent) filters.
 *
 * @param props - Cascading filter tile props.
 * @returns Cascading filter tile component.
 * @group Filter Tiles
 * @alpha
 */
export const CascadingFilterTile = asSisenseComponent({ componentName: 'CascadingFilterTile' })(
  (props: CascadingFilterTileProps) => {
    const {
      filter: filterFromProps,
      arrangement,
      onChange: updateFilterFromProps,
      onDelete,
      dataSource,
      onEdit,
      config,
      renderHeaderTitle,
    } = props;

    // The public prop is the base `Filter`; this tile is only ever given a cascading one
    const cascadingFilterFromProps = filterFromProps as CascadingFilter;
    const { filter, updateFilter } = useSynchronizedFilter<CascadingFilter>(
      cascadingFilterFromProps,
      updateFilterFromProps,
    );

    const menuItems = useCascadingFilterTileMenuItems(filter, config, updateFilter);

    const levelFilters = filter.filters;

    const handleLevelFilterChange = (
      changedLevelFilter: Filter,
      changedLevelFilterIndex: number,
    ) => {
      // Expanding or collapsing a level leaves its value as is, so the levels below are kept
      const isValueChanged = !areFiltersEqual(
        filter.filters[changedLevelFilterIndex],
        changedLevelFilter,
      );
      const levelFilters = filter.filters.map((levelFilter, index) =>
        index === changedLevelFilterIndex ? changedLevelFilter : levelFilter,
      );
      const newLevelFilters = isValueChanged
        ? withLevelsBelowCleared(changedLevelFilterIndex)(levelFilters)
        : levelFilters;

      const newCascadingFilter = filterFactory.cascading(newLevelFilters, filter.config);

      if (isCascadingFilter(newCascadingFilter)) {
        updateFilter(newCascadingFilter);
      }
    };

    const handleToggleDisabled = () => {
      const newCascadingFilter = cloneFilterAndToggleDisabled(filter);
      updateFilter(newCascadingFilter);
    };

    return (
      <FilterTileContainer
        renderContent={() => {
          const parentFilters: Filter[] = [];
          return levelFilters.map((levelFilter, index) => {
            const currentParentFilters = [...parentFilters];
            parentFilters.push(levelFilter);
            return (
              <CascadingLevelFilterTile
                key={index}
                filter={levelFilter}
                dataSource={dataSource}
                parentFilters={currentParentFilters}
                onChange={(newFilter) => {
                  return newFilter ? handleLevelFilterChange(newFilter, index) : null;
                }}
                isLast={index === levelFilters.length - 1}
                onEdit={onEdit ? () => onEdit?.(index) : undefined}
                renderHeaderTitle={index === 0 ? renderHeaderTitle : undefined}
                menuItems={menuItems}
                config={config}
              />
            );
          });
        }}
        arrangement={arrangement}
        disabled={filter.config.disabled}
        onToggleDisabled={handleToggleDisabled}
        design={{
          header: {
            shouldBeShown: false,
            disableGroupHover: true,
          },
        }}
        locked={filter.config.locked}
        // Only the switch belongs to this container: its own header is hidden, so the
        // expand/collapse control is rendered by each level tile instead.
        toggleVisible={config?.actions?.toggleFilter?.visible}
        onDelete={onDelete}
      />
    );
  },
);
