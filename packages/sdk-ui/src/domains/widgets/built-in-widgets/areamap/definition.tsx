import { AreamapChart } from '@/domains/visualizations/components/areamap-chart';
import type { AreamapChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { areamap } from './manifest';

/**
 * Widget definition of the built-in areamap chart: its manifest plus the chrome-less `AreamapChart` body.
 */
export const areamapDefinition = defineBuiltInDefinition(areamap, {
  visualization: { Component: AreamapChart },
}) satisfies WidgetDefinition<AreamapChartProps>;
