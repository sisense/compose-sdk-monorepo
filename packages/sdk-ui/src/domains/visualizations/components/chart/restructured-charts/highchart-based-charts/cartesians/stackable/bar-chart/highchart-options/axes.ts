import flow from 'lodash-es/flow';

import {
  withXAxisLabelPositioning,
  withYAxisLabelPositioning,
} from '@/domains/visualizations/core/chart-options-processor/cartesian/utils/chart-configuration.js';
import type { AxisSettings } from '@/domains/visualizations/core/chart-options-processor/translations/axis-section.js';

import type { BuildContext } from '../../../../types.js';
import { getCartesianXAxis } from '../../../helpers/highchart-options/axis.js';
import { getBasicYAxisSettings } from '../../../helpers/highchart-options/y-axis.js';
import { withStacking } from '../../helpers/highchart-options/stacking.js';
import { getBarChartSpacingForTotalLabels } from './labels-spacing.js';

/**
 * Builds the `xAxis` and `yAxis` sections of a bar chart: a vertical (down the side) cartesian x-axis and the
 * basic y-axis with stacking applied. When 100% stacked total labels are shown, both axes' labels
 * are positioned to leave space for them. The y-axis labels shift right to make room for the total labels.
 *
 * @param ctx - The build context.
 * @returns The x-axis and y-axis settings.
 */
export const getAxes = (
  ctx: BuildContext<'bar'>,
): { xAxis: AxisSettings[]; yAxis: AxisSettings[] } => {
  const basicXAxis = getCartesianXAxis(ctx, 'vertical');
  const basicYAxis = getBasicYAxisSettings(ctx, 'bar');

  return {
    xAxis: withBarChartXAxisLabelPositioning(ctx)(basicXAxis),
    yAxis: flow(withStacking(ctx), withBarChartYAxisLabelPositioning(ctx))(basicYAxis),
  };
};

function withBarChartXAxisLabelPositioning(
  ctx: BuildContext<'bar'>,
): (xAxis: AxisSettings[]) => AxisSettings[] {
  const { rightSpacing: totalLabelRightSpacing, topSpacing: totalLabelTopSpacing } =
    getBarChartSpacingForTotalLabels(ctx.designOptions);

  return withXAxisLabelPositioning({
    totalLabelRightSpacing,
    totalLabelTopSpacing,
  });
}

function withBarChartYAxisLabelPositioning(
  ctx: BuildContext<'bar'>,
): (yAxis: AxisSettings[]) => AxisSettings[] {
  // Calculate positioning based on whether total labels are shown with stack100
  const stackOptions = ctx.designOptions;
  const shouldApplyPositioning =
    stackOptions.totalLabels?.enabled && stackOptions.stackType === 'stack100';
  const rightShift = shouldApplyPositioning ? 0.1 : 0;
  const topShift = 0; // Bar charts use rightShift, not topShift

  return withYAxisLabelPositioning({
    rightShift,
    topShift,
  });
}
