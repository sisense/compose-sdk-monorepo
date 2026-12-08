import type { Attribute, Column } from '@sisense/sdk-data';

import type { PivotTableDataOptions } from '@/domains/visualizations/core/chart-data-options/types';
import {
  getDataOptionByLocation,
  getDataOptionLocation,
  isSameColumn,
  setDataOptionAtLocation,
} from '@/shared/utils/data-option-location';
import type { DataOptionLocation, DrilldownSelection, StyledColumn } from '@/types';

/**
 * Gets the initial dimension location for pivot table drilldown.
 *
 * @param dataOptions - The data options of the pivot table.
 * @param drilldownTarget - The target of the drilldown (Attribute or DataOptionLocation).
 * @param drilldownSelections - The current drilldown selections.
 * @returns The initial dimension location.
 */
export function getInitialDimensionLocation(
  dataOptions: PivotTableDataOptions,
  drilldownTarget: Attribute | DataOptionLocation,
  drilldownSelections: DrilldownSelection[],
): DataOptionLocation | undefined {
  // Return undefined initial dimension location if there are no selections
  if (drilldownSelections.length === 0 || !drilldownTarget) {
    return undefined;
  }

  const isDataOptionLocation = 'dataOptionName' in drilldownTarget;
  if (isDataOptionLocation) {
    return drilldownTarget;
  }

  return getDataOptionLocation(dataOptions, drilldownTarget);
}

/**
 * Applies a drilldown dimension to pivot table data options.
 *
 * @param dataOptions - The pivot table data options.
 * @param drilldownDimensionLocation - Where the drilled data option sits (rows or columns, and its
 *   index).
 * @param drilldownDimension - The current drilldown dimension.
 * @returns New data options with the data option at that location replaced by the drilldown
 *   dimension, or the same `dataOptions` when the location is empty or already holds that
 *   dimension.
 */
export function applyDrilldownDimensionToPivot(
  dataOptions: PivotTableDataOptions,
  drilldownDimensionLocation: DataOptionLocation,
  drilldownDimension: Column,
): PivotTableDataOptions {
  const existingDataOption = getDataOptionByLocation<Column | StyledColumn>(
    dataOptions,
    drilldownDimensionLocation,
  );

  if (!existingDataOption || isSameColumn(existingDataOption, drilldownDimension)) {
    return dataOptions;
  }

  return setDataOptionAtLocation(drilldownDimension, drilldownDimensionLocation, dataOptions);
}
