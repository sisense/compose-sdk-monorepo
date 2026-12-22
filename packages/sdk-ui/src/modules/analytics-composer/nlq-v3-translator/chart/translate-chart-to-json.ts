import type { ChartProps } from '@/props.js';

import type { NlqTranslationError, NlqTranslationResult } from '../../types.js';
import { translateDimensionsToJSON } from '../constructs/dimensions/translate-dimensions-to-json.js';
import {
  translateFiltersToJSON,
  translateHighlightsToJSON,
} from '../constructs/filters/translate-filters-to-json.js';
import { translateMeasuresToJSON } from '../constructs/measures/translate-measures-to-json.js';
import { isDimensionAxisContent } from '../shared/data-options/value-shape.js';
import { dataOptionsPath } from '../shared/utils/error-path.js';
import {
  collectTranslationErrors,
  stripDelimitersFromJson,
} from '../shared/utils/translation-helpers.js';
import type { ChartJSON, DataOptionsJSON } from '../types.js';
import { translateKpiComparisonToJSON } from './helpers/translate-kpi-data-options.js';

/**
 * Translates CSDK chart props to NLQ ChartJSON format.
 * Direction: CSDK → JSON.
 *
 * Translates CSDK ChartProps object to chart JSON format compatible with NLQ API.
 *
 * @example
 * Input:
 *
 * ```ts
 * {
 *   chartType: 'column',
 *   dataOptions: {
 *     category: [Attribute(...)],
 *     value: [Measure(...)],
 *     breakBy: [Attribute(...)]
 *   },
 *   filters: [Filter(...)]
 * }
 * ```
 *
 * Output:
 *
 * ```ts
 * {
 *   chartType: 'column',
 *   dataOptions: {
 *     category: ['DM.Commerce.Date.Years'],
 *     value: [
 *       { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }
 *     ],
 *     breakBy: [{ column: 'DM.Commerce.Gender', sortType: 'sortAsc' }]
 *   },
 *   filters: [
 *     { function: 'filterFactory.members', args: ['DM.Commerce.Date.Years', ['2024-01-01T00:00:00']] }
 *   ]
 * }
 * ```
 *
 * @param chartProps - Partial chart props with chartType and dataOptions.
 * @returns NlqTranslationResult with ChartJSON or errors.
 * @sisenseInternal
 */
export const translateChartToJSON = (
  chartProps: Partial<ChartProps>,
): NlqTranslationResult<ChartJSON> => {
  const translationErrors: NlqTranslationError[] = [];

  // Validate required fields
  if (!chartProps.chartType) {
    return {
      success: false,
      errors: [
        {
          path: 'chartType',
          input: chartProps,
          message: 'chartType is required',
        },
      ],
    };
  }

  if (!chartProps.dataOptions) {
    return {
      success: false,
      errors: [
        {
          path: 'dataOptions',
          input: chartProps,
          message: 'dataOptions is required',
        },
      ],
    };
  }

  // Translate dataOptions (structured result; merge errors preserving category/index/input/message)
  let dataOptionsJSON: DataOptionsJSON | null = null;
  const dataOptionsResult = translateDataOptionsToJSON(chartProps.dataOptions);
  if (!dataOptionsResult.success) {
    translationErrors.push(...dataOptionsResult.errors);
  } else {
    dataOptionsJSON = dataOptionsResult.data;
  }

  // Translate filters if present
  let filtersJSON: ChartJSON['filters'] = undefined;
  if (chartProps.filters) {
    const filtersResult = collectTranslationErrors(
      () => translateFiltersToJSON(chartProps.filters),
      translationErrors,
    );
    filtersJSON = filtersResult ?? undefined;
  }

  // Translate highlights if present
  let highlightsJSON: ChartJSON['highlights'] = undefined;
  if (chartProps.highlights && chartProps.highlights.length > 0) {
    const highlightsResult = collectTranslationErrors(
      () => translateHighlightsToJSON(chartProps.highlights),
      translationErrors,
    );
    highlightsJSON = highlightsResult ?? undefined;
  }

  if (translationErrors.length > 0 || dataOptionsJSON === null) {
    return { success: false, errors: translationErrors };
  }

  // Strip delimiters from the entire JSON (chart structure is JSON-serializable at runtime)
  const chartJSONBase: ChartJSON = {
    chartType: chartProps.chartType,
    dataOptions: dataOptionsJSON,
    ...(chartProps.styleOptions && {
      styleOptions: chartProps.styleOptions as Record<string, unknown>,
    }),
    ...(filtersJSON && filtersJSON.length > 0 && { filters: filtersJSON }),
    ...(highlightsJSON && highlightsJSON.length > 0 && { highlights: highlightsJSON }),
  };

  return {
    success: true,
    data: stripDelimitersFromJson(chartJSONBase),
  };
};

/**
 * Translates CSDK dataOptions to JSON format.
 * Delegates to dimension/measure translators for each axis.
 * Returns structured result with data or collected errors (never throws).
 *
 * @param dataOptions - The CSDK chart data options, keyed by axis.
 * @returns The data options JSON, or the errors collected over every axis.
 */
function translateDataOptionsToJSON(dataOptions: object): NlqTranslationResult<DataOptionsJSON> {
  const result: Record<string, unknown> = {};
  const translationErrors: NlqTranslationError[] = [];

  /** Keys that are primitive metadata, passed through as-is (not dimension/measure arrays). */
  const passthroughKeys = new Set([
    'seriesToColorMap',
    'boxType',
    'outliersEnabled',
    'valueTitle',
    'valueMode',
  ]);

  for (const [axisKey, axisValue] of Object.entries(dataOptions)) {
    if (axisKey === 'seriesToColorMap' && axisValue) {
      result[axisKey] = axisValue;
      continue;
    }
    if (passthroughKeys.has(axisKey) || axisValue == null) {
      if (axisValue != null) {
        result[axisKey] = axisValue;
      }
      continue;
    }

    // KPI comparison: an object with a type and an optional measure/number baseline
    if (axisKey === 'comparison') {
      const comparisonResult = translateKpiComparisonToJSON(axisValue);
      if (comparisonResult.success) {
        result[axisKey] = comparisonResult.data;
      } else {
        translationErrors.push(...comparisonResult.errors);
      }
      continue;
    }

    // Handle per-item so mixed dimension/measure axes translate correctly
    const items = Array.isArray(axisValue) ? axisValue : [axisValue];
    const isArrayInput = Array.isArray(axisValue);
    const translated: unknown[] = [];
    const axisErrors: NlqTranslationError[] = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const isDim = isDimensionAxisContent(item);
      const itemResult = isDim
        ? translateDimensionsToJSON([
            item as Parameters<typeof translateDimensionsToJSON>[0][number],
          ])
        : translateMeasuresToJSON([item as Parameters<typeof translateMeasuresToJSON>[0][number]]);
      if (!itemResult.success) {
        itemResult.errors.forEach((e) => {
          // Keep any path inside the item, such as a color condition's `.color.conditions[0]...`
          const innerPath = e.path.replace(/^(measures|dimensions)\[\d+\]/, '');
          axisErrors.push({
            ...e,
            path: dataOptionsPath(axisKey, i) + innerPath,
            input: e.input ?? item,
          });
        });
      } else {
        translated.push(...itemResult.data);
      }
    }

    if (axisErrors.length > 0) {
      translationErrors.push(...axisErrors);
      continue;
    }
    result[axisKey] = isArrayInput ? translated : translated[0];
  }

  if (translationErrors.length > 0) {
    return { success: false, errors: translationErrors };
  }
  return { success: true, data: result };
}
