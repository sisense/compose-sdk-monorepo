import { getCategoryTooltipSettings } from '@/domains/visualizations/core/chart-options-processor/tooltip.js';
import type { TooltipSettings } from '@/domains/visualizations/core/chart-options-processor/translations/tooltip-utils.js';

import type { BuildContext } from '../../../types.js';

export const getBasicCategoricalTooltip = (ctx: BuildContext<'pie'>): TooltipSettings => {
  return getCategoryTooltipSettings(
    ctx.designOptions.seriesLabels?.percentageLabels?.showDecimals,
    ctx.dataOptions,
    ctx.extraConfig.defaultNumberFormattingEnabled,
  );
};
