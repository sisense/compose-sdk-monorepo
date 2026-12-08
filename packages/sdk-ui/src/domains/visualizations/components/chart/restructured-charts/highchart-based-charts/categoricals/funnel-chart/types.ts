import type {
  CategoricalChartDataOptions,
  CategoricalChartDataOptionsInternal,
} from '@/domains/visualizations/core/chart-data-options/types';
import type { CategoricalChartData } from '@/domains/visualizations/core/chart-data/types';
import type { FunnelChartDesignOptions as FunnelDesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/design-options';
import type { FunnelStyleOptions } from '@/types';

/**
 * Funnel chart specific type aliases for better readability.
 */
export type FunnelChartData = CategoricalChartData;
/** Public data options of a funnel chart: the categorical data options. */
export type FunnelChartDataOptions = CategoricalChartDataOptions;
/** Internal data options of a funnel chart: the internal categorical data options. */
export type FunnelChartDataOptionsInternal = CategoricalChartDataOptionsInternal;
/** Public style options of a funnel chart. */
export type FunnelChartStyleOptions = FunnelStyleOptions;
/** Design options of a funnel chart, translated from its style options. */
export type FunnelChartDesignOptions = FunnelDesignOptions;
