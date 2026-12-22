import { useTranslation } from 'react-i18next';

import type { Filter } from '@sisense/sdk-data';
import cloneDeep from 'lodash-es/cloneDeep';
import isPlainObject from 'lodash-es/isPlainObject';
import omit from 'lodash-es/omit';

import { FilterContentDisplay } from '@/domains/filters/components/common';
import type { FilterTileConfig } from '@/domains/filters/components/filter-tile/types';
import { useFilterTileMenuItems } from '@/domains/filters/shared/use-filter-tile-menu-items/use-filter-tile-menu-items';
import { asSisenseComponent } from '@/infra/decorators/component-decorators/as-sisense-component';

import type { FilterTileDesignOptions } from './filter-tile-container';
import { FilterTileContainer } from './filter-tile-container';

/**
 * Props for {@link CustomFilterTile}.
 *
 * @alpha
 */
export interface CustomFilterTileProps {
  /** Custom filter. */
  filter: Filter;
  /**
   * Callback to handle changes in custom filter.
   *
   * @param filter - Custom filter.
   */
  onUpdate: (filter: Filter | null) => void;
  /** Filter delete callback. */
  onDelete?: () => void;
  /** Filter edit callback. */
  onEdit?: () => void;
  /**
   * Design options for the tile.
   *
   * @internal
   */
  tileDesignOptions?: FilterTileDesignOptions;
  /**
   * Configuration for the filter tile.
   */
  config?: FilterTileConfig;

  /**
   * Render header title.
   *
   * @internal
   */
  renderHeaderTitle?: (title: React.ReactNode) => React.ReactNode;
}

/**
 * UI component for a custom filter defined with JAQL.
 *
 * @example
 * ```tsx
 * const filterJaql = { from: 10, to: 20000 };
 *
 * const [customFilter, setCustomFilter] = useState<Filter>(
 *   filterFactory.customFilter(DM.Commerce.Cost, filterJaql),
 * );
 *
 * return (
 *   <CustomFilterTile
 *     filter={customFilter}
 *     onChange={(filter: Filter) => {
 *       setCustomFilter(filter);
 *     }}
 *   />
 * );
 * ```
 * @param props - Custom filter tile props.
 * @returns Custom filter tile component.
 * @group Filter Tiles
 * @alpha
 */
export const CustomFilterTile = asSisenseComponent({
  componentName: 'CustomFilterTile',
})((props: CustomFilterTileProps) => {
  const { t } = useTranslation();

  const { filter, onUpdate, onDelete, onEdit, tileDesignOptions, config, renderHeaderTitle } =
    props;
  // Show the filter without its internal properties, leaving the filter's own JAQL as it is
  const storedJaql = filter.jaql().jaql.filter;
  const filterJaql = isPlainObject(storedJaql)
    ? omit(storedJaql, ['custom', 'isAdvanced', 'filterType'])
    : storedJaql;

  const menuItems = useFilterTileMenuItems(filter, config, onUpdate);

  const getFilterWithToggledDisabled = (filter: Filter): Filter => {
    const newFilter = cloneDeep(filter);
    newFilter.config.disabled = !filter.config.disabled;
    Object.setPrototypeOf(newFilter, filter);
    return newFilter;
  };

  return (
    <FilterTileContainer
      title={filter.attribute.title}
      renderHeaderTitle={renderHeaderTitle}
      renderContent={(collapsed) => (
        <FilterContentDisplay>
          {collapsed ? t('customFilterTileMessage') : JSON.stringify(filterJaql, null, 4)}
        </FilterContentDisplay>
      )}
      disabled={filter.config.disabled}
      onToggleDisabled={() => onUpdate(getFilterWithToggledDisabled(filter))}
      design={tileDesignOptions || { header: { isCollapsible: false } }}
      locked={filter.config.locked}
      toggleVisible={config?.actions?.toggleFilter?.visible}
      expandVisible={config?.actions?.expandFilter?.visible}
      menuItems={menuItems}
      onDelete={onDelete}
      onEdit={onEdit}
    />
  );
});
