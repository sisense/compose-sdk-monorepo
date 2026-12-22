import type { CascadingFilter, Filter } from '@sisense/sdk-data';
import { filterFactory, isCascadingFilter } from '@sisense/sdk-data';

import { getFilterCompareId } from '@/domains/widgets/components/widget-by-id/utils';
import { TranslatableError } from '@/infra/translation/translatable-error';
import { clearMembersFilter } from '@/shared/utils/filters';
import { haveSameAttribute } from '@/shared/utils/filters-comparator';

import type { FiltersIgnoringRules, PureFilter } from './types.js';
import { isEqualMembersFilters } from './utils.js';

/**
 * Flattens cascading filters into a single array of filters.
 *
 * @param filters - Filters, possibly including cascading filters.
 * @returns The flat list of level and plain filters, plus a map from each cascading filter guid
 *   to its level filters.
 */
export function flattenCascadingFilters(filters: Filter[]): {
  flatFilters: PureFilter[];
  cascadingToPureFiltersMap: Record<string, PureFilter[]>;
} {
  const cascadingToPureFiltersMap: Record<string, PureFilter[]> = {};
  const flatFilters = filters.reduce<Filter[]>((acc, filter) => {
    if (isCascadingFilter(filter)) {
      if (!cascadingToPureFiltersMap[filter.config.guid]) {
        cascadingToPureFiltersMap[filter.config.guid] = [];
      }
      filter.filters.forEach((levelFilter) => {
        cascadingToPureFiltersMap[filter.config.guid].push(levelFilter);
        acc.push(levelFilter);
      });
    } else {
      acc.push(filter);
    }
    return acc;
  }, []);
  return { flatFilters, cascadingToPureFiltersMap };
}

/**
 * Represents a group of filters that were previously cascading
 * and should be reassembled back into CascadingFilter.
 */
type CascadingGroup = { groupId: string; filters: Filter[]; previousFilters: Filter[] };

/**
 * Options for reassembling level filters into cascading filters.
 */
type CascadingReassemblyConfig = { shouldResetFiltersDeeperThanModified?: boolean };

/**
 * Reassembles flattened filters back into cascading filters based on original cascading filters.
 *
 * @param updatedFilters - Updated pure filters to reassemble.
 * @param originalFilters - Original filters with maybe cascading filters.
 * @param config - Optional reassembly options; `shouldResetFiltersDeeperThanModified` clears the
 *   members of every level filter deeper than the deepest modified one.
 * @returns Reassembled filters.
 */
export function reassembleCascadingFilters(
  updatedFilters: PureFilter[],
  originalFilters: (PureFilter | CascadingFilter)[],
  config?: CascadingReassemblyConfig,
): (PureFilter | CascadingFilter)[] {
  const originalCascadingFilters = originalFilters.filter(isCascadingFilter);
  const regroupedFilters = combineFiltersIntoCascadingGroups(
    updatedFilters,
    originalCascadingFilters,
  );
  return regroupedFilters.map((filterOrGroup) => {
    if (isCascadingGroup(filterOrGroup)) {
      const originalCascadingFilter = originalCascadingFilters.find(
        (cascadingFilter) => cascadingFilter.config.guid === filterOrGroup.groupId,
      );
      if (!originalCascadingFilter) {
        throw new TranslatableError('errors.cascadingFilterOriginalNotFound');
      }
      const shouldResetFiltersDeeperThanModified = config?.shouldResetFiltersDeeperThanModified;
      return createNewCascadingFilter(filterOrGroup, originalCascadingFilter, {
        shouldResetFiltersDeeperThanModified,
      });
    }

    return filterOrGroup;
  });
}

function isCascadingGroup(filterOrGroup: Filter | CascadingGroup): filterOrGroup is CascadingGroup {
  return 'groupId' in filterOrGroup;
}

/**
 * Combines updated filters into cascading groups based on original cascading filters.
 *
 * @param updatedFilters - Updated pure filters to group.
 * @param originalCascadingFilters - Original cascading filters whose level filters define the
 *   groups.
 * @returns Filters that belong to no cascading filter as is, and one group per original cascading
 *   filter, in order of first appearance.
 */
function combineFiltersIntoCascadingGroups(
  updatedFilters: Filter[],
  originalCascadingFilters: CascadingFilter[],
): (Filter | CascadingGroup)[] {
  const groupedFilters: (Filter | CascadingGroup)[] = [];
  updatedFilters.forEach((mergedFilter) => {
    const originalCascadingFilter = originalCascadingFilters.find((cascadingFilter) =>
      cascadingFilter.filters.some(
        (levelFilter) => getFilterCompareId(levelFilter) === getFilterCompareId(mergedFilter),
      ),
    );
    if (originalCascadingFilter) {
      const groupId = originalCascadingFilter.config.guid;
      const group = groupedFilters.find((group) => 'groupId' in group && group.groupId === groupId);
      if (group) {
        (group as CascadingGroup).filters.push(mergedFilter);
      } else {
        groupedFilters.push({
          groupId,
          filters: [mergedFilter],
          previousFilters: originalCascadingFilter.filters,
        });
      }
    } else {
      groupedFilters.push(mergedFilter);
    }
  });
  return groupedFilters;
}

