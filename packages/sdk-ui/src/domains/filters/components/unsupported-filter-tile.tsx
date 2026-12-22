import { useTranslation } from 'react-i18next';

import type { Filter } from '@sisense/sdk-data';

import { FilterContentDisplay } from '@/domains/filters/components/common';
import type { FilterTileDesignOptions } from '@/domains/filters/components/filter-tile-container';
import { FilterTileContainer } from '@/domains/filters/components/filter-tile-container';
import type { FilterTileConfig } from '@/domains/filters/components/filter-tile/types';
import { useFilterTileMenuItems } from '@/domains/filters/shared/use-filter-tile-menu-items/use-filter-tile-menu-items';

/** Props of {@link UnsupportedFilterTile}. */
export type UnsupportedFilterTileProps = {
  /** Filter to display. */
  filter: Filter;
  /** Design options of the tile. */
  design?: FilterTileDesignOptions;
  /** Filter delete callback. */
  onDelete?: () => void;
  /** Filter edit callback. */
  onEdit?: () => void;
  /** Callback to handle filter change (used for lock toggle). */
  onChange?: (filter: Filter) => void;
  /**
   * Configuration for the filter tile.
   */
  config?: FilterTileConfig;
  /**
   * Render header title.
   */
  renderHeaderTitle?: (title: React.ReactNode) => React.ReactNode;
  /**
   * When true, the tile is linked to a FilterWidget and rendered read-only.
   */
  linked?: boolean;
};

/**
 * Filter tile component that renders an unsupported filter (which is not recognized by the JAQL to Filter translation).
 *
 * @param props - {@link UnsupportedFilterTileProps}.
 * @returns A filter tile that shows an "unsupported filter" message instead of the filter's content.
 */
export const UnsupportedFilterTile = (props: UnsupportedFilterTileProps) => {
  const { filter, design, onDelete, onEdit, onChange, config, renderHeaderTitle, linked } = props;
  const { t } = useTranslation();
  const menuItems = useFilterTileMenuItems(filter, config, onChange);

  return (
    <FilterTileContainer
      title={filter.attribute.title ?? ''}
      renderHeaderTitle={renderHeaderTitle}
      renderContent={() => (
        <FilterContentDisplay>{t('unsupportedFilterMessage')}</FilterContentDisplay>
      )}
      design={design}
      locked={filter.config.locked}
      toggleVisible={config?.actions?.toggleFilter?.visible}
      expandVisible={config?.actions?.expandFilter?.visible}
      linked={linked}
      menuItems={menuItems}
      onDelete={onDelete}
      onEdit={onEdit}
    />
  );
};
