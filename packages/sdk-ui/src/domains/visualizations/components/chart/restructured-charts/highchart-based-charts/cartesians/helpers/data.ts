import type { CartesianChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types';
import type { DataTable } from '@/domains/visualizations/core/chart-data-processor/table-processor';
import { cartesianData as legacyGetCartesianChartData } from '@/domains/visualizations/core/chart-data/cartesian-data.js';
import type { CartesianChartData } from '@/domains/visualizations/core/chart-data/types';

/**
 * Optional settings of {@link getCartesianChartData}.
 */
type GetCartesianChartDataOptions = {
  /** Whether values without a number format get the default number formatting. */
  defaultNumberFormattingEnabled?: boolean;
};

/**
 * Builds cartesian chart data (x values and series) from a query result table.
 *
 * @param chartDataOptions - The internal cartesian data options.
 * @param dataTable - The query result table.
 * @param options - Optional settings: whether default number formatting is turned on.
 * @returns The cartesian chart data.
 */
export function getCartesianChartData(
  chartDataOptions: CartesianChartDataOptionsInternal,
  dataTable: DataTable,
  options?: GetCartesianChartDataOptions,
): CartesianChartData {
  // TODO: refactor this function and move the logic from legacyGetCartesianChartData here
  return legacyGetCartesianChartData(
    chartDataOptions,
    dataTable,
    options?.defaultNumberFormattingEnabled,
  );
}
