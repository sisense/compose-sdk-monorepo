import type { TFunction } from '@sisense/sdk-common';

import { TranslatableError } from '@/infra/translation/translatable-error';

import type {
  ChartType,
  CompleteThemeSettingsInternal,
  OptionsWithAlerts,
} from '../../../../../types';
import type {
  CategoricalChartDataOptionsInternal,
  ChartDataOptionsInternal,
} from '../../chart-data-options/types';
import type { CategoricalChartData } from '../../chart-data/types';
import type { HighchartsOptionsInternal } from '../chart-options-service';
import type {
  SunburstChartDesignOptions,
  TreemapChartDesignOptions,
} from '../translations/design-options';
import type { ChartDesignOptions } from '../translations/types';
import { getFunnelChartOptions } from './funnel-chart-options';
// Import individual chart option functions for use in main function
import { getPieChartOptions } from './pie-chart-options';
import { getSunburstChartOptions } from './sunburst-chart-options';
import { getTreemapChartOptions } from './treemap-chart-options';

// Export individual chart option functions
export { getPieChartOptions } from './pie-chart-options';
export { getFunnelChartOptions } from './funnel-chart-options';
export { getTreemapChartOptions } from './treemap-chart-options';
export { getSunburstChartOptions } from './sunburst-chart-options';

/**
 * Convert intermediate chart data, data options, and design options
 * into pure highcharts config data.
 *
 * @param chartData - The data for the chart in an intermediate format.
 * @param chartType - The categorical chart type: `pie`, `funnel`, `treemap` or `sunburst`.
 * @param chartDesignOptions - The design options of that chart type.
 * @param dataOptions - The categorical data options.
 * @param translate - Translation function, used by the treemap and sunburst tooltips.
 * @param themeSettings - The theme, for colors and fonts. Optional.
 * @returns The Highcharts options from the chart type's builder, with any alerts it raised.
 * @throws {@link TranslatableError} When `chartType` is not one of the four categorical types.
 */
export const getCategoricalChartOptions = (
  chartData: CategoricalChartData,
  chartType: ChartType,
  chartDesignOptions: ChartDesignOptions,
  dataOptions: ChartDataOptionsInternal,
  translate: TFunction,
  themeSettings?: CompleteThemeSettingsInternal,
): OptionsWithAlerts<HighchartsOptionsInternal> => {
  switch (chartType) {
    case 'pie':
      return getPieChartOptions(
        chartData,
        chartDesignOptions,
        dataOptions as CategoricalChartDataOptionsInternal,
        themeSettings,
      );
    case 'funnel':
      return getFunnelChartOptions(
        chartData,
        chartDesignOptions,
        dataOptions as CategoricalChartDataOptionsInternal,
        themeSettings,
      );
    case 'treemap':
      return getTreemapChartOptions(
        chartData,
        chartDesignOptions as TreemapChartDesignOptions,
        dataOptions as CategoricalChartDataOptionsInternal,
        translate,
        themeSettings,
      );
    case 'sunburst':
      return getSunburstChartOptions(
        chartData,
        chartDesignOptions as SunburstChartDesignOptions,
        dataOptions as CategoricalChartDataOptionsInternal,
        translate,
        themeSettings,
      );
    default:
      throw new TranslatableError('errors.unexpectedChartType', { chartType });
  }
};
