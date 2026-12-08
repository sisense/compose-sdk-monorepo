import type { CartesianChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types.js';
import { getDefaultStyleOptions } from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';
import {
  extendStyleOptionsWithDefaults,
  getDesignOptionsPerSeries,
} from '@/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/prepare-design-options.js';
import {
  DefaultStackType,
  getCartesianChartStyle,
} from '@/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/translate-to-highcharts-options.js';
import type { StackableChartDesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/design-options.js';
import type { StackType } from '@/domains/visualizations/core/chart-options-processor/translations/translations-to-highcharts.js';
import type { ChartStyleOptions, StackableStyleOptions, StackableSubtype } from '@/types';

import { shouldHaveY2Axis } from '../../helpers/data-options.js';

/**
 * Translates bar or column chart style options into design options: the cartesian style, one
 * design per series, the stack type from the subtype, the total labels, and the series padding and
 * border radius.
 *
 * @param chartType - `bar` or `column`, used for the per-series designs.
 * @param styleOptions - The bar or column chart style options. Without a subtype the stack type is
 *   the default one. Item padding defaults to 0.01, group padding to 0.1, border radius to 0.
 * @param dataOptionsInternal - The internal data options.
 * @returns The stackable chart design options.
 */
export function translateStackableStyleOptionsToDesignOptions(
  chartType: 'bar' | 'column',
  styleOptions: StackableStyleOptions,
  dataOptionsInternal: CartesianChartDataOptionsInternal,
): StackableChartDesignOptions {
  const cartesianDesignOptions = getCartesianChartStyle(
    styleOptions,
    shouldHaveY2Axis(dataOptionsInternal),
  );
  const styleOptionsWithDefaults = extendStyleOptionsWithDefaults(
    styleOptions ?? {},
    getDefaultStyleOptions(),
  );
  const designPerSeries = getDesignOptionsPerSeries(
    dataOptionsInternal,
    chartType,
    styleOptionsWithDefaults,
  );
  return {
    ...cartesianDesignOptions,
    designPerSeries,
    stackType: styleOptions.subtype
      ? subtypeToStackTypeDictionary[styleOptions.subtype]
      : DefaultStackType,
    totalLabels: styleOptions.totalLabels,
    itemPadding: styleOptions.series?.padding ?? 0.01,
    groupPadding: styleOptions.series?.groupPadding ?? 0.1,
    borderRadius: styleOptions.series?.borderRadius ?? 0,
  };
}

const subtypeToStackTypeDictionary: Record<StackableSubtype, StackType> = {
  'bar/classic': 'classic',
  'bar/stacked': 'stacked',
  'bar/stacked100': 'stack100',
  'column/classic': 'classic',
  'column/stackedcolumn': 'stacked',
  'column/stackedcolumn100': 'stack100',
};

/**
 * Checks whether style options fit a bar or column chart.
 *
 * @param styleOptions - The style options of any chart type.
 * @returns `true` when there is no subtype, or the subtype is a bar or column subtype.
 */
export function isStackableStyleOptions(
  styleOptions: ChartStyleOptions,
): styleOptions is StackableStyleOptions {
  if ('subtype' in styleOptions && styleOptions.subtype) {
    return Object.keys(subtypeToStackTypeDictionary).includes(styleOptions.subtype);
  }
  return true;
}
