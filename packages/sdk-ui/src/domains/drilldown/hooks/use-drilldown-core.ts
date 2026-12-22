/* eslint-disable @typescript-eslint/no-use-before-define */
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { type TFunction } from '@sisense/sdk-common';
import type { Attribute, Column, MembersFilter } from '@sisense/sdk-data';
import { filterFactory } from '@sisense/sdk-data';
import last from 'lodash-es/last';

import { translateColumnToAttribute } from '@/domains/visualizations/core/chart-data-options/utils';
import { TranslatableError } from '@/infra/translation/translatable-error';
import { useSyncedState } from '@/shared/hooks/use-synced-state';
import { isSameAttribute } from '@/shared/utils/filters';
import type { ChartDataPoint, DataPoint, DrilldownSelection, StyledColumn } from '@/types.js';

import { getAvailableDrilldownPaths, getSelectedDrilldownAttributes } from '../drilldown-utils.js';
import '../drilldown.scss';
import type { Hierarchy } from '../hierarchy-model';

type UseDrilldownCoreParams = {
  drilldownPaths?: (Attribute | Hierarchy)[];
  initialDimension: Column | StyledColumn;
  initialDrilldownSelections?: DrilldownSelection[];
  onDrilldownSelectionsChange?: (selections: DrilldownSelection[]) => void;
};

/**
 * Holds the drilldown selections state and derives from it the drilldown filters, their display
 * values, the current drilldown dimension and the drilldown paths still available.
 *
 * @param params - The drilldown paths, the initial dimension, the initial drilldown selections and
 *   the callback for selection changes.
 * @returns The drilldown state and the callbacks to select, slice and clear drilldown selections.
 */
export const useDrilldownCore = (params: UseDrilldownCoreParams) => {
  const { initialDimension, onDrilldownSelectionsChange } = params;
  const drilldownPaths = useMemo(() => params.drilldownPaths || [], [params.drilldownPaths]);
  const initialDrilldownSelections = useMemo(
    () => params.initialDrilldownSelections || [],
    [params.initialDrilldownSelections],
  );
  const { t: translate } = useTranslation();

  if (!initialDimension) {
    throw new TranslatableError('errors.drilldownNoInitialDimension');
  }

  const [drilldownSelections, setDrilldownSelections] = useSyncedState<DrilldownSelection[]>(
    initialDrilldownSelections,
    { onLocalStateChange: onDrilldownSelectionsChange },
  );

  const selectedAttributes = useMemo(
    () => getSelectedDrilldownAttributes(initialDimension, drilldownSelections),
    [initialDimension, drilldownSelections],
  );

  const availableDrilldownPaths = useMemo(
    () => getAvailableDrilldownPaths(drilldownPaths, selectedAttributes),
    [drilldownPaths, selectedAttributes],
  );

  const selectDrilldown = useCallback(
    (points: DataPoint[], nextDimension: Attribute, hierarchy?: Hierarchy) => {
      setDrilldownSelections((currentSelections) =>
        updateDrilldownSelections(currentSelections, points, nextDimension, hierarchy),
      );
    },
    [setDrilldownSelections],
  );

  const sliceDrilldownSelections = useCallback(
    (i: number) => {
      setDrilldownSelections((state) => state.slice(0, i));
    },
    [setDrilldownSelections],
  );

  const clearDrilldownSelections = useCallback(() => {
    setDrilldownSelections([]);
  }, [setDrilldownSelections]);

  const { drilldownFilters, drilldownFiltersDisplayValues, drilldownDimension } = useMemo(
    () => processDrilldownSelections(drilldownSelections, initialDimension, translate),
    [drilldownSelections, initialDimension, translate],
  );

  return {
    drilldownSelections,
    availableDrilldownPaths,
    drilldownFilters,
    drilldownFiltersDisplayValues,
    drilldownDimension,
    selectDrilldown,
    sliceDrilldownSelections,
    clearDrilldownSelections,
  };
};

/**
 * Updates the drilldown selections based on the current selections, the next data points,
 * and the specified hierarchy level.
 *
 * @param currentSelections - The current drilldown selections.
 * @param points - The data points selected for the drilldown.
 * @param nextDimension - The dimension to drill into.
 * @param hierarchy - The hierarchy the next dimension belongs to, if drilling by a hierarchy.
 * @returns The updated drilldown selections.
 * @internal
 */
