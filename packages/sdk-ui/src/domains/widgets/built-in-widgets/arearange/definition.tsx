import { asChartBody } from '@/domains/visualizations/components/chart/chart-body';
import type { AreaRangeChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { arearange } from './manifest';

/**
 * The chrome-less body of the built-in area range chart, built from its manifest. Exported because the
 * typed public chart of this type renders it directly: it is bound to its chart type
 * statically, so it needs no registry lookup, and both paths draw the same component.
 */
export const AreaRangeChartBody = asChartBody(arearange);

/**
 * Widget definition of the built-in area range chart: its manifest plus the chrome-less body of
 * its chart type.
 */
export const arearangeDefinition = defineBuiltInDefinition(arearange, {
  visualization: { Component: AreaRangeChartBody },
}) satisfies WidgetDefinition<AreaRangeChartProps>;
