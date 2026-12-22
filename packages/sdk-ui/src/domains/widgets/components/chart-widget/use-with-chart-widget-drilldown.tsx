import { useCallback, useEffect, useMemo, useRef } from 'react';

import { createAttribute } from '@sisense/sdk-data';

import { useMenu } from '@/infra/contexts/menu-provider/hooks/use-menu.js';
import { combineHandlers } from '@/shared/utils/combine-handlers.js';
import { mergeFiltersOrFilterRelations } from '@/shared/utils/filter-relations.js';
import type { DataPoint, DrilldownSelection, ScatterDataPoint } from '@/types.js';

import {
  applyDrilldownDimension,
  getAvailableDrilldownPaths,
  getDrilldownInitialDimension,
  getSelectedDrilldownAttributes,
  isDrilldownApplicableToChart,
  prepareDrilldownSelectionPoints,
} from '../../../drilldown/drilldown-utils.js';
import { useDrilldown } from '../../../drilldown/hooks/use-drilldown.js';
import { useSyncedDrilldownPaths } from '../../../drilldown/hooks/use-synced-drilldown-paths.js';
import type { ChartWidgetProps } from './types';

/**
 * Returns a stable function that reads the value of the latest committed render. Call it from an
 * event handler, never during render.
 *
 * @param value - The value to read.
 * @returns A function, the same on every render, that returns the latest committed value.
 */
function useLatestValueGetter<T>(value: T): () => T {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  }, [value]);
  return useCallback(() => ref.current, []);
}

type UseWithChartWidgetDrilldownParams = {
  propsToExtend: ChartWidgetProps;
  onDrilldownSelectionsChange?: (selections: DrilldownSelection[]) => void;
};

type UseWithChartWidgetDrilldownResult = {
  propsWithDrilldown: ChartWidgetProps;
  isDrilldownEnabled: boolean;
  breadcrumbs: JSX.Element;
};

/**
 * Extends chart widget props with drilldown.
 *
 * When drilldown applies to the chart, the current drilldown dimension replaces the drilled
 * category in the data options. The drilldown filters are merged into the widget filters, the
 * data point selection handler is combined with one that opens the drilldown menu, and the
 * breadcrumbs show the current drilldown path.
 *
 * @param params - The chart widget props to extend and an optional callback that receives the
 *   drilldown selections whenever they change.
 * @returns The props with drilldown applied, whether drilldown is enabled (it applies to the chart
 *   and has selections or paths to drill into), and the breadcrumbs element.
 */
