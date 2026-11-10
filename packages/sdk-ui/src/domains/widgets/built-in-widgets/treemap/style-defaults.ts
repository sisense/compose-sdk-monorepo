import type { TreemapStyleOptions } from '@/types';

/**
 * Style defaults of the built-in treemap chart: the only copy. The manifest declares them, and the
 * treemap chart builder merges a widget's style over them. They replace the renderer's common
 * defaults (`DEFAULT_STYLE_OPTIONS`) for this type: the common defaults do not fill the keys they
 * leave out.
 */
export const TREEMAP_STYLE_DEFAULTS = {
  seriesLabels: {
    enabled: true,
  },
  tooltip: {
    mode: 'value',
  },
} as const satisfies TreemapStyleOptions;
