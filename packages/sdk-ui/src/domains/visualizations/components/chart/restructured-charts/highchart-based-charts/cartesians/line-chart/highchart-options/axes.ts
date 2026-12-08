import type { AxisSettings } from '@/domains/visualizations/core/chart-options-processor/translations/axis-section.js';

import type { BuildContext } from '../../../types.js';
import { getCartesianXAxis } from '../../helpers/highchart-options/axis.js';
import { getBasicYAxisSettings } from '../../helpers/highchart-options/y-axis.js';

/**
 * Builds the `xAxis` and `yAxis` sections of a line chart: a horizontal cartesian x-axis and the
 * basic y-axis.
 *
 * @param ctx - The build context.
 * @returns The x-axis and y-axis settings.
 */
export const getAxes = (
  ctx: BuildContext<'line'>,
): { xAxis: AxisSettings[]; yAxis: AxisSettings[] } => {
  // Line chart uses horizontal X axis
  const basicXAxis = getCartesianXAxis(ctx, 'horizontal');
  const basicYAxis = getBasicYAxisSettings(ctx, 'line');

  return {
    xAxis: basicXAxis,
    yAxis: basicYAxis,
  };
};
