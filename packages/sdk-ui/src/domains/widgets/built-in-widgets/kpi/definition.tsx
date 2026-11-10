import { KpiChart } from '@/domains/visualizations/components/kpi-chart';
import type { KpiChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { kpi } from './manifest';

/**
 * Widget definition of the built-in KPI chart: its manifest plus the chrome-less `KpiChart` body.
 */
export const kpiDefinition = defineBuiltInDefinition(kpi, {
  visualization: { Component: KpiChart },
}) satisfies WidgetDefinition<KpiChartProps>;
