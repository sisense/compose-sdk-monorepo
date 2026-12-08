import cloneDeep from 'lodash-es/cloneDeep';

import { BaseDesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/base-design-options';
import { SANKEY_STYLE_DEFAULTS } from '@/domains/widgets/built-in-widgets/sankey/style-defaults';
import type { ChartStyleOptions, SankeyStyleOptions } from '@/types';

import type { SankeyChartDesignOptions } from '../types';

function resolveSankeyOrientation(styleOptions: SankeyStyleOptions): 'horizontal' | 'vertical' {
  return styleOptions.orientation === 'vertical' ? 'vertical' : 'horizontal';
}

/**
 * Translates SankeyStyleOptions to SankeyChartDesignOptions.
 *
 * @param styleOptions - Sankey style options, already merged with the defaults.
 * @returns The base design options extended with the Sankey settings: orientation (horizontal
 *   unless `vertical` is set), the curve, link and node settings passed through as given, and the
 *   legend (disabled when not set).
 */
function translateStyleOptionsToDesignOptions(
  styleOptions: SankeyStyleOptions,
): SankeyChartDesignOptions {
  return {
    ...BaseDesignOptions,
    orientation: resolveSankeyOrientation(styleOptions),
    curveFactor: styleOptions.curveFactor,
    linkOpacity: styleOptions.linkOpacity,
    nodeWidth: styleOptions.nodeWidth,
    nodePadding: styleOptions.nodePadding,
    minLinkWidth: styleOptions.minLinkWidth,
    nodeAlignment: styleOptions.nodeAlignment,
    legend: styleOptions.legend ?? { enabled: false },
  };
}

/**
 * Type guard: returns true only for plain (non-null, non-array) objects.
 *
 * @param styleOptions - Style options of any chart type.
 * @returns `true` for any plain object; it does not check Sankey-specific fields.
 */
function isCorrectStyleOptions(
  styleOptions: ChartStyleOptions,
): styleOptions is SankeyStyleOptions {
  return styleOptions !== null && !Array.isArray(styleOptions) && typeof styleOptions === 'object';
}

/**
 * Default style options for SankeyChart.
 *
 * @returns A deep copy of the Sankey style defaults, safe for the caller to change.
 */
function getDefaultStyleOptions(): SankeyStyleOptions {
  return cloneDeep(SANKEY_STYLE_DEFAULTS);
}

/** Translator bundle for converting between style and design options for the Sankey chart. */
export const designOptionsTranslators = {
  translateStyleOptionsToDesignOptions,
  isCorrectStyleOptions,
  getDefaultStyleOptions,
};
