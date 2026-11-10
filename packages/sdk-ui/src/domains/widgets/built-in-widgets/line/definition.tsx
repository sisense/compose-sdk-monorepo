import { LineChart } from '@/domains/visualizations/components/line-chart';
import type { LineChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { line } from './manifest';

/**
 * Widget definition of the built-in line chart: its manifest plus the chrome-less `LineChart` body.
 */
export const lineDefinition = defineBuiltInDefinition(line, {
  visualization: { Component: LineChart },
}) satisfies WidgetDefinition<LineChartProps>;
