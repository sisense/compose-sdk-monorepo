import cloneDeep from 'lodash-es/cloneDeep';

import { chartSubtypeToDesignOptions } from '@/domains/visualizations/core/chart-options-processor/subtype-to-design-options.js';
import { BaseDesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/base-design-options.js';
import type { PieType } from '@/domains/visualizations/core/chart-options-processor/translations/pie-plot-options.js';
import { PIE_STYLE_DEFAULTS } from '@/domains/widgets/built-in-widgets/pie/style-defaults';
import type { ChartStyleOptions, PieSeriesLabels } from '@/types';

import type { PieChartDesignOptions, PieChartStyleOptions } from '../types.js';

const DefaultPieType = 'classic';
const DefaultPieSeriesLabels = {
  enabled: true,
  showCategory: true,
  showValue: false,
  percentageLabels: {
    enabled: true,
    showDecimals: false,
  },
} satisfies PieSeriesLabels;

/**
 * Gets data limits for pie charts.
 *
 * @param styleOptions - Pie chart style options.
 * @returns The categories and series capacities, 50000 each unless set in `dataLimits`.
 */
const getDataLimits = (styleOptions: PieChartStyleOptions) => {
  const { dataLimits } = styleOptions;
  return {
    categoriesCapacity: dataLimits?.categoriesCapacity ?? 50000,
    seriesCapacity: dataLimits?.seriesCapacity ?? 50000,
  };
};

/**
 * Translates style options to design options for pie charts.
 *
 * @param styleOptions - Pie chart style options, already merged with the defaults.
 * @returns The base design options extended with the pie type (from `subtype`, `classic` by
 *   default), convolution, legend, data limits, semi-circle and series labels. Each series label
 *   setting is read from `seriesLabels` first, then from the legacy `labels`, then the default.
 */
export function translateStyleOptionsToDesignOptions(
  styleOptions: PieChartStyleOptions,
): PieChartDesignOptions {
  const { legend, labels, subtype, seriesLabels, semiCircle } = styleOptions;

  // Determine pie type from subtype, falling back to default
  const subtypeDesignOptions = subtype ? chartSubtypeToDesignOptions[subtype] : undefined;
  const pieType: PieType = subtypeDesignOptions?.pieType || DefaultPieType;

  const convolution = styleOptions?.convolution ? styleOptions.convolution : { enabled: false };

  const dataLimits = getDataLimits(styleOptions);

  return {
    ...BaseDesignOptions,
    seriesLabels: {
      ...seriesLabels,
      enabled: seriesLabels?.enabled ?? labels?.enabled ?? DefaultPieSeriesLabels.enabled,
      showCategory:
        seriesLabels?.showCategory ?? labels?.categories ?? DefaultPieSeriesLabels.showCategory,
      showValue: seriesLabels?.showValue ?? labels?.value ?? DefaultPieSeriesLabels.showValue,
      percentageLabels: {
        ...seriesLabels?.percentageLabels,
        enabled:
          seriesLabels?.percentageLabels?.enabled ??
          labels?.percent ??
          DefaultPieSeriesLabels.percentageLabels.enabled,
        showDecimals:
          seriesLabels?.percentageLabels?.showDecimals ??
          labels?.decimals ??
          DefaultPieSeriesLabels.percentageLabels.showDecimals,
      },
    },
    pieType,
    convolution,
    legend,
    dataLimits,
    semiCircle,
  };
}

/**
 * Checks if the style options are correct for pie charts.
 *
 * @param styleOptions - Chart style options to check.
 * @returns `true` for any object, and for missing style options.
 */
export function isCorrectStyleOptions(
  styleOptions: ChartStyleOptions,
): styleOptions is PieChartStyleOptions {
  // Pie charts should have labels that can contain pie-specific properties
  return !styleOptions || typeof styleOptions === 'object';
}

/**
 * Gets default style options for pie charts.
 *
 * @returns A copy of the pie widget style defaults.
 */
export function getDefaultStyleOptions(): PieChartStyleOptions {
  return cloneDeep(PIE_STYLE_DEFAULTS);
}

/**
 * Design options translators for pie charts.
 */
export const designOptionsTranslators = {
  translateStyleOptionsToDesignOptions,
  isCorrectStyleOptions,
  getDefaultStyleOptions,
};
