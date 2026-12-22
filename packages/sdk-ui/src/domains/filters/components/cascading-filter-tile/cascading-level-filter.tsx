import { useMemo } from 'react';

import type { DataSource, Filter, LevelAttribute } from '@sisense/sdk-data';
import {
  isCustomFilter,
  isDateRangeFilter,
  isMeasureFilter,
  isMembersFilter,
  isNumericFilter,
  isRankingFilter,
  isRelativeDateFilter,
  isTextFilter,
} from '@sisense/sdk-data';

import { UnsupportedFilterTile } from '@/domains/filters/components/unsupported-filter-tile.js';
import { CustomFilterTile } from '@/domains/filters/index.js';
import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { MenuItem } from '@/shared/types/menu-item.js';
import { getSlightlyDifferentColor, TRIANGLE_COLOR_ADJUSTMENT } from '@/shared/utils/color';

import { CriteriaFilterTile } from '../criteria-filter-tile/index.js';
import { DateRangeFilterTile, RelativeDateFilterTile } from '../date-filter/index.js';
import type { CompleteFilterTileDesignOptions } from '../filter-tile-container.js';
import type { FilterTileConfig } from '../filter-tile/types.js';
import { MemberFilterTile } from '../member-filter-tile/index.js';

/**
 * Props of the {@link CascadingLevelFilterTile} component.
 */
export type CascadingLevelFilterTileProps = {
  /** Filter to display. */
  filter: Filter;
  /**
   * Data source the query is run against - e.g. `Sample ECommerce`.
   *
   * If not specified, the query will use the `defaultDataSource` specified in the parent Sisense Context.
   */
  dataSource?: DataSource;
  parentFilters: Filter[];
  /** Callback to handle filter change. */
  onChange: (filter: Filter | null) => void;
  /** Filter edit callback. */
  onEdit?: () => void;

  /** Whether the filter is the last in the list. */
  isLast?: boolean;

  /** Menu items to be displayed in the cascading level filter header. */
  menuItems: MenuItem[];

  /**
   * Config of the containing cascading filter tile, whose control visibility applies to every level.
   */
  config?: FilterTileConfig;

  /**
   * Render header title.
   */
  renderHeaderTitle?: (title: React.ReactNode) => React.ReactNode;
};

const cascadingLevelTileDesign: CompleteFilterTileDesignOptions = {
  header: {
    shouldBeShown: true,
    isCollapsible: true,
    hasBorder: false,
    hasBackgroundFilterIcon: false,
    disableGroupHover: false,
  },
  border: {
    shouldBeShown: false,
  },
  footer: {
    shouldBeShown: false,
  },
} as const;

/**
 * Filter tile component that renders a level filter based on its type.
 *
 * @param props - {@link CascadingLevelFilterTileProps}.
 * @returns The level's filter tile, with a bottom border unless it is the last level.
 */
export const CascadingLevelFilterTile = (props: CascadingLevelFilterTileProps) => {
  const {
    filter,
    dataSource,
    parentFilters,
    onChange,
    isLast,
    onEdit,
    menuItems,
    renderHeaderTitle,
    config,
  } = props;
  const { themeSettings } = useThemeContext();
  const { backgroundColor: bgColor } = themeSettings.general;
  const triangleColor = getSlightlyDifferentColor(bgColor, TRIANGLE_COLOR_ADJUSTMENT);
  // Each level renders a tile of its own, so the containing tile's control visibility has to be
  // carried over — otherwise a hidden control would reappear on every level.
  const toggleVisible = config?.actions?.toggleFilter?.visible;
  const expandVisible = config?.actions?.expandFilter?.visible;
  const filterTileConfig = useMemo(
    () => ({
      actions: {
        lockFilter: {
          // Disables the default filter tile "lock/unlock" menu item
          enabled: false,
        },
        toggleFilter: { visible: toggleVisible },
        expandFilter: { visible: expandVisible },
      },
      header: {
        menu: {
          // Injects the cascading filter tile menu items
          items: menuItems,
        },
      },
    }),
    [menuItems, toggleVisible, expandVisible],
  );

  const attribute = filter.attribute;
  const title = attribute.title;
  const tileProps = {
    attribute,
    dataSource,
    title,
    onChange,
    onUpdate: onChange,
    onEdit,
    tileDesignOptions: cascadingLevelTileDesign,
    config: filterTileConfig,
    renderHeaderTitle,
  };

  const filterTile = isMembersFilter(filter) ? (
    <MemberFilterTile {...tileProps} filter={filter} parentFilters={parentFilters} />
  ) : isDateRangeFilter(filter) ? (
    <DateRangeFilterTile
      {...tileProps}
      filter={filter}
      attribute={attribute as LevelAttribute}
      tiled
    />
  ) : isRelativeDateFilter(filter) ? (
    <RelativeDateFilterTile {...tileProps} filter={filter} arrangement="vertical" />
  ) : isMeasureFilter(filter) ||
    isNumericFilter(filter) ||
    isTextFilter(filter) ||
    isRankingFilter(filter) ? (
    <CriteriaFilterTile {...tileProps} filter={filter} />
  ) : isCustomFilter(filter) ? (
    <CustomFilterTile {...tileProps} filter={filter} />
  ) : (
    <UnsupportedFilterTile
      filter={filter}
      design={cascadingLevelTileDesign}
      config={filterTileConfig}
    />
  );

  return (
    <div
      style={{ borderBottomColor: !isLast ? triangleColor : undefined }}
      className={!isLast ? `csdk-border-0 csdk-border-b csdk-border-solid` : ''}
    >
      {filterTile}
    </div>
  );
};
