import { DEFAULT_COLOR } from '../../chart-data-options/coloring/consts.js';
import { getUniformColorOptionsFromString } from '../../chart-data-options/coloring/uniform-coloring.js';
import type { DataColorOptions } from './types.js';

/**
 * Picks the color to show for a series in the legend.
 *
 * @param colorOpts - The color options of the series.
 * @returns The uniform color for a color string or uniform options, the default color for
 *   conditional or range options, and `undefined` when no options are set.
 */
export const legendColor = (colorOpts?: DataColorOptions) => {
  if (colorOpts === undefined) {
    return undefined;
  }

  if (typeof colorOpts === 'string') {
    return getUniformColorOptionsFromString(colorOpts).color;
  }

  if (colorOpts.type === 'uniform') {
    return colorOpts.color;
  }

  return DEFAULT_COLOR;
};
