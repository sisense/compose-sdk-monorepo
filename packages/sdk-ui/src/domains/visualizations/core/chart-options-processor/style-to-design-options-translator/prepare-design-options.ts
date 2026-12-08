import pick from 'lodash-es/pick';
import { merge } from 'ts-deepmerge';

import { getChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/chart-builder-factory';
import { isRestructuredChartType } from '@/domains/visualizations/components/chart/restructured-charts/utils';
import type {
  CartesianChartDataOptionsInternal,
  ChartDataOptionsInternal,
  SeriesStyleOptions,
  StyledMeasureColumn,
} from '@/domains/visualizations/core/chart-data-options/types';
import { TranslatableError } from '@/infra/translation/translatable-error';
import type { WithRequiredProp } from '@/shared/utils/utility-types';
import type { ChartStyleOptions, ChartType } from '@/types';

import { getDefaultStyleOptions } from '../chart-options-service.js';
import type {
  CartesianChartType,
  DesignOptions,
  SeriesDesignOptions,
} from '../translations/types.js';
import { translateStyleOptionsToDesignOptions as legacyTranslateStyleOptionsToDesignOptions } from './translate-style-to-design-options.js';
import { getSeriesChartDesignOptions } from './translate-to-highcharts-options.js';

/**
 * Resolves the design options of a chart from its style options, filling unset style options from
 * the defaults first.
 *
 * Restructured chart types use their chart builder's translation, defaults and validation; other
 * chart types use the legacy translator.
 *
 * @param chartType - The chart type; selects the translator.
 * @param dataOptionsInternal - The internal data options of the chart.
 * @param styleOptions - The style options set on the chart. Optional.
 * @returns The design options used to build the Highcharts options.
 * @throws {@link TranslatableError} When the style options or the internal data options of a
 *   restructured chart type fail its builder's validation, or when the legacy translator does not
 *   support the chart type.
 */
export function prepareChartDesignOptions(
  chartType: ChartType,
  dataOptionsInternal: ChartDataOptionsInternal,
  styleOptions?: ChartStyleOptions,
): DesignOptions {
  if (isRestructuredChartType(chartType)) {
    const chartBuilder = getChartBuilder(chartType);
    const styleOptionsWithDefaults = extendStyleOptionsWithDefaults(
      chartBuilder.designOptions.translateLegacyStyleOptionsToModern?.(styleOptions) ??
        styleOptions ??
        {},
      chartBuilder.designOptions.getDefaultStyleOptions?.() ?? getDefaultStyleOptions(),
    );
    if (!chartBuilder.designOptions.isCorrectStyleOptions(styleOptionsWithDefaults)) {
      throw new TranslatableError('errors.optionsTranslation.invalidStyleOptions', { chartType });
    }
    if (!chartBuilder.dataOptions.isCorrectDataOptionsInternal(dataOptionsInternal)) {
      throw new TranslatableError('errors.optionsTranslation.invalidInternalDataOptions', {
        chartType,
      });
    }
    return chartBuilder.designOptions.translateStyleOptionsToDesignOptions(
      styleOptionsWithDefaults,
      dataOptionsInternal,
    );
  } else {
    const styleOptionsWithDefaults = extendStyleOptionsWithDefaults(
      styleOptions ?? {},
      getDefaultStyleOptions(),
    );
    return legacyTranslateStyleOptionsToDesignOptions(
      chartType,
      styleOptionsWithDefaults,
      dataOptionsInternal,
    );
  }
}

/**
 * Deep-merges style options over defaults. Arrays in `styleOptions` replace the default arrays
 * rather than being concatenated.
 *
 * @param styleOptions - The style options; they take precedence.
 * @param defaults - The default style options.
 * @returns A new style options object; neither input is mutated.
 */
export function extendStyleOptionsWithDefaults(
  styleOptions: ChartStyleOptions,
  defaults: ChartStyleOptions,
): ChartStyleOptions {
  return merge.withOptions(
    {
      mergeArrays: false,
    },
    defaults,
    styleOptions,
  );
}

/**
 * Get design options per series for cartesian charts.
 *
 * @param dataOptionsInternal - The cartesian data options; only y columns with
 *   `seriesStyleOptions` get an entry.
 * @param chartType - The cartesian chart type, used to translate each series' style options.
 * @param styleOptions - The chart-level style options that each series' style options extend.
 * @returns The `line` and `marker` design options of each styled series, keyed by the series' y
 *   column name.
 */
export function getDesignOptionsPerSeries(
  dataOptionsInternal: CartesianChartDataOptionsInternal,
  chartType: CartesianChartType,
  styleOptions: ChartStyleOptions,
): Record<string, SeriesDesignOptions> {
  const seriesDesignOptions = getStyleOptionsPerSeries(dataOptionsInternal).map(
    (styleOptionsForSpecificSeries) => {
      const seriesId = styleOptionsForSpecificSeries.seriesId;
      const seriesStyleOptions = styleOptionsForSpecificSeries.seriesStyleOptions;
      const completeDesignOptions = getSeriesChartDesignOptions(
        chartType,
        extendStyleOptionsWithDefaults(seriesStyleOptions, styleOptions),
      );
      return {
        seriesId,
        designOptions: pick(completeDesignOptions, ['line', 'marker']),
      };
    },
  );
  return seriesDesignOptions.reduce(
    (acc, { seriesId, designOptions }) => ({ ...acc, [seriesId]: designOptions }),
    {},
  );
}

type StyleOptionsForSpecificSeries = {
  seriesId: string;
  seriesStyleOptions: SeriesStyleOptions;
};

function getStyleOptionsPerSeries(
  dataOptions: CartesianChartDataOptionsInternal,
): StyleOptionsForSpecificSeries[] {
  return dataOptions.y
    .filter(hasDefinedStyleOptionsForSeries)
    .map(({ column: { name }, seriesStyleOptions }) => ({
      seriesId: name,
      seriesStyleOptions: seriesStyleOptions,
    }));
}

function hasDefinedStyleOptionsForSeries(
  dataOption: StyledMeasureColumn,
): dataOption is WithRequiredProp<StyledMeasureColumn, 'seriesStyleOptions'> {
  return dataOption.seriesStyleOptions !== undefined;
}
