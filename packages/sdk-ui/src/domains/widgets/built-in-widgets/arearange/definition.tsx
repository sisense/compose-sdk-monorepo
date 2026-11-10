import { AreaRangeChart } from '@/domains/visualizations/components/area-range-chart';
import type { AreaRangeChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { arearange } from './manifest';

/**
 * Widget definition of the built-in area range chart: its manifest plus the chrome-less `AreaRangeChart` body.
 */
export const arearangeDefinition = defineBuiltInDefinition(arearange, {
  visualization: { Component: AreaRangeChart },
}) satisfies WidgetDefinition<AreaRangeChartProps>;
