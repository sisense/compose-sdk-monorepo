import { ScatterChart } from '@/domains/visualizations/components/scatter-chart';
import type { ScatterChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { scatter } from './manifest';

/**
 * Widget definition of the built-in scatter chart: its manifest plus the chrome-less `ScatterChart` body.
 */
export const scatterDefinition = defineBuiltInDefinition(scatter, {
  visualization: { Component: ScatterChart },
}) satisfies WidgetDefinition<ScatterChartProps>;
