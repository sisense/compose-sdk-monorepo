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
 */
function isCorrectStyleOptions(
  styleOptions: ChartStyleOptions,
): styleOptions is SankeyStyleOptions {
  return styleOptions !== null && !Array.isArray(styleOptions) && typeof styleOptions === 'object';
}

/**
 * Default style options for SankeyChart.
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
