import { PieChart } from '@/domains/visualizations/components/pie-chart/pie-chart';
import type { PieChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { pie } from './manifest';

/**
 * Widget definition of the built-in pie chart: its manifest plus the chrome-less `PieChart` body.
 */
export const pieDefinition = defineBuiltInDefinition(pie, {
  visualization: { Component: PieChart },
}) satisfies WidgetDefinition<PieChartProps>;
