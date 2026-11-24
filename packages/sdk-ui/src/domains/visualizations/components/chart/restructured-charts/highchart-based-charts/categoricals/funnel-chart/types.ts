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
export type FunnelChartDataOptions = CategoricalChartDataOptions;
export type FunnelChartDataOptionsInternal = CategoricalChartDataOptionsInternal;
export type FunnelChartStyleOptions = FunnelStyleOptions;
export type FunnelChartDesignOptions = FunnelDesignOptions;
