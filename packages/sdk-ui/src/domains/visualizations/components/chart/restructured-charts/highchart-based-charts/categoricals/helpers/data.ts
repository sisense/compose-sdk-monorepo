import type { CategoricalChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types.js';
import type { DataTable } from '@/domains/visualizations/core/chart-data-processor/table-processor.js';
import { categoricalData } from '@/domains/visualizations/core/chart-data/categorical-data.js';
import type { CategoricalChartData } from '@/domains/visualizations/core/chart-data/types.js';

import { loadDataBySingleQuery } from '../../../helpers/data-loading.js';

/**
 * Default data loading function for categorical charts.
 * Uses single query execution which is appropriate for most categorical charts.
 */
export const loadCategoricalData = loadDataBySingleQuery;

/**
 * Optional settings of {@link getCategoricalChartDataFromTable}.
 */
type GetCategoricalChartDataOptions = {
  /** Whether values without a number format get the default number format. Defaults to `true`. */
  defaultNumberFormattingEnabled?: boolean;
};

/**
 * Transforms data table to categorical chart data.
 *
 * @param dataOptions - Internal categorical data options.
 * @param dataTable - Query result table.
 * @param options - Transform settings: whether numeric values without a number format of
 *   their own get the default number format (on by default).
 * @returns The chart data, computed as cartesian data with the categories on the X axis.
 */
export function getCategoricalChartDataFromTable(
  dataOptions: CategoricalChartDataOptionsInternal,
  dataTable: DataTable,
  options?: GetCategoricalChartDataOptions,
): CategoricalChartData {
  return categoricalData(dataOptions, dataTable, options?.defaultNumberFormattingEnabled);
}
