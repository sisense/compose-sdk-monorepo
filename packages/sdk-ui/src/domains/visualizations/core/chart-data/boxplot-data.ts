import type { BoxplotChartDataOptionsInternal } from '../chart-data-options/types.js';
import { rownumColumnName } from '../chart-data-processor/table-creators.js';
import type { Column, DataTable } from '../chart-data-processor/table-processor.js';
import {
  getColumnByName,
  getIndexedRows,
  getValue,
  isBlurred,
} from '../chart-data-processor/table-processor.js';
import { getCategorySortType, getOrderedXValues, sortDirection } from './cartesian-data.js';
import type {
  BoxplotChartData,
  BoxplotOutliersSeriesValueData,
  BoxplotSeriesValueData,
  ChartData,
} from './types.js';

const emptyBoxplotChartData = (valueTitle: string): BoxplotChartData => ({
  type: 'boxplot',
  xValues: [],
  series: [
    {
      name: valueTitle,
      title: valueTitle,
      data: [],
    },
  ],
});

/**
 * Creates data for box plot charts given chart data table and data options.
 *
 * @param dataOptions - Data options for box plot chart.
 * @param dataTable - Chart data table.
 * @returns Box plot chart data.
 */
export const boxplotData = (
  dataOptions: BoxplotChartDataOptionsInternal,
  dataTable: DataTable,
): BoxplotChartData => {
  const { valueTitle } = dataOptions;

  const boxMinColumn =
    dataOptions.boxMin && getColumnByName(dataTable, dataOptions.boxMin.column.name);
  const boxMedianColumn =
    dataOptions.boxMedian && getColumnByName(dataTable, dataOptions.boxMedian.column.name);
  const boxMaxColumn =
    dataOptions.boxMax && getColumnByName(dataTable, dataOptions.boxMax.column.name);
  const whiskerMinColumn =
    dataOptions.whiskerMin && getColumnByName(dataTable, dataOptions.whiskerMin.column.name);
  const whiskerMaxColumn =
    dataOptions.whiskerMax && getColumnByName(dataTable, dataOptions.whiskerMax.column.name);

  if (
    !boxMinColumn ||
    !boxMedianColumn ||
    !boxMaxColumn ||
    !whiskerMinColumn ||
    !whiskerMaxColumn
  ) {
    return emptyBoxplotChartData(valueTitle);
  }

  const { category } = dataOptions;
  const categoryColumn: Column | undefined =
    category && getColumnByName(dataTable, category.column.name);
  const xColumn: Column | undefined =
    categoryColumn && category
      ? { ...categoryColumn, direction: sortDirection(getCategorySortType(category)) }
      : undefined;

  const xValuesOrdered = getOrderedXValues(
    dataTable,
    [],
    xColumn ? [xColumn] : [],
    xColumn?.direction === 0 ? rownumColumnName : undefined,
  );

  const rowsByXColumns = getIndexedRows(dataTable.rows, xColumn ? [xColumn] : []);
  const outliersColumn =
    dataOptions.outliers && getColumnByName(dataTable, dataOptions.outliers.column.name);

  const seriesValues: BoxplotSeriesValueData[] = [];
  const outliersSeriesValues: BoxplotOutliersSeriesValueData[] = [];

  xValuesOrdered.forEach((xValue, index) => {
    const rows = rowsByXColumns[xValue.key];
    // since we aggregated we know it is single number
    // expect one row or none
    const row = rows ? rows[0] : [];
    const blur = xColumn && !!isBlurred(row, xColumn);

    const seriesValue: BoxplotSeriesValueData = {
      q1: boxMinColumn ? (getValue(row, boxMinColumn) as number) : 0,
      median: boxMedianColumn ? (getValue(row, boxMedianColumn) as number) : 0,
      q3: boxMaxColumn ? (getValue(row, boxMaxColumn) as number) : 0,
      low: whiskerMinColumn ? (getValue(row, whiskerMinColumn) as number) : 0,
      high: whiskerMaxColumn ? (getValue(row, whiskerMaxColumn) as number) : 0,
      blur,
    };
    seriesValues.push(seriesValue);

    const outliers = outliersColumn
      ? (row[outliersColumn.index].rawValue as string).split(',').map((s) => parseFloat(s))
      : [];
    outliersSeriesValues.push(
      ...outliers.map((value) => ({
        x: index,
        y: value,
        blur,
      })),
    );
  });

  const series: BoxplotChartData['series'] = [
    {
      name: dataOptions.valueTitle,
      title: dataOptions.valueTitle,
      data: seriesValues,
    },
  ];

  if (outliersSeriesValues.length > 0) {
    series.push({
      name: dataOptions.valueTitle,
      title: dataOptions.valueTitle,
      data: outliersSeriesValues,
    });
  }

  return {
    type: 'boxplot',
    xValues: xValuesOrdered,
    series,
  };
};

/**
 * Checks whether chart data is box plot data.
 *
 * @param chartData - The chart data to check.
 * @returns `true` when the data is of type `boxplot`.
 */
export function isBoxplotChartData(chartData: ChartData): chartData is BoxplotChartData {
  return chartData.type === 'boxplot';
}
