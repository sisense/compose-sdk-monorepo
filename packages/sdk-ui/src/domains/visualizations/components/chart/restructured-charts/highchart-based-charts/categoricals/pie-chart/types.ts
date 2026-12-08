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
/** Public data options of a pie chart: the categorical data options. */
export type PieChartDataOptions = CategoricalChartDataOptions;
/** Internal data options of a pie chart: the internal categorical data options. */
export type PieChartDataOptionsInternal = CategoricalChartDataOptionsInternal;
/** Public style options of a pie chart. */
export type PieChartStyleOptions = PieStyleOptions;
/** Design options of a pie chart, translated from its style options. */
export type PieChartDesignOptions = PieDesignOptions;
