import cloneDeep from 'lodash-es/cloneDeep';
import type { DeepPartial } from 'ts-essentials';

import { getSunburstChartDesignOptions } from '@/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/translate-to-highcharts-options.js';
import { SUNBURST_STYLE_DEFAULTS } from '@/domains/widgets/built-in-widgets/sunburst/style-defaults';
import { type ChartStyleOptions } from '@/types';

import type { SunburstChartDesignOptions, SunburstChartStyleOptions } from '../types.js';

export const designOptionsTranslators = {
  translateStyleOptionsToDesignOptions: (
    styleOptions: SunburstChartStyleOptions,
  ): SunburstChartDesignOptions => {
    return getSunburstChartDesignOptions(styleOptions);
  },

  getDefaultStyleOptions: (): SunburstChartStyleOptions => cloneDeep(SUNBURST_STYLE_DEFAULTS),

  translateLegacyStyleOptionsToModern: (
    styleOptions?: DeepPartial<SunburstChartStyleOptions>,
  ): DeepPartial<SunburstChartStyleOptions> => {
    const styleOptionsWithDefaults = styleOptions ?? {};
    if (styleOptionsWithDefaults?.labels && !styleOptionsWithDefaults?.seriesLabels) {
      return {
        ...styleOptionsWithDefaults,
        seriesLabels: styleOptionsWithDefaults.labels.category?.map((label) => ({
          enabled: label?.enabled ?? true,
        })),
      };
    }
    return styleOptionsWithDefaults;
  },

  isCorrectStyleOptions: (
    styleOptions: ChartStyleOptions,
  ): styleOptions is SunburstChartStyleOptions => {
    return !(!styleOptions || typeof styleOptions !== 'object');
  },
};
