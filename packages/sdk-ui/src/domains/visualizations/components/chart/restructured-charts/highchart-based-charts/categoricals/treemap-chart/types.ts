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
export type TreemapChartDataOptions = CategoricalChartDataOptions;
export type TreemapChartDataOptionsInternal = CategoricalChartDataOptionsInternal;
export type TreemapChartStyleOptions = TreemapStyleOptions;
export type TreemapChartDesignOptions = TreemapDesignOptions;
