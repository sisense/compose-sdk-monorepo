import { ColumnChart } from '@/domains/visualizations/components/column-chart';
import type { ColumnChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { column } from './manifest';

/**
 * Widget definition of the built-in column chart: its manifest plus the chrome-less `ColumnChart` body.
 */
export const columnDefinition = defineBuiltInDefinition(column, {
  visualization: { Component: ColumnChart },
}) satisfies WidgetDefinition<ColumnChartProps>;
