import type { PieStyleOptions } from '@/types';

/**
 * Style defaults of the built-in pie chart: the only copy. The manifest declares them, and the pie
 * chart builder merges a widget's style over them. They replace the renderer's common defaults
 * (`DEFAULT_STYLE_OPTIONS`) for this type: the common defaults do not fill the keys they leave out.
 */
export const PIE_STYLE_DEFAULTS = {
  legend: {
    enabled: true,
    position: 'bottom',
  },
  labels: {
    enabled: true,
    categories: true,
    percent: true,
    decimals: false,
    value: false,
  },
} as const satisfies PieStyleOptions;
