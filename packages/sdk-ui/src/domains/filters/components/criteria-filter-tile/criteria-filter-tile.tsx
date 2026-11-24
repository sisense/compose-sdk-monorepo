import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { Filter, Measure } from '@sisense/sdk-data';

import { getRankingMeasureDisplayName } from '@/domains/data-browser/add-measure-popover/measure-ranking-title';
import { useSynchronizedFilter } from '@/domains/filters/hooks/use-synchronized-filter.js';
import { getFilterTileCollapseProps } from '@/domains/filters/shared/filter-tile-collapsed';
import { useSyncedState } from '@/shared/hooks/use-synced-state.js';

import { asSisenseComponent } from '../../../../infra/decorators/component-decorators/as-sisense-component';
import { useFilterTileMenuItems } from '../../shared/use-filter-tile-menu-items/use-filter-tile-menu-items.js';
import type { FilterVariant } from '../common/filter-utils.js';
import { isVertical } from '../common/filter-utils.js';
import type { FilterTileDesignOptions } from '../filter-tile-container.js';
import { FilterTileContainer } from '../filter-tile-container.js';
import type { FilterTileConfig } from '../filter-tile/types.js';
import { CriteriaFilterDisplay } from './criteria-filter-display.js';
import { CriteriaFilterMenu } from './criteria-filter-menu.js';
import type { CriteriaFilterValueType, FilterInfo } from './criteria-filter-operations.js';
import {
  CRITERIA_FILTER_MAP,
  filterToDefaultValues,
  filterToOption,
  valuesToDisplayValues,
} from './criteria-filter-operations.js';

/**
 * Props of the {@link CriteriaFilterTile} component.
 *
 * @public
 */
export interface CriteriaFilterTileProps {
  /** Title for the filter tile, which is rendered into the header. */
  title: string;
  /** Text or numeric filter object to initialize filter type and default values. */
  filter: Filter;
  /** Arrangement of the filter inputs. Use vertical for standard filter tiles and horizontal for toolbars. */
  arrangement?: FilterVariant;
  /** Callback called with the updated filter object. */
  onUpdate: (filter: Filter) => void;
  /** Filter delete callback. */
  onDelete?: () => void;
  /** Filter edit callback. */
  onEdit?: () => void;
  /** List of available measures to rank by. Required only for ranking filters. */
  measures?: Measure[];
  /**
   * Design options for the filter tile component.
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
  /**
   * When true, the tile is linked to a FilterWidget and rendered read-only.
   *
   * @internal
   */
  linked?: boolean;
}

/**
 * UI component that allows the user to filter numeric or text attributes according to
 * a number of built-in operations defined in the numeric filter, text filter, or ranking filter.
 *
 * The arrangement prop determines whether the filter is rendered vertically or horizontally, with the latter intended for toolbar use and omitting title, enable/disable, and collapse/expand functionality.
 *
 * @example
 * ```tsx
 * const initialRevenueFilter = filterFactory.greaterThanOrEqual(DM.Commerce.Revenue, 10000);
 * const [revenueFilter, setRevenueFilter] = useState<Filter | null>(initialRevenueFilter);
 *
 * return (
 *   <CriteriaFilterTile
 *     title={'Revenue'}
 *     filter={revenueFilter}
 *     onUpdate={setRevenueFilter}
 *   />
 * );
 * ```
 *
 * <img src="media://criteria-filter-tile-example-1.png" width="300px" />
 * @param props - Criteria filter tile props.
 * @returns Criteria filter tile component.
 * @group Filter Tiles
 * @public
 */
export const CriteriaFilterTile = asSisenseComponent({ componentName: 'CriteriaFilterTile' })(
  (props: CriteriaFilterTileProps) => {
    const {
      title,
      filter: filterFromProps,
      arrangement = 'vertical',
      onUpdate: updateFilterFromProps,
      onDelete,
      onEdit,
      measures,
      tileDesignOptions,
      config,
      renderHeaderTitle,
      linked,
    } = props;

    const { filter, updateFilter } = useSynchronizedFilter(filterFromProps, updateFilterFromProps);

    const menuItems = useFilterTileMenuItems(filter, config, updateFilter);

    const disabled = filter.config.disabled;

    const filterOption = filterToOption(filter);
    const filterInfo: FilterInfo = CRITERIA_FILTER_MAP[filterOption];

    // These variables will change throughout filter editing
    const defaultValues: CriteriaFilterValueType[] = useMemo(
      () => filterToDefaultValues(filter),
      [filter],
    );

    const [values, setValues] = useSyncedState<CriteriaFilterValueType[]>(defaultValues);

    // callback to update filter values
    const updateValues = (newValues: CriteriaFilterValueType[]) => {
      setValues(newValues);
      const newFilter = createFilter(newValues, disabled);
      updateFilter(newFilter);
    };

    const createFilter = useCallback(
      (newValues: CriteriaFilterValueType[], newDisabled: boolean): Filter => {
        if (filterInfo.ranked) {
          // for ranked functions, Measure must come before count.
          return filterInfo.fn(filter.attribute, newValues?.[1], newValues?.[0], {
            guid: filterFromProps.config.guid,
            disabled: newDisabled,
          });
        }
        return filterInfo.fn(filter.attribute, ...newValues, {
          guid: filterFromProps.config.guid,
          disabled: newDisabled,
        });
      },
      [filterFromProps.config.guid, filter.attribute, filterInfo],
    );

    const { t } = useTranslation();

    const collapsedDisplayValues = useMemo((): (string | number)[] => {
      if (filterInfo.ranked) {
        return [
          values[0] as string | number,
          getRankingMeasureDisplayName((values[1] as Measure) ?? null, t),
        ];
      }
      return valuesToDisplayValues(values);
    }, [values, filterInfo.ranked, t]);

    return (
      <FilterTileContainer
        title={title}
        renderHeaderTitle={renderHeaderTitle}
        renderContent={(collapsed, tileDisabled) => {
          return collapsed && isVertical(arrangement) ? (
            <CriteriaFilterDisplay filterType={filterOption} values={collapsedDisplayValues} />
          ) : (
            <CriteriaFilterMenu
              filterType={filterOption}
              arrangement={arrangement}
              defaultValues={values}
              onUpdate={updateValues}
              disabled={tileDisabled}
              measures={measures}
              attribute={filter.attribute}
            />
          );
        }}
        arrangement={arrangement}
        disabled={disabled}
        onToggleDisabled={() => {
          const newDisabled = !disabled;
          const newFilter = createFilter(values, newDisabled);
          updateFilter(newFilter);
        }}
        design={tileDesignOptions}
        locked={filter.config.locked}
        toggleVisible={config?.actions?.toggleFilter?.visible}
        expandVisible={config?.actions?.expandFilter?.visible}
        {...getFilterTileCollapseProps(filter, updateFilter)}
        linked={linked}
        menuItems={menuItems}
        onDelete={onDelete}
        onEdit={onEdit}
      />
    );
  },
);
