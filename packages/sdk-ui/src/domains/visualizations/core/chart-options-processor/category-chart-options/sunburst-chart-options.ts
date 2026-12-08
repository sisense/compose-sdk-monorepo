import type { TFunction } from '@sisense/sdk-common';

import type { CompleteThemeSettingsInternal, OptionsWithAlerts } from '../../../../../types';
import type { CategoricalChartDataOptionsInternal } from '../../chart-data-options/types';
import type { CategoricalChartData } from '../../chart-data/types';
import type { HighchartsOptionsInternal } from '../chart-options-service';
import type { SunburstChartDesignOptions } from '../translations/design-options';
import { prepareSunburstOptions } from '../translations/sunburst/sunburst-options';

/**
 * Convert intermediate chart data, data options, and design options
 * into pure highcharts config data for sunburst charts.
 *
 * @param chartData - The data for the chart in an intermediate format.
 * @param chartDesignOptions - Sunburst chart specific design options.
 * @param dataOptions - Chart data options.
 * @param translate - Translation function.
 * @param themeSettings - Theme settings.
 * @returns The Highcharts sunburst options, with an always empty alerts list.
 */
export const getSunburstChartOptions = (
  chartData: CategoricalChartData,
  chartDesignOptions: SunburstChartDesignOptions,
  dataOptions: CategoricalChartDataOptionsInternal,
  translate: TFunction,
  themeSettings?: CompleteThemeSettingsInternal,
): OptionsWithAlerts<HighchartsOptionsInternal> => {
  const alerts: OptionsWithAlerts<HighchartsOptionsInternal>['alerts'] = [];

  return {
    options: prepareSunburstOptions(
      chartData,
      dataOptions,
      chartDesignOptions,
      translate,
      themeSettings,
    ),
    alerts,
  };
};
