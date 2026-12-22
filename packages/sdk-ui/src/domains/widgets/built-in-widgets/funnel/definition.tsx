import { asChartBody } from '@/domains/visualizations/components/chart/chart-body';
import { funnelChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/categoricals/funnel-chart/funnel-chart-builder';
import type { FunnelChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { funnel } from './manifest';

/**
 * The chrome-less body of the built-in funnel chart, built from its manifest and its builder. The
 * body closes over the builder, and that closure is the only route by which the render path reaches
 * it. Exported because the typed public chart of this type renders it directly: it is bound to its
 * chart type statically, so it needs no registry lookup, and both paths draw the same component.
 */
export const FunnelChartBody = asChartBody(funnel, funnelChartBuilder);

/**
 * Widget definition of the built-in funnel chart: its manifest and the chrome-less body of its
 * chart type. The record carries no builder: the body closes over it, nothing reads one from a
 * definition, the definition contract stays free of `ChartBuilder`, and a reference held here would
 * keep the builder in the main chunk once bodies load lazily.
 */
export const funnelDefinition = defineBuiltInDefinition(funnel, {
  visualization: { Component: FunnelChartBody },
}) satisfies WidgetDefinition<FunnelChartProps>;
