import type { XAxisOrientation } from '@/domains/visualizations/core/chart-options-processor/cartesian/utils/axis/axis-builders.js';
import {
  buildCategoriesMeta,
  buildXAxisSettings,
  isContinuousDatetimeXAxis,
} from '@/domains/visualizations/core/chart-options-processor/cartesian/utils/axis/axis-builders.js';
import {
  type AxisSettings,
  withScrollerEvent,
} from '@/domains/visualizations/core/chart-options-processor/translations/axis-section.js';

import type { BuildContext } from '../../../types.js';
import type { CartesianChartTypes } from '../../types.js';

export const getCartesianXAxis = (
  ctx: BuildContext<CartesianChartTypes>,
  orientation: XAxisOrientation,
): AxisSettings[] => {
  const categoriesMeta = buildCategoriesMeta(
    ctx.chartData,
    ctx.dataOptions,
    ctx.designOptions,
    isContinuousDatetimeXAxis(ctx.dataOptions.x),
    ctx.extraConfig.dateFormatter,
  );

  const xAxisSettings = buildXAxisSettings({
    designOptions: ctx.designOptions,
    dataOptions: ctx.dataOptions,
    chartData: ctx.chartData,
    categoriesMeta,
    orientation,
    isContinuous: isContinuousDatetimeXAxis(ctx.dataOptions.x),
    dateFormatter: ctx.extraConfig.dateFormatter,
  });

  return withScrollerEvent(ctx.designOptions.autoZoom?.onScrollerChange)(xAxisSettings);
};
