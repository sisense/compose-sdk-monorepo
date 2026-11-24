import type { CartesianChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types';
import type { DataTable } from '@/domains/visualizations/core/chart-data-processor/table-processor';
import { cartesianData as legacyGetCartesianChartData } from '@/domains/visualizations/core/chart-data/cartesian-data.js';
import type { CartesianChartData } from '@/domains/visualizations/core/chart-data/types';

export function getCartesianChartData(
  chartDataOptions: CartesianChartDataOptionsInternal,
  dataTable: DataTable,
  options?: { defaultNumberFormattingEnabled?: boolean },
): CartesianChartData {
  // TODO: refactor this function and move the logic from legacyGetCartesianChartData here
  return legacyGetCartesianChartData(
    chartDataOptions,
    dataTable,
    options?.defaultNumberFormattingEnabled,
  );
}
