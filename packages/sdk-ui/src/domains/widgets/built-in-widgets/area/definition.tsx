import { AreaChart } from '@/domains/visualizations/components/area-chart';
import type { AreaChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { area } from './manifest';

/**
 * Widget definition of the built-in area chart: its manifest plus the chrome-less `AreaChart` body.
 */
export const areaDefinition = defineBuiltInDefinition(area, {
  visualization: { Component: AreaChart },
}) satisfies WidgetDefinition<AreaChartProps>;
