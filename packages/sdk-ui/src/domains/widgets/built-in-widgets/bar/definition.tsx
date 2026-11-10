import { BarChart } from '@/domains/visualizations/components/bar-chart';
import type { BarChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { bar } from './manifest';

/**
 * Widget definition of the built-in bar chart: its manifest plus the chrome-less `BarChart` body.
 */
export const barDefinition = defineBuiltInDefinition(bar, {
  visualization: { Component: BarChart },
}) satisfies WidgetDefinition<BarChartProps>;
