import { SankeyChart } from '@/domains/visualizations/components/sankey-chart';
import type { SankeyChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { sankey } from './manifest';

/**
 * Widget definition of the built-in sankey chart: its manifest plus the chrome-less `SankeyChart` body.
 */
export const sankeyDefinition = defineBuiltInDefinition(sankey, {
  visualization: { Component: SankeyChart },
}) satisfies WidgetDefinition<SankeyChartProps>;