/**
 * Creates a new cascading filter from the cascading group.
 *
 * @param cascadingGroup - Group of level filters to turn into a cascading filter.
 * @param originalCascadingFilter - Original cascading filter the group came from; supplies the guid
 *   and the previous disabling status.
 * @param config - Optional reassembly options; `shouldResetFiltersDeeperThanModified` clears the
 *   members of every level filter deeper than the deepest modified one.
 * @returns The new cascading filter.
 */
function createNewCascadingFilter(
  cascadingGroup: CascadingGroup,
  originalCascadingFilter: CascadingFilter,
  config?: CascadingReassemblyConfig,
) {
  const newLevelFilters = config?.shouldResetFiltersDeeperThanModified
    ? resetFiltersDeeperThanModified(cascadingGroup.filters, cascadingGroup.previousFilters)
    : cascadingGroup.filters;

  const newDisabled = calculateDisablingStatus(
    newLevelFilters,
    originalCascadingFilter.config.disabled,
  );

  return filterFactory.cascading(newLevelFilters, {
    guid: originalCascadingFilter.config.guid,
    disabled: newDisabled,
  });
}

/**
 * Calculates new cascading filter disabling status.
 * Checks if any of the level filters disabling status was changed.
 *
 * @param levelFilters - New level filters of the cascading filter.
 * @param previousDisablingStatus - Disabling status of the original cascading filter.
 * @returns The opposite of `previousDisablingStatus` when any level filter differs from it,
 *   otherwise `previousDisablingStatus`.
 */
function calculateDisablingStatus(
  levelFilters: PureFilter[],
  previousDisablingStatus: boolean,
): boolean {
  const wasDisablingStatusChanged = levelFilters.some(
    (filter) => filter.config.disabled !== previousDisablingStatus,
  );
  return wasDisablingStatusChanged ? !previousDisablingStatus : previousDisablingStatus;
}

/**
 * Converts cascading filters to pure filters and vice versa.
 *
 * @param complexFilters - All filters, including cascading filters.
 * @param updateComplexFilters - A function to update complex filters.
 * @param complexFiltersIgnoringRules - Filters ignoring rules for complex filters.
 * @returns Converted pure filters and a decorated filters updater.
 */
export function withCascadingFiltersConversion(
  complexFilters: (PureFilter | CascadingFilter)[],
  updateComplexFilters: (filters: (PureFilter | CascadingFilter)[]) => void,
  complexFiltersIgnoringRules: FiltersIgnoringRules,
): {
  pureFilters: PureFilter[];
  updateFilters: (filters: PureFilter[]) => void;
  pureFiltersIgnoringRules: FiltersIgnoringRules;
} {
  const { flatFilters, cascadingToPureFiltersMap } = flattenCascadingFilters(complexFilters);

  const updateFilters = (newFilters: PureFilter[]) => {
    const newComplexFilters = reassembleCascadingFilters(newFilters, complexFilters, {
      shouldResetFiltersDeeperThanModified: true,
    });
    updateComplexFilters(newComplexFilters);
  };

  return {
    pureFilters: flatFilters,
    updateFilters,
    pureFiltersIgnoringRules: convertFiltersIgnoringRules(
      complexFiltersIgnoringRules,
      cascadingToPureFiltersMap,
    ),
  };
}

/**
 * Resets level filters deeper than the deepest modified filter.
 *
 * After changing filters, that previously were cascading, we need to reset
 * all filters deeper than the deepest modified filter before reassambling them back to cascading filters.
 *
 * @param newLevelFilters - New level filters that possibly modified.
 * @param previousLevelFilters - Previous level filters from cascading to compare.
 * @returns Filters with deeper filters reset.
 */
function resetFiltersDeeperThanModified(
  newLevelFilters: PureFilter[],
  previousLevelFilters: PureFilter[],
) {
  // Find index of the deepest modified filter in new filters
  const deepestModifiedNewFilterIndex = newLevelFilters.reduce(
    (deepestIndex, newFilter, currentIndex) => {
      const previousFilter = previousLevelFilters.find((filter) =>
        haveSameAttribute(filter, newFilter),
      );

      if (previousFilter && !isEqualMembersFilters(newFilter, previousFilter)) {
        return currentIndex;
      }

      return deepestIndex;
    },
    -1,
  );

  // If no modified filters found, return filters as is
  if (deepestModifiedNewFilterIndex === -1) {
    return newLevelFilters;
  }

  // Reset filters deeper than the deepest modified filter
  return newLevelFilters.map((newFilter, index) => {
    if (index > deepestModifiedNewFilterIndex) {
      return clearMembersFilter(newFilter);
    }
    return newFilter;
  });
}

/**
 * Converts complex filters (with possibly cascading filters) ignoring rules
 * to pure filters ignoring rules.
 *
 * @param filtersIgnoringRules - Ignoring rules that may reference cascading filter guids.
 * @param cascadingToPureFiltersMap - Map from each cascading filter guid to its level filters.
 * @returns Ignoring rules where each cascading filter guid is replaced by the guids of its level
 *   filters.
 */
function convertFiltersIgnoringRules(
  filtersIgnoringRules: FiltersIgnoringRules,
  cascadingToPureFiltersMap: Record<string, Filter[]>,
): FiltersIgnoringRules {
  return {
    all: filtersIgnoringRules.all,
    ids:
      filtersIgnoringRules.ids?.reduce<string[]>((acc, id) => {
        const pureFilters = cascadingToPureFiltersMap[id];
        if (pureFilters) {
          return acc.concat(pureFilters.map((f) => f.config.guid));
        }
        return acc.concat(id);
      }, []) || [],
  };
}
