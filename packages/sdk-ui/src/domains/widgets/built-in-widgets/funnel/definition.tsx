import { FunnelChart } from '@/domains/visualizations/components/funnel-chart';
import type { FunnelChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { funnel } from './manifest';

/**
 * Widget definition of the built-in funnel chart: its manifest plus the chrome-less `FunnelChart` body.
 */
export const funnelDefinition = defineBuiltInDefinition(funnel, {
  visualization: { Component: FunnelChart },
}) satisfies WidgetDefinition<FunnelChartProps>;
