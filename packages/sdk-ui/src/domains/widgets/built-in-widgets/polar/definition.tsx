import { PolarChart } from '@/domains/visualizations/components/polar-chart';
import type { PolarChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { polar } from './manifest';

/**
 * Widget definition of the built-in polar chart: its manifest plus the chrome-less `PolarChart` body.
 */
export const polarDefinition = defineBuiltInDefinition(polar, {
  visualization: { Component: PolarChart },
}) satisfies WidgetDefinition<PolarChartProps>;
