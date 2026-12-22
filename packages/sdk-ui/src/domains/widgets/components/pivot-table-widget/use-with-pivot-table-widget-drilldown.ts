import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

import type { Attribute, Column } from '@sisense/sdk-data';
import { createAttribute } from '@sisense/sdk-data';
import isEqual from 'lodash-es/isEqual';
import isString from 'lodash-es/isString';
import partition from 'lodash-es/partition';

import type { StyledColumn } from '@/domains/visualizations/core/chart-data-options/types.js';
import { translateColumnToAttribute } from '@/domains/visualizations/core/chart-data-options/utils.js';
import { useMenu } from '@/infra/contexts/menu-provider/hooks/use-menu.js';
import { combineHandlers } from '@/shared/utils/combine-handlers.js';
import { getDataOptionByLocation } from '@/shared/utils/data-option-location';
import { mergeFiltersOrFilterRelations } from '@/shared/utils/filter-relations.js';
import type { DataOptionLocation, DrilldownSelection, PivotTableDataPoint } from '@/types.js';

import {
  getAvailableDrilldownPaths,
  getSelectedDrilldownAttributes,
} from '../../../drilldown/drilldown-utils.js';
import { useDrilldown } from '../../../drilldown/hooks/use-drilldown.js';
import { useHierarchiesLoader } from '../../../drilldown/hooks/use-hierarchies-loader.js';
import type { PivotTableWidgetProps } from './types';
import { applyDrilldownDimensionToPivot, getInitialDimensionLocation } from './utils.js';

type UseWithPivotTableWidgetDrilldownParams = {
  propsToExtend: PivotTableWidgetProps;
  onDrilldownSelectionsChange?: (
    target: Attribute | DataOptionLocation,
    selections: DrilldownSelection[],
  ) => void;
};

type UseWithPivotTableWidgetDrilldownResult = {
  propsWithDrilldown: PivotTableWidgetProps;
  breadcrumbs: JSX.Element;
};

const DUMMY_DRILLDOWN_INITIAL_ATTRIBUTE = createAttribute({
  name: 'dummy drilldown initial attribute',
});

/**
 * Extends pivot table widget props with drilldown.
 *
 * The drilled row or column of the data options is replaced by the current drilldown dimension,
 * the drilldown filters are merged into the widget filters, and a right-click on a row or column
 * member cell opens the drilldown menu. Before the first drilldown, the drilled data option is
 * the one that was right-clicked; after that, only that data option can be drilled.
 *
 * @param params - The pivot table widget props to extend and an optional callback that receives
 *   the drilldown target and selections whenever the selections change.
 * @returns The props with drilldown applied and the breadcrumbs element.
 */
