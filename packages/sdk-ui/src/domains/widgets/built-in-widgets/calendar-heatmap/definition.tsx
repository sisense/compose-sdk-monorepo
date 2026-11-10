import { CalendarHeatmapChart } from '@/domains/visualizations/components/calendar-heatmap-chart';
import type { CalendarHeatmapChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { calendarHeatmap } from './manifest';

/**
 * Widget definition of the built-in calendar heatmap chart: its manifest plus the chrome-less `CalendarHeatmapChart` body.
 */
export const calendarHeatmapDefinition = defineBuiltInDefinition(calendarHeatmap, {
  visualization: { Component: CalendarHeatmapChart },
}) satisfies WidgetDefinition<CalendarHeatmapChartProps>;
