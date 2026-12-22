import { asChartBody } from '@/domains/visualizations/components/chart/chart-body';
import type { IndicatorChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { indicator } from './manifest';

/**
 * The chrome-less body of the built-in indicator chart, built from its manifest. Exported because the
 * typed public chart of this type renders it directly: it is bound to its chart type
 * statically, so it needs no registry lookup, and both paths draw the same component.
 */
export const IndicatorChartBody = asChartBody(indicator);

/**
 * Widget definition of the built-in indicator chart: its manifest plus the chrome-less body of
 * its chart type.
 */
export const indicatorDefinition = defineBuiltInDefinition(indicator, {
  visualization: { Component: IndicatorChartBody },
}) satisfies WidgetDefinition<IndicatorChartProps>;