export function useWithPivotTableWidgetDrilldown(
  params: UseWithPivotTableWidgetDrilldownParams,
): UseWithPivotTableWidgetDrilldownResult {
  const { propsToExtend, onDrilldownSelectionsChange } = params;
  const { dataSource, drilldownOptions } = propsToExtend;
  const {
    drilldownSelections: initialDrilldownSelections,
    drilldownTarget: initialDrilldownTarget,
  } = drilldownOptions || {};
  const { openMenu } = useMenu();
  const [initialDimensionLocation, setInitialDimensionLocation] = useState<
    DataOptionLocation | undefined
  >(
    initialDrilldownTarget &&
      initialDrilldownSelections &&
      getInitialDimensionLocation(
        propsToExtend.dataOptions,
        initialDrilldownTarget,
        initialDrilldownSelections,
      ),
  );
  // The inputs the location was last derived from: when any of them changes, the location is
  // derived again (and kept as it is when there is no target or no selections to derive it from).
  const [locationSource, setLocationSource] = useState({
    dataOptions: propsToExtend.dataOptions,
    drilldownTarget: initialDrilldownTarget,
    drilldownSelections: initialDrilldownSelections,
  });
  if (
    locationSource.dataOptions !== propsToExtend.dataOptions ||
    locationSource.drilldownTarget !== initialDrilldownTarget ||
    locationSource.drilldownSelections !== initialDrilldownSelections
  ) {
    setLocationSource({
      dataOptions: propsToExtend.dataOptions,
      drilldownTarget: initialDrilldownTarget,
      drilldownSelections: initialDrilldownSelections,
    });
    if (initialDrilldownTarget && initialDrilldownSelections) {
      setInitialDimensionLocation(
        getInitialDimensionLocation(
          propsToExtend.dataOptions,
          initialDrilldownTarget,
          initialDrilldownSelections,
        ),
      );
    }
  }

  // Mirrors the location for `onDrilldownSelectionsChange`, which runs in the same event as the
  // drilldown menu selection that sets a new location, before that location renders.
  const initialDimensionLocationRef = useRef<DataOptionLocation | undefined>(
    initialDimensionLocation,
  );
  useLayoutEffect(() => {
    initialDimensionLocationRef.current = initialDimensionLocation;
  }, [initialDimensionLocation]);

  const initialDimension = useMemo(() => {
    return (
      (initialDimensionLocation &&
        getDataOptionByLocation<Column | StyledColumn>(
          propsToExtend.dataOptions,
          initialDimensionLocation,
        )) ||
      DUMMY_DRILLDOWN_INITIAL_ATTRIBUTE
    );
  }, [propsToExtend.dataOptions, initialDimensionLocation]);

  const initialDrilldownPaths = useMemo(
    () => drilldownOptions?.drilldownPaths || [],
    [drilldownOptions?.drilldownPaths],
  );

  const [idsToLoad, nonIdPaths] = useMemo(
    () => partition(initialDrilldownPaths, isString),
    [initialDrilldownPaths],
  );

  const { getHierarchies } = useHierarchiesLoader();

  const {
    drilldownDimension,
    drilldownFilters,
    breadcrumbs,
    drilldownSelections,
    openDrilldownMenu,
  } = useDrilldown({
    initialDimension: initialDimension,
    initialDrilldownSelections: initialDrilldownSelections,
    openMenu,
    onDrilldownSelectionsChange: useCallback(
      (selections: DrilldownSelection[]) => {
        if (initialDimensionLocationRef.current) {
          onDrilldownSelectionsChange?.(initialDimensionLocationRef.current, selections);
        }
      },
      [onDrilldownSelectionsChange],
    ),
  });

  /**
   * Connects the drilldown to the props.
   */
  const dataOptionsWithDrilldown = useMemo(() => {
    return initialDimensionLocation
      ? applyDrilldownDimensionToPivot(
          propsToExtend.dataOptions,
          initialDimensionLocation,
          drilldownDimension,
        )
      : propsToExtend.dataOptions;
  }, [initialDimensionLocation, propsToExtend.dataOptions, drilldownDimension]);

  const drilldownOnDataPointContextMenu = useCallback(
    async (point: PivotTableDataPoint, event: MouseEvent) => {
      const targetEntry =
        point.entries.rows?.[point.entries.rows?.length - 1] ??
        point.entries.columns?.[point.entries.columns?.length - 1];

      // Skip if the data point is not a data cell or it represents values or it has no selectable target entry
      if (
        !point.isDataCell ||
        point.entries.values?.length ||
        !targetEntry ||
        !targetEntry.dataOptionLocation
      ) {
        return;
      }

      const targetDataOptionLocation = targetEntry.dataOptionLocation;

      // Skip if the target data option is not the same as the initial dimension location
      if (
        initialDimensionLocationRef.current &&
        !isEqual(initialDimensionLocationRef.current, targetDataOptionLocation)
      ) {
        return;
      }

      // Get original data option by the target data option location
      const targetDataOption = getDataOptionByLocation<Column | StyledColumn>(
        propsToExtend.dataOptions,
        targetDataOptionLocation,
      ) as Column | StyledColumn;

      const loadedHierarchies = await getHierarchies({
        attribute: translateColumnToAttribute(targetDataOption),
        dataSource: dataSource,
        ids: idsToLoad,
      });

      const synchronizedPaths = loadedHierarchies.length
        ? [...loadedHierarchies, ...nonIdPaths]
        : nonIdPaths;

      const drilldownSelectionPoints = [
        {
          categoryValue: targetEntry.value,
          categoryDisplayValue: targetEntry.displayValue,
        },
      ];

      const selectedAttributes = getSelectedDrilldownAttributes(
        targetDataOption,
        drilldownSelections || [],
      );
      const availableDrilldownPaths = getAvailableDrilldownPaths(
        synchronizedPaths,
        selectedAttributes,
      );

      openDrilldownMenu(
        {
          left: event.clientX,
          top: event.clientY,
        },
        drilldownSelectionPoints,
        availableDrilldownPaths,
        () => {
          initialDimensionLocationRef.current = targetDataOptionLocation;
          setInitialDimensionLocation(targetDataOptionLocation);
        },
      );
    },
    [
      drilldownSelections,
      dataSource,
      idsToLoad,
      nonIdPaths,
      propsToExtend.dataOptions,
      getHierarchies,
      openDrilldownMenu,
    ],
  );

  const filtersWithDrilldown = useMemo(() => {
    return drilldownFilters.length
      ? mergeFiltersOrFilterRelations(propsToExtend.filters || [], drilldownFilters)
      : propsToExtend.filters;
  }, [propsToExtend.filters, drilldownFilters]);

  // Combined when called, not during render: the drilldown handler uses the location ref, which
  // only an event may read or write.
  const { onDataPointContextMenu } = propsToExtend;
  const onDataPointContextMenuWithDrilldown = useCallback(
    (point: PivotTableDataPoint, event: MouseEvent) =>
      combineHandlers([drilldownOnDataPointContextMenu, onDataPointContextMenu])(point, event),
    [drilldownOnDataPointContextMenu, onDataPointContextMenu],
  );

  const propsWithDrilldown = useMemo(
    () => ({
      ...propsToExtend,
      dataOptions: dataOptionsWithDrilldown,
      filters: filtersWithDrilldown,
      onDataPointContextMenu: onDataPointContextMenuWithDrilldown,
    }),
    [
      propsToExtend,
      dataOptionsWithDrilldown,
      filtersWithDrilldown,
      onDataPointContextMenuWithDrilldown,
    ],
  );

  return {
    propsWithDrilldown,
    breadcrumbs,
  };
}
