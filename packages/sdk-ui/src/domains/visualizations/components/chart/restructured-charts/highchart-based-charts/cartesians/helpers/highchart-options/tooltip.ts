import type { TooltipSettings } from '@/domains/visualizations/core/chart-options-processor/translations/tooltip-utils.js';
import { getCartesianTooltipSettings } from '@/domains/visualizations/core/chart-options-processor/translations/tooltip.js';

import type { BuildContext } from '../../../types.js';
import type { CartesianChartTypes } from '../../types.js';

export const getBasicCartesianTooltip = (
  ctx: BuildContext<CartesianChartTypes>,
): TooltipSettings => {
  return getCartesianTooltipSettings(ctx.dataOptions, ctx.extraConfig.translate);
};
