import type { ChartDataOptions, ChartType } from '../../../../types';
import { getAttributes, getMeasures, translateChartDataOptions } from './translate-data-options';
import { applyDefaultChartDataOptions, validateDataOptions } from './validate-data-options';

/**
 * Validates chart data options, translates them to the internal shape, applies the chart type's
 * defaults, and lists the attributes and measures to query.
 *
 * @param chartDataOptions - Data options as the user passed them.
 * @param chartType - The chart type the options are for.
 * @returns The internal data options, and the attributes and measures they query.
 */
export function getTranslatedDataOptions(chartDataOptions: ChartDataOptions, chartType: ChartType) {
  {
    const validatedDataOptions = validateDataOptions(chartType, chartDataOptions);
    // translate to internal options
    const chartDataOptionsWithoutDefaults = translateChartDataOptions(
      chartType,
      validatedDataOptions,
    );

    // apply default options
    const dataOptions = applyDefaultChartDataOptions(chartDataOptionsWithoutDefaults, chartType);

    const attributes = getAttributes(dataOptions, chartType);
    const measures = getMeasures(dataOptions, chartType);

    return {
      dataOptions,
      attributes,
      measures,
    };
  }
}
