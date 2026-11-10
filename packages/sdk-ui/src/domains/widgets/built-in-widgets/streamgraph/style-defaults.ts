import type { StreamgraphStyleOptions } from '@/types';

/**
 * Style defaults of the built-in streamgraph chart: the only copy. The manifest declares them, and
 * the streamgraph chart builder merges them over the renderer's common defaults
 * (`DEFAULT_STYLE_OPTIONS`) and a widget's style over the result.
 */
export const STREAMGRAPH_STYLE_DEFAULTS = {
  yAxis: {
    enabled: true,
    gridLines: true,
    labels: {
      enabled: false,
    },
    title: {
      enabled: false,
      text: '',
    },
  },
  xAxis: {
    gridLines: false,
  },
  legend: {
    enabled: false,
  },
} as const satisfies StreamgraphStyleOptions;
