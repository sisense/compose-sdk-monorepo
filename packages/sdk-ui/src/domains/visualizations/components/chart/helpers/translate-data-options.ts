import { useMemo } from 'react';

import { getTranslatedDataOptions as legacyGetTranslatedDataOptions } from '@/domains/visualizations/core/chart-data-options/get-translated-data-options.js';
import { generateUniqueDataColumnsNames } from '@/domains/visualizations/core/chart-data-options/validate-data-options/index.js';
import type { ChartDataOptions, ChartType } from '@/types';

import type {
  ChartBuilder,
  SupportedChartType,
  TypedChartDataOptions,
} from '../restructured-charts/types.js';

/** The data-options translation of one chart type: the `dataOptions` part of its builder. */
export type ChartDataOptionsTranslation = ChartBuilder['dataOptions'];

/** Routing options every translation entry point takes. */
export type TranslateDataOptionsOptions = {
  /** Indicates if the chart is a forecast or trend chart for temporal routing between legacy and restructured charts processing. */
  isForecastOrTrendChart?: boolean;
  /** Indicates if the data column names should be generated uniquely. */
  shouldHaveUniqueDataColumnNames?: boolean;
};

/**
 * Translates chart data options with the translation handed in, or with the legacy translation
 * when none is.
 *
 * This module holds the translation itself and resolves nothing by chart type: it is on the chart
 * render path, where the translation arrives with the builder the chart's body closes over, and
 * where reaching the by-chart-type table would pull every chart type's translators into a bundle
 * that renders one of them. The by-chart-type entry point is
 * `getTranslatedDataOptions` in `use-translated-data-options.ts`, which is the module that holds
 * the table, and is deliberately not this one.
 *
 * The two paths are not interchangeable in behaviour: the builder translation validates the shape
 * strictly and throws for data options of another chart type, where the legacy one does not. That
 * difference is as it was before the builders moved into the definitions.
 *
 * @param dataOptionsTranslation - The chart type's translation, or `undefined` for the legacy one.
 * @param chartDataOptions - The chart's data options.
 * @param chartType - The chart type, which the legacy translation reads.
 * @param options - Forecast/trend routing and unique column names.
 * @returns The internal data options, the attributes, the measures and the column-name mapping.
 * @throws When the translation rejects the data options as not of its chart type's shape.
 */
export function translateDataOptionsWith(
  dataOptionsTranslation: ChartDataOptionsTranslation | undefined,
  chartDataOptions: ChartDataOptions,
  chartType: ChartType,
  options?: TranslateDataOptionsOptions,
) {
  if (dataOptionsTranslation && !options?.isForecastOrTrendChart) {
    if (!dataOptionsTranslation.isCorrectDataOptions(chartDataOptions)) {
      throw new Error('Incorrect data options');
    }
    return newTranslateDataOptions(dataOptionsTranslation, chartDataOptions, options);
  } else {
    return legacyTranslateDataOptions(chartDataOptions, chartType, options);
  }
}

/**
 * Translates the data options of the chart being rendered, with the translation its own builder
 * carries.
 *
 * The chart body closes over that builder and hands its `dataOptions` part here; nothing on this
 * path resolves a translation by chart type.
 *
 * @param dataOptionsTranslation - The chart type's translation, absent for a chart type with no
 * builder.
 * @param chartDataOptions - The chart's data options.
 * @param chartType - The chart type, which the legacy translation reads.
 * @param isForecastOrTrendChart - Whether the data options carry trend or forecast measures.
 * @returns The internal data options, the attributes, the measures and the column-name mapping.
 */
export const useTranslatedDataOptions = (
  dataOptionsTranslation: ChartDataOptionsTranslation | undefined,
  chartDataOptions: ChartDataOptions,
  chartType: ChartType,
  isForecastOrTrendChart?: boolean,
) => {
  return useMemo(() => {
    return translateDataOptionsWith(dataOptionsTranslation, chartDataOptions, chartType, {
      isForecastOrTrendChart,
      shouldHaveUniqueDataColumnNames: true,
    });
  }, [dataOptionsTranslation, chartDataOptions, chartType, isForecastOrTrendChart]);
};

function newTranslateDataOptions<CT extends SupportedChartType>(
  dataOptionsTranslation: ChartBuilder<CT>['dataOptions'],
  chartDataOptions: TypedChartDataOptions<CT>,
  options?: {
    /** Indicates if the data column names should be generated uniquely. */
    shouldHaveUniqueDataColumnNames?: boolean;
  },
) {
  const internalDataOptions =
    dataOptionsTranslation.translateDataOptionsToInternal(chartDataOptions);
  const attributes = dataOptionsTranslation.getAttributes(internalDataOptions);
  const measures = dataOptionsTranslation.getMeasures(internalDataOptions);
  const dataColumnNamesMapping = options?.shouldHaveUniqueDataColumnNames
    ? generateUniqueDataColumnsNames(measures)
    : {};
  return { dataOptions: internalDataOptions, attributes, measures, dataColumnNamesMapping };
}

function legacyTranslateDataOptions(
  chartDataOptions: ChartDataOptions,
  chartType: ChartType,
  options?: {
    /** Indicates if the data column names should be generated uniquely. */
    shouldHaveUniqueDataColumnNames?: boolean;
  },
) {
  const { dataOptions, attributes, measures } = legacyGetTranslatedDataOptions(
    chartDataOptions,
    chartType,
  );
  const dataColumnNamesMapping = options?.shouldHaveUniqueDataColumnNames
    ? generateUniqueDataColumnsNames(measures)
    : {};
  return {
    dataOptions,
    attributes,
    measures,
    dataColumnNamesMapping,
  };
}
