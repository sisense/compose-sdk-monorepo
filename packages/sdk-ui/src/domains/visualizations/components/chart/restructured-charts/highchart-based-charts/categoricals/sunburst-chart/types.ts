import type {
  CategoricalChartDataOptions,
  CategoricalChartDataOptionsInternal,
} from '@/domains/visualizations/core/chart-data-options/types';
import type { CategoricalChartData } from '@/domains/visualizations/core/chart-data/types';
import type { SunburstChartDesignOptions as SunburstDesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/design-options';
import type { SunburstStyleOptions } from '@/types';

/**
 * Sunburst chart specific type aliases for better readability.
 */
export type SunburstChartData = CategoricalChartData;
/** Public data options of a sunburst chart: the categorical data options. */
export type SunburstChartDataOptions = CategoricalChartDataOptions;
/** Internal data options of a sunburst chart: the internal categorical data options. */
export type SunburstChartDataOptionsInternal = CategoricalChartDataOptionsInternal;
/** Public style options of a sunburst chart. */
export type SunburstChartStyleOptions = SunburstStyleOptions;
/** Design options of a sunburst chart, translated from its style options. */
export type SunburstChartDesignOptions = SunburstDesignOptions;
