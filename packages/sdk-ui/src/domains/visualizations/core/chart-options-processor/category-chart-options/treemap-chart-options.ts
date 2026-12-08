import type { TFunction } from '@sisense/sdk-common';

import type { CompleteThemeSettingsInternal, OptionsWithAlerts } from '../../../../../types';
import type { CategoricalChartDataOptionsInternal } from '../../chart-data-options/types';
import type { CategoricalChartData } from '../../chart-data/types';
import type { HighchartsOptionsInternal } from '../chart-options-service';
import type { TreemapChartDesignOptions } from '../translations/design-options';
import { prepareTreemapOptions } from '../translations/treemap/treemap-options';

/**
 * Convert intermediate chart data, data options, and design options
 * into pure highcharts config data for treemap charts.
 *
 * @param chartData - The data for the chart in an intermediate format.
 * @param chartDesignOptions - Treemap chart specific design options.
 * @param dataOptions - Chart data options.
 * @param translate - Translation function.
 * @param themeSettings - Theme settings.
 * @returns The Highcharts treemap options, with an always empty alerts list.
 */
export const getTreemapChartOptions = (
  chartData: CategoricalChartData,
  chartDesignOptions: TreemapChartDesignOptions,
  dataOptions: CategoricalChartDataOptionsInternal,
  translate: TFunction,
  themeSettings?: CompleteThemeSettingsInternal,
): OptionsWithAlerts<HighchartsOptionsInternal> => {
  const alerts: OptionsWithAlerts<HighchartsOptionsInternal>['alerts'] = [];

  return {
    options: prepareTreemapOptions(
      chartData,
      dataOptions,
      chartDesignOptions,
      translate,
      themeSettings,
    ),
    alerts,
  };
};
