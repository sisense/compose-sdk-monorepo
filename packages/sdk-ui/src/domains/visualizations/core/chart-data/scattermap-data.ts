import { isNumber } from '@sisense/sdk-data';

import { NOT_AVAILABLE_DATA_VALUE } from '@/shared/const.js';

import { combineLocationNames } from '../../components/chart/components/scattermap/utils/location.js';
import type { ScattermapChartDataOptionsInternal } from '../chart-data-options/types.js';
import type { Column, DataTable } from '../chart-data-processor/table-processor.js';
import {
  getColumnByName,
  getColumnsByName,
  getValue,
  isBlurred,
} from '../chart-data-processor/table-processor.js';
import type { ScattermapChartData } from './types.js';

const LOCATION_DEFAULT_VALUE = 1;

/**
 * Creates the data of a scatter map chart from a data table, with one location per row. Rows
 * whose location values are all unavailable are dropped. When there are exactly two numeric
 * location columns, they are read as latitude and longitude.
 *
 * @param dataOptions - The internal scatter map chart data options.
 * @param dataTable - The data table to read.
 * @returns The scatter map chart data. A location's `value` comes from the size column, or is
 *   `1` when there is none; its blur is that of the first location column.
 */
export const scattermapData = (
  dataOptions: ScattermapChartDataOptionsInternal,
  dataTable: DataTable,
): ScattermapChartData => {
  const isLatLngCase = checkForScattermapLatLngCase(dataOptions);
  const locationColumns: Column[] =
    dataOptions.locations &&
    getColumnsByName(
      dataTable,
      dataOptions.locations.map(({ column: { name } }) => name),
    );
  const sizeColumn = dataOptions.size && getColumnByName(dataTable, dataOptions.size.column.name);
  const colorByColumn =
    dataOptions.colorBy && getColumnByName(dataTable, dataOptions.colorBy.column.name);
  const detailsColumn =
    dataOptions.details && getColumnByName(dataTable, dataOptions.details.column.name);

  const locations = dataTable.rows
    .filter((row) => {
      return locationColumns.some(
        (column) => (getValue(row, column) as string) !== NOT_AVAILABLE_DATA_VALUE,
      );
    })
    .map((row) => {
      const rawName = locationColumns.map((column) => getValue(row, column) as string);
      const name = combineLocationNames(rawName);

      let coordinates;
      if (isLatLngCase) {
        coordinates = {
          lat: getValue(row, locationColumns[0]) as number,
          lng: getValue(row, locationColumns[1]) as number,
        };
      }

      const blur = locationColumns[0] && !!isBlurred(row, locationColumns[0]);
      return {
        name,
        rawName,
        value: sizeColumn ? (getValue(row, sizeColumn) as number) : LOCATION_DEFAULT_VALUE,
        ...(colorByColumn && { colorValue: getValue(row, colorByColumn) as number }),
        ...(detailsColumn && { details: getValue(row, detailsColumn) as number }),
        blur,
        ...(coordinates ? { coordinates } : null),
      };
    });

  return {
    type: 'scattermap',
    locations,
  };
};

function checkForScattermapLatLngCase(chartDataOptions: ScattermapChartDataOptionsInternal) {
  return (
    chartDataOptions.locations.length === 2 &&
    chartDataOptions.locations.filter(({ column: { type } }) => isNumber(type)).length === 2
  );
}
