import type { FunnelStyleOptions } from '@/types';

/**
 * Style defaults of the built-in funnel chart: the only copy. The manifest declares them, the
 * funnel plot options fall back to them, and the funnel chart builder merges a widget's style over
 * them. They replace the renderer's common defaults (`DEFAULT_STYLE_OPTIONS`) for this type: a key
 * they leave out has no default.
 */
export const FUNNEL_STYLE_DEFAULTS = {
  legend: {
    enabled: true,
    position: 'bottom',
  },
  funnelType: 'regular',
  funnelSize: 'regular',
  funnelDirection: 'regular',
  seriesLabels: {
    enabled: true,
    showCategory: true,
    showValue: true,
    showPercentage: true,
    showPercentDecimals: false,
  },
} as const satisfies FunnelStyleOptions;