export const updateDrilldownSelections = (
  currentSelections: DrilldownSelection[],
  points: DataPoint[],
  nextDimension: Attribute,
  hierarchy?: Hierarchy,
) => {
  if (!hierarchy?.levels) {
    return [...currentSelections, { points, nextDimension }];
  }

  const isFirstLevelSelected = isSameAttribute(hierarchy.levels[0], nextDimension);
  // clears all selections, as the first hierarchy level always matches the initial dimensions
  if (isFirstLevelSelected) {
    return [];
  }

  const matchingSelectionIndex =
    currentSelections?.findIndex((currentSelection) =>
      isSameAttribute(currentSelection.nextDimension, nextDimension),
    ) ?? -1;
  const isLevelAlreadySelected = matchingSelectionIndex !== -1;

  // trims selections to include only hierarchy levels up to the current one
  if (isLevelAlreadySelected) {
    return currentSelections.slice(0, matchingSelectionIndex + 1);
  }

  const lastSelectedLevel = last(currentSelections)?.nextDimension;
  const lastSelectedLevelIndex = currentSelections.length
    ? // findIndex should be safe here, as there is an early return if the hierarchy is not defined
      hierarchy.levels.findIndex(
        (level) => lastSelectedLevel && isSameAttribute(level, lastSelectedLevel),
      )
    : 0;
  const nextLevelIndex = hierarchy.levels.indexOf(nextDimension);
  const hierarchyLevelsToApply = hierarchy.levels.slice(
    lastSelectedLevelIndex + 1,
    nextLevelIndex + 1,
  );
  const newSelections = hierarchyLevelsToApply.map((level, index) => ({
    points: index === 0 ? points : [],
    nextDimension: level,
  }));

  // extends selections with hierarchy levels down from the current one
  return [...currentSelections, ...newSelections];
};

/**
 * @param drilldownSelections - The drilldown selections.
 * @param initialDimension - The dimension the drilldown starts from.
 * @param translate - The translation function, used for the display value of a selection without
 *   points.
 * @returns The drilldown filters, their display values and the current drilldown dimension.
 * @internal
 */
export const processDrilldownSelections = (
  drilldownSelections: DrilldownSelection[],
  initialDimension: Column | StyledColumn,
  translate: TFunction,
) => {
  let currentDimension = initialDimension && translateColumnToAttribute(initialDimension);
  const drilldownFilters: MembersFilter[] = [];
  const drilldownFiltersDisplayValues: string[][] = [];

  drilldownSelections.forEach(({ points, nextDimension }) => {
    drilldownFilters.push(
      filterFactory.members(
        currentDimension,
        points.map(getMemberNameFromDataPoint),
      ) as MembersFilter,
    );
    const displayValue = points.length
      ? points.map(getDisplayMemberNameFromDataPoint)
      : [`${currentDimension.name} (${translate('drilldown.breadcrumbsAllSuffix')})`];
    drilldownFiltersDisplayValues.push(displayValue);
    currentDimension = nextDimension;
  });

  return {
    drilldownFilters,
    drilldownFiltersDisplayValues,
    drilldownDimension: currentDimension,
  };
};

/**
 * Returns the display name of the member a data point represents.
 *
 * @param point - The chart data point.
 * @returns The point's category display value, else its category value, else an empty string.
 */
export function getDisplayMemberNameFromDataPoint(point: ChartDataPoint) {
  // only DataPoint is currently supported for drilldown
  if ('categoryDisplayValue' in point) {
    return `${point.categoryDisplayValue}`;
  } else if ('categoryValue' in point) {
    return `${point.categoryValue}`;
  } else {
    return '';
  }
}

/**
 * Returns the name of the member a data point represents.
 *
 * @param point - The chart data point.
 * @returns The point's category value, or an empty string when it has none.
 */
export function getMemberNameFromDataPoint(point: ChartDataPoint) {
  // only DataPoint is currently supported for drilldown
  if ('categoryValue' in point) {
    return `${point.categoryValue}`;
  } else {
    return '';
  }
}
