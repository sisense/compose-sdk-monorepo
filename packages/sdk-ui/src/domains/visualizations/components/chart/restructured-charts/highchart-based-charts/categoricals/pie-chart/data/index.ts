import type { DataTable } from '@/domains/visualizations/core/chart-data-processor/table-processor.js';

import { getCategoricalChartDataFromTable, loadCategoricalData } from '../../helpers/data.js';
import type { PieChartData, PieChartDataOptionsInternal } from '../types.js';

/**
 * Data translators for pie charts.
 */
export const dataTranslators = {
  /**
   * Loads data for pie charts using the default categorical data loading approach.
   */
  loadData: loadCategoricalData,

  /**
   * Transforms data table to pie chart data.
   *
   * @param dataOptions - Internal pie chart data options.
   * @param dataTable - Query result table.
   * @returns The categorical chart data the pie slices are built from.
   */
  getChartData: (dataOptions: PieChartDataOptionsInternal, dataTable: DataTable): PieChartData => {
    return getCategoricalChartDataFromTable(dataOptions, dataTable);
  },
};
