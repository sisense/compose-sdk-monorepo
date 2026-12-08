import type { SankeyChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types';
import type { ChartData } from '@/domains/visualizations/core/chart-data/types';
import type { SankeyChartDesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/design-options';
import type { SankeyStyleOptions } from '@/types';

/**
 * A single flow link between two Sankey nodes.
 */
export type SankeyLink = {
  from: string;
  to: string;
  weight: number;
};

/**
 * A single node in a Sankey diagram.
 */
export type SankeyNode = {
  id: string;
  name?: string;
  color?: string;
  /** Raw query value for this node — used to build members filters on click. */
  rawValue?: unknown;
  /** When true, the node (and its links) should be visually dimmed for highlight mode. */
  blur?: boolean;
};

/**
 * Processed chart data ready for the Highcharts Sankey renderer.
 */
export type SankeyChartData = {
  type: 'sankey';
  links: SankeyLink[];
  nodes: SankeyNode[];
  /** Total links before truncation; undefined when no truncation occurred. */
  totalLinksBeforeTruncation?: number;
};

/**
 * Type guard that tells whether chart data is Sankey chart data.
 *
 * @param chartData - Chart data of any chart type.
 * @returns `true` when the chart data has the `sankey` type.
 */
export const isSankeyChartData = (chartData: ChartData): chartData is SankeyChartData =>
  chartData.type === 'sankey';

export type { SankeyChartDataOptionsInternal };
export type { SankeyChartDesignOptions };
/**
 * Style options of the Sankey chart, an alias of the public `SankeyStyleOptions`.
 */
export type SankeyChartStyleOptions = SankeyStyleOptions;
