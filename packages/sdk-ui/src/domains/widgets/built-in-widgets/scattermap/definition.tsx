import { ScattermapChart } from '@/domains/visualizations/components/scattermap-chart';
import type { ScattermapChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { scattermap } from './manifest';

/**
 * Widget definition of the built-in scattermap chart: its manifest plus the chrome-less `ScattermapChart` body.
 */
export const scattermapDefinition = defineBuiltInDefinition(scattermap, {
  visualization: { Component: ScattermapChart },
}) satisfies WidgetDefinition<ScattermapChartProps>;
