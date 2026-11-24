import type {
  CategoricalChartDataOptions,
  CategoricalChartDataOptionsInternal,
} from '@/domains/visualizations/core/chart-data-options/types';
import type { CategoricalChartData } from '@/domains/visualizations/core/chart-data/types';
import type { PieChartDesignOptions as PieDesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/design-options';
import type { PieStyleOptions } from '@/types';

/**
 * Pie chart specific type aliases for better readability.
 */
export type PieChartData = CategoricalChartData;
export type PieChartDataOptions = CategoricalChartDataOptions;
export type PieChartDataOptionsInternal = CategoricalChartDataOptionsInternal;
export type PieChartStyleOptions = PieStyleOptions;
export type PieChartDesignOptions = PieDesignOptions;
