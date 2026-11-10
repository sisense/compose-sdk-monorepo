import type { SankeyStyleOptions } from '@/types';

/**
 * Style defaults of the built-in sankey chart: the only copy. The manifest declares them, and the
 * sankey chart builder merges a widget's style over them. They replace the renderer's common
 * defaults (`DEFAULT_STYLE_OPTIONS`) for this type: the common defaults do not fill the keys they
 * leave out.
 */
export const SANKEY_STYLE_DEFAULTS = {
  orientation: 'horizontal',
  nodeAlignment: 'top',
  curveFactor: 0.33,
  linkOpacity: 0.5,
  nodeWidth: 20,
  nodePadding: 10,
  minLinkWidth: 1,
  legend: {
    enabled: false,
  },
} as const satisfies SankeyStyleOptions;