export const useWithChartWidgetDrilldown = (
  params: UseWithChartWidgetDrilldownParams,
): UseWithChartWidgetDrilldownResult => {
  const { propsToExtend, onDrilldownSelectionsChange } = params;
  const { chartType, dataOptions, dataSource, drilldownOptions } = propsToExtend;
  const { drilldownSelections: initialDrilldownSelections } = drilldownOptions || {};
  const { openMenu } = useMenu();

  const isDrilldownApplicable = useMemo(
    () => isDrilldownApplicableToChart(chartType, dataOptions),
    [chartType, dataOptions],
  );
  const initialDrilldownPaths = useMemo(
    () => drilldownOptions?.drilldownPaths || [],
    [drilldownOptions?.drilldownPaths],
  );
  const initialDimension = useMemo(() => {
    const dummyAttribute = createAttribute({ name: 'dummy drilldown initial attribute' });
    return getDrilldownInitialDimension(chartType, dataOptions) || dummyAttribute;
  }, [chartType, dataOptions]);

  // Includes the available drilldown paths (hierarchies) from Sisense instance
  const drilldownPaths = useSyncedDrilldownPaths({
    attribute: initialDimension,
    dataSource: dataSource,
    drilldownPaths: initialDrilldownPaths,
    enabled: isDrilldownApplicable,
  });

  // Read the drilldown paths through a stable getter, so the handlers below (and the chart they are
  // passed to) do not change when the paths update. The handlers are combined with the widget's own
  // during render, so they must not read a ref themselves.
  const getDrilldownPaths = useLatestValueGetter(drilldownPaths);

  const isDrilldownEnabled = useMemo(() => {
    const hasDrilldownConfig =
      !!drilldownOptions?.drilldownSelections?.length || !!drilldownPaths?.length;

    return hasDrilldownConfig && isDrilldownApplicable;
  }, [drilldownOptions, isDrilldownApplicable, drilldownPaths]);

  const { drilldownDimension, drilldownFilters, breadcrumbs, openDrilldownMenu } = useDrilldown({
    initialDimension,
    initialDrilldownSelections,
    openMenu,
    onDrilldownSelectionsChange,
  });

  const drilldownOnDataPointsSelected = useCallback(
    (points: (DataPoint | ScatterDataPoint)[], event: MouseEvent) => {
      const drilldownSelectionPoints = prepareDrilldownSelectionPoints(points, event, dataOptions);
      const selectedAttributes = getSelectedDrilldownAttributes(
        initialDimension,
        initialDrilldownSelections || [],
      );
      const availableDrilldownPaths = getAvailableDrilldownPaths(
        getDrilldownPaths(),
        selectedAttributes,
      );

      openDrilldownMenu(
        {
          left: event.clientX,
          top: event.clientY,
        },
        drilldownSelectionPoints,
        availableDrilldownPaths,
      );
    },
    [
      dataOptions,
      initialDimension,
      initialDrilldownSelections,
      openDrilldownMenu,
      getDrilldownPaths,
    ],
  );

  const drilldownOnDataPointContextMenu = useCallback(
    (point: DataPoint, event: MouseEvent) => {
      const drilldownSelectionPoints = prepareDrilldownSelectionPoints([point], event, dataOptions);
      const selectedAttributes = getSelectedDrilldownAttributes(
        initialDimension,
        initialDrilldownSelections || [],
      );
      const availableDrilldownPaths = getAvailableDrilldownPaths(
        getDrilldownPaths(),
        selectedAttributes,
      );

      openDrilldownMenu(
        {
          left: event.clientX,
          top: event.clientY,
        },
        drilldownSelectionPoints,
        availableDrilldownPaths,
      );
    },
    [
      dataOptions,
      initialDimension,
      initialDrilldownSelections,
      openDrilldownMenu,
      getDrilldownPaths,
    ],
  );

  /**
   * Connects the drilldown to the props.
   */
  const dataOptionsWithDrilldown = useMemo(() => {
    // When drilldown is not applicable (e.g. the category is a calculated dimension), keep the
    // original data options. Otherwise `initialDimension` falls back to a dim-less dummy attribute
    // that would replace the real category and produce an invalid ("no dim") JAQL query.
    if (!isDrilldownApplicable) {
      return dataOptions;
    }
    return applyDrilldownDimension(chartType, dataOptions, drilldownDimension);
  }, [chartType, dataOptions, drilldownDimension, isDrilldownApplicable]);

  const filtersWithDrilldown = useMemo(() => {
    return drilldownFilters.length
      ? mergeFiltersOrFilterRelations(propsToExtend.filters || [], drilldownFilters)
      : propsToExtend.filters;
  }, [propsToExtend.filters, drilldownFilters]);

  const onDataPointsSelectedWithDrilldown = useMemo(
    () => combineHandlers([drilldownOnDataPointsSelected, propsToExtend.onDataPointsSelected]),
    [drilldownOnDataPointsSelected, propsToExtend.onDataPointsSelected],
  );

  const onDataPointContextMenuWithDrilldown = useMemo(
    () => combineHandlers([drilldownOnDataPointContextMenu, propsToExtend.onDataPointContextMenu]),
    [drilldownOnDataPointContextMenu, propsToExtend.onDataPointContextMenu],
  );

  const propsWithDrilldown: ChartWidgetProps = {
    ...propsToExtend,
    ...{
      dataOptions: dataOptionsWithDrilldown,
      filters: filtersWithDrilldown,
      onDataPointsSelected: onDataPointsSelectedWithDrilldown,
      onDataPointContextMenu: onDataPointContextMenuWithDrilldown,
    },
  };

  return {
    propsWithDrilldown,
    isDrilldownEnabled,
    breadcrumbs,
  };
};
