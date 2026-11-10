import type { SunburstStyleOptions } from '@/types';

/**
 * Style defaults of the built-in sunburst chart: the only copy. The manifest declares them, and the
 * sunburst chart builder merges a widget's style over them. They replace the renderer's common
 * defaults (`DEFAULT_STYLE_OPTIONS`) for this type: the common defaults do not fill the keys they
 * leave out.
 */
export const SUNBURST_STYLE_DEFAULTS = {
  seriesLabels: {
    enabled: false,
  },
  legend: {
    enabled: true,
  },
} as const satisfies SunburstStyleOptions;
