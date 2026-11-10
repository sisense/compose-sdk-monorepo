import { BoxplotChart } from '@/domains/visualizations/components/boxplot-chart/boxplot-chart';
import type { BoxplotChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { boxplot } from './manifest';

/**
 * Widget definition of the built-in boxplot chart: its manifest plus the chrome-less `BoxplotChart` body.
 */
export const boxplotDefinition = defineBuiltInDefinition(boxplot, {
  visualization: { Component: BoxplotChart },
}) satisfies WidgetDefinition<BoxplotChartProps>;
