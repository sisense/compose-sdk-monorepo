import { SunburstChart } from '@/domains/visualizations/components/sunburst-chart/sunburst-chart';
import type { SunburstChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { sunburst } from './manifest';

/**
 * Widget definition of the built-in sunburst chart: its manifest plus the chrome-less `SunburstChart` body.
 */
export const sunburstDefinition = defineBuiltInDefinition(sunburst, {
  visualization: { Component: SunburstChart },
}) satisfies WidgetDefinition<SunburstChartProps>;
