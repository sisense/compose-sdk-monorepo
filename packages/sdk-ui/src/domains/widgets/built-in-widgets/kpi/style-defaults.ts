import type { KpiStyleOptions } from '@/types';

/**
 * Style defaults of the built-in KPI chart: the only copy. The manifest declares them, the text
 * style resolution falls back to their typography, and the KPI chart builder merges a widget's
 * style over them. They replace the renderer's common defaults (`DEFAULT_STYLE_OPTIONS`) for this
 * type: the common defaults do not fill the keys they leave out.
 *
 * Data-dependent defaults (like sparkline visibility) are left unset, so that rendering these
 * defaults resolves them the same way as an empty style would.
 */
export const KPI_STYLE_DEFAULTS = {
  layout: 'standard',
  title: {
    enabled: true,
    showValueTitle: true,
    showCategoryTitle: true,
    align: 'space-between',
    // Semibold, upright, uppercased (the CSS adds a matching letter-spacing only under uppercase).
    textStyle: { fontWeight: '600', fontStyle: 'normal', textTransform: 'uppercase' },
  },
  value: {
    textSize: 'auto',
    // Bold, upright, no case transform.
    textStyle: { fontWeight: '700', fontStyle: 'normal', textTransform: 'none' },
  },
  comparison: {
    display: 'percent',
    showIcon: true,
    // The primary readout line: semibold, upright, no transform.
    textStyle: { fontWeight: '600', fontStyle: 'normal', textTransform: 'none' },
  },
  sparkline: {
    chartType: 'area',
  },
  card: {
    textAlign: 'left',
    showBorder: false,
    cornerRadius: 8,
  },
} as const satisfies KpiStyleOptions;
