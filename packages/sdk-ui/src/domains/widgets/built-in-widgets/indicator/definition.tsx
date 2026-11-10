import { IndicatorChart } from '@/domains/visualizations/components/indicator-chart';
import type { IndicatorChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { indicator } from './manifest';

/**
 * Widget definition of the built-in indicator chart: its manifest plus the chrome-less `IndicatorChart` body.
 */
export const indicatorDefinition = defineBuiltInDefinition(indicator, {
  visualization: { Component: IndicatorChart },
}) satisfies WidgetDefinition<IndicatorChartProps>;
