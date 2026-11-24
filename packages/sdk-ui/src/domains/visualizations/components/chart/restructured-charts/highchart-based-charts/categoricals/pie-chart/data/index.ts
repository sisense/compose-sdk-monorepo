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
   */
  getChartData: (dataOptions: PieChartDataOptionsInternal, dataTable: DataTable): PieChartData => {
    return getCategoricalChartDataFromTable(dataOptions, dataTable);
  },
};
