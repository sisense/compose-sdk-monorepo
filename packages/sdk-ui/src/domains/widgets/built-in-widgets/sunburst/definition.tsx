import { asChartBody } from '@/domains/visualizations/components/chart/chart-body';
import { sunburstChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/categoricals/sunburst-chart/sunburst-chart-builder';
import type { SunburstChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { sunburst } from './manifest';

/**
 * The chrome-less body of the built-in sunburst chart, built from its manifest and its builder. The
 * body closes over the builder, and that closure is the only route by which the render path reaches
 * it. Exported because the typed public chart of this type renders it directly: it is bound to its
 * chart type statically, so it needs no registry lookup, and both paths draw the same component.
 */
export const SunburstChartBody = asChartBody(sunburst, sunburstChartBuilder);

/**
 * Widget definition of the built-in sunburst chart: its manifest and the chrome-less body of its
 * chart type. The record carries no builder: the body closes over it, nothing reads one from a
 * definition, the definition contract stays free of `ChartBuilder`, and a reference held here would
 * keep the builder in the main chunk once bodies load lazily.
 */
export const sunburstDefinition = defineBuiltInDefinition(sunburst, {
  visualization: { Component: SunburstChartBody },
}) satisfies WidgetDefinition<SunburstChartProps>;
