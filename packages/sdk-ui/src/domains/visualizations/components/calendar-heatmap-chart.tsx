import { CalendarHeatmapChartBody } from '@/domains/widgets/built-in-widgets/calendar-heatmap/definition';
import { calendarHeatmap as calendarHeatmapManifest } from '@/domains/widgets/built-in-widgets/calendar-heatmap/manifest';

import { asSisenseComponent } from '../../../infra/decorators/component-decorators/as-sisense-component';
import type { CalendarHeatmapChartProps } from '../../../props';
import { shouldSkipSisenseContextWaiting } from './chart/helpers/should-skip-sisense-context-waiting';

/**
 * A React component that visualizes values over days in a calendar-like view,
 * making it easy to identify daily patterns or anomalies.
 *
 * @param props - Calendar Heatmap chart properties.
 * @returns Calendar Heatmap Chart component.
 * @group Charts
 * @example
 * ```tsx
 * import { CalendarHeatmapChart } from '@sisense/sdk-ui';
 * import { measureFactory } from '@sisense/sdk-data';
 * import * as DM from './sample-ecommerce';
 *
 * const CodeExample = () => (
 *   <CalendarHeatmapChart
 *     dataSet={DM.DataSource}
 *     dataOptions={{
 *       date: DM.Commerce.Date.Days,
 *       value: { column: measureFactory.sum(DM.Commerce.Quantity, 'Total Quantity') },
 *     }}
 *     styleOptions={{ viewType: 'quarter' }}
 *   />
 * );
 *
 * export default CodeExample;
 * ```
 *
 * <img src="media://calendar-heatmap-chart-example-1.png" width="700px" />
 *
 * @public
 */
export const CalendarHeatmapChart = asSisenseComponent({
  componentName: 'CalendarHeatmapChart',
  loadingSkeleton: calendarHeatmapManifest.loadingSkeleton,
  shouldSkipSisenseContextWaiting,
})((props: CalendarHeatmapChartProps) => {
  return <CalendarHeatmapChartBody {...props} />;
});
