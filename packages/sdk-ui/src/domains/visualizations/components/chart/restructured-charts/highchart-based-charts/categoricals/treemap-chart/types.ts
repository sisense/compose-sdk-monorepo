import type {
  CategoricalChartDataOptions,
  CategoricalChartDataOptionsInternal,
} from '@/domains/visualizations/core/chart-data-options/types';
import type { CategoricalChartData } from '@/domains/visualizations/core/chart-data/types';
import type { TreemapChartDesignOptions as TreemapDesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/design-options';
import type { TreemapStyleOptions } from '@/types';

/**
 * Treemap chart specific type aliases for better readability.
 */
export type TreemapChartData = CategoricalChartData;
/** Public data options of a treemap chart: the categorical data options. */
export type TreemapChartDataOptions = CategoricalChartDataOptions;
/** Internal data options of a treemap chart: the internal categorical data options. */
export type TreemapChartDataOptionsInternal = CategoricalChartDataOptionsInternal;
/** Public style options of a treemap chart. */
export type TreemapChartStyleOptions = TreemapStyleOptions;
/** Design options of a treemap chart, translated from its style options. */
export type TreemapChartDesignOptions = TreemapDesignOptions;
