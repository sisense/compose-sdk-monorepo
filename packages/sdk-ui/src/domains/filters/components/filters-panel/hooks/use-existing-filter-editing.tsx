import { useCallback, useMemo, useState } from 'react';

import type { DataSource, Filter } from '@sisense/sdk-data';
import { filterFactory, isCascadingFilter, isMembersFilter } from '@sisense/sdk-data';

import { FilterEditorPopover } from '@/domains/filters/components/filter-editor-popover/filter-editor-popover';
import { withLevelsBelowCleared } from '@/domains/filters/shared/cascading-levels.js';
import { getFilterAttributeValueType } from '@/domains/filters/shared/filter-attribute-value-type.js';

import type { UseExistingFilterEditingConfig } from '../types';

type UseExistingFilterEditingParams = {
  /** Called with the edited filter when the user applies the change. */
  onFilterChanged: (filter: Filter) => void;
  /** Data source used when the filter does not name one. */
  defaultDataSource?: DataSource;
  /** Data sources available to the editor. */
  dataSources?: DataSource[];
  /** Editing config; the editor renders only when `enabled` is true. */
  config?: UseExistingFilterEditingConfig;
};

type UseExistingFilterEditingReturn = {
  ExistingFilterEditor: () => JSX.Element | null;
  startEditingFilter: (anchorEl: HTMLElement | null, filter: Filter, levelIndex?: number) => void;
};

/**
 * Hook that keeps editing process of existing filters.
 * Returns a function to start editing a filter and a component that renders the filter editing popover.
 *
 * @param params - {@link UseExistingFilterEditingParams}.
 * @returns The `ExistingFilterEditor` component and the `startEditingFilter` function.
 */
export const useExistingFilterEditing = (
  params: UseExistingFilterEditingParams,
): UseExistingFilterEditingReturn => {
  const { config, defaultDataSource, dataSources, onFilterChanged } = params;
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [filterToEdit, setFilterToEdit] = useState<Filter | null>(null);
  const [levelIndexToEdit, setLevelIndexToEdit] = useState<number | null>(null);
  const parentFilters = useMemo(
    () => getParentFilters(filterToEdit, levelIndexToEdit),
    [filterToEdit, levelIndexToEdit],
  );

  const extendedConfig = useMemo(() => {
    const isMembersOnlyMode = filterToEdit && checkForMembersOnlyModeCase(filterToEdit);
    return isMembersOnlyMode ? { ...config, membersOnlyMode: true } : config;
  }, [config, filterToEdit]);

  const handleChange = useCallback(
    (changedFilter: Filter) => {
      let newFilter = changedFilter;
      if (filterToEdit && isCascadingFilter(filterToEdit) && levelIndexToEdit !== null) {
        const levels = filterToEdit.filters.map((filter, index) =>
          index === levelIndexToEdit ? changedFilter : filter,
        );
        newFilter = filterFactory.cascading(
          withLevelsBelowCleared(levelIndexToEdit)(levels),
          filterToEdit.config,
        );
      }
      onFilterChanged(newFilter);

      setLevelIndexToEdit(null);
      setFilterToEdit(null);
    },
    [filterToEdit, levelIndexToEdit, onFilterChanged],
  );

  return {
    ExistingFilterEditor: useCallback(() => {
      return config?.enabled && anchorEl ? (
        <FilterEditorPopover
          filter={
            filterToEdit && isCascadingFilter(filterToEdit) && levelIndexToEdit !== null
              ? filterToEdit.filters[levelIndexToEdit]
              : filterToEdit
          }
          position={{
            anchorEl,
          }}
          parentFilters={parentFilters}
          onChange={handleChange}
          onClose={() => {
            setFilterToEdit(null);
            setAnchorEl(null);
            setLevelIndexToEdit(null);
          }}
          config={extendedConfig}
          defaultDataSource={defaultDataSource}
          dataSources={dataSources}
        />
      ) : null;
    }, [
      anchorEl,
      filterToEdit,
      config,
      handleChange,
      defaultDataSource,
      dataSources,
      levelIndexToEdit,
      extendedConfig,
      parentFilters,
    ]),
    startEditingFilter: useCallback((anchorEl, filter, levelIndex) => {
      setAnchorEl(anchorEl);
      setLevelIndexToEdit(levelIndex ?? null);
      setFilterToEdit(filter);
    }, []),
  };
};

/**
 * Checks whether the filter editor can edit a filter: a cascading filter, or a filter whose
 * attribute has a value type the editor supports.
 *
 * @param filter - Filter to check.
 * @returns True if the filter can be edited.
 */
export function isFilterSupportEditing(filter: Filter): boolean {
  return isCascadingFilter(filter) || getFilterAttributeValueType(filter.attribute) !== null;
}

/**
 * Get parent filters for the given filter.
 *
 * @param filter - The filter to get parent filters for.
 * @param levelIndex - The index of the filter in the cascading filter.
 * @returns The levels above `levelIndex` of a cascading filter, plus the background filter of a
 *   members filter; empty when there is no filter, or no level of a cascading filter is chosen.
 */
function getParentFilters(filter: Filter | null, levelIndex: number | null): Filter[] {
  const parentFilters: Filter[] = [];

  if (!filter) {
    return parentFilters;
  }
  let curFilter: Filter = filter;
  if (isCascadingFilter(filter)) {
    if (levelIndex === null) {
      return parentFilters;
    }
    parentFilters.push(...filter.filters.slice(0, levelIndex));
    curFilter = filter.filters[levelIndex];
  }
  if (isMembersFilter(curFilter) && curFilter.config.backgroundFilter) {
    parentFilters.push(curFilter.config.backgroundFilter);
  }

  return parentFilters;
}

/**
 * Check if the filter should be edited with members only mode.
 *
 * @param filter - Filter to check.
 * @returns True for a cascading filter or a members filter with a background filter.
 */
function checkForMembersOnlyModeCase(filter: Filter): boolean {
  return isCascadingFilter(filter) || (isMembersFilter(filter) && !!filter.config.backgroundFilter);
}
