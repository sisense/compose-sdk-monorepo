import { StreamgraphChart } from '@/domains/visualizations/components/streamgraph-chart';
import type { StreamgraphChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { streamgraph } from './manifest';

/**
 * Widget definition of the built-in streamgraph chart: its manifest plus the chrome-less `StreamgraphChart` body.
 */
export const streamgraphDefinition = defineBuiltInDefinition(streamgraph, {
  visualization: { Component: StreamgraphChart },
}) satisfies WidgetDefinition<StreamgraphChartProps>;
