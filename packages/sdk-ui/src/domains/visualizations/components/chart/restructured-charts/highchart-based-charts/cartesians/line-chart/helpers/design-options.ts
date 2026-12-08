import flow from 'lodash-es/flow';

import type { CartesianChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types.js';
import { getDefaultStyleOptions } from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';
import {
  extendStyleOptionsWithDefaults,
  getDesignOptionsPerSeries,
} from '@/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/prepare-design-options.js';
import { getCartesianChartStyle } from '@/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/translate-to-highcharts-options.js';
import type { LineChartDesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/design-options.js';
import type { Marker } from '@/domains/visualizations/core/chart-options-processor/translations/marker-section.js';
import type { LineType } from '@/domains/visualizations/core/chart-options-processor/translations/translations-to-highcharts.js';
import type { ChartStyleOptions, LineStyleOptions, LineSubtype, LineWidth, Markers } from '@/types';

import { shouldHaveY2Axis } from '../../helpers/data-options.js';

/**
 * Line subtype to lineType mapping (from legacy chartSubtypeToDesignOptions).
 */
const lineSubtypeToLineType: Record<LineSubtype, LineType> = {
  'line/basic': 'straight',
  'line/spline': 'smooth',
  'line/step': 'straight',
};

/**
 * Pure function to convert LineWidth to numeric value.
 *
 * @param lineWidth - The line width option.
 * @returns The width in pixels: 1 for `thin`, 3 for `bold`, 5 for `thick`.
 */
const convertLineWidthToNumber = (lineWidth: LineWidth): number => {
  const widthMap: Record<LineWidth['width'], number> = {
    thin: 1,
    bold: 3,
    thick: 5,
  };
  return widthMap[lineWidth.width];
};

/**
 * Pure function to convert Markers to internal Marker format.
 *
 * @param markers - The markers style option.
 * @returns The internal marker: `filled` maps to `full`, any other fill to `hollow`, and any size
 *   other than `small` to `large`.
 */
const convertMarkersToInternal = (markers: Markers): Marker => ({
  enabled: markers.enabled,
  fill: markers.fill === 'filled' ? 'full' : 'hollow',
  size: markers.size === 'small' ? 'small' : 'large',
});

/**
 * Gets base cartesian design options.
 *
 * @param styleOptions - The line chart style options.
 * @param dataOptionsInternal - The internal data options, used to tell whether a right y-axis
 *   is needed.
 * @returns The design options shared by all cartesian charts.
 */
const getBasicCartesianDesignOptions = (
  styleOptions: LineStyleOptions,
  dataOptionsInternal: CartesianChartDataOptionsInternal,
): Partial<LineChartDesignOptions> =>
  getCartesianChartStyle(styleOptions, shouldHaveY2Axis(dataOptionsInternal));

/**
 * Creates transformer to apply line-specific styles (width and markers).
 *
 * @param styleOptions - The line chart style options. `line.width` wins over `lineWidth`, which
 *   defaults to `bold`; markers default to small, filled and shown.
 * @returns A transformer that sets `line` and `marker` on the design options.
 */
const withLineSpecificStyles =
  (styleOptions: LineStyleOptions) =>
  (options: Partial<LineChartDesignOptions>): Partial<LineChartDesignOptions> => ({
    ...options,
    line: {
      width:
        styleOptions.line?.width ??
        convertLineWidthToNumber(styleOptions.lineWidth || { width: 'bold' }),
      dashStyle: styleOptions.line?.dashStyle,
      endCap: styleOptions.line?.endCap,
      shadow: styleOptions.line?.shadow,
    },
    marker: convertMarkersToInternal(
      styleOptions?.markers ?? { enabled: true, fill: 'filled', size: 'small' },
    ),
  });

/**
 * Creates transformer to apply design per series configuration.
 *
 * @param styleOptions - The line chart style options, filled in with the defaults.
 * @param dataOptionsInternal - The internal data options, whose values get one design each.
 * @returns A transformer that sets `designPerSeries` on the design options.
 */
const withDesignPerSeries =
  (styleOptions: LineStyleOptions, dataOptionsInternal: CartesianChartDataOptionsInternal) =>
  (options: Partial<LineChartDesignOptions>): Partial<LineChartDesignOptions> => {
    const styleOptionsWithDefaults = extendStyleOptionsWithDefaults(
      styleOptions ?? {},
      getDefaultStyleOptions(),
    );
    const designPerSeries = getDesignOptionsPerSeries(
      dataOptionsInternal,
      'line',
      styleOptionsWithDefaults,
    );
    return {
      ...options,
      designPerSeries,
    };
  };

/**
 * Creates transformer to apply subtype-specific line type.
 *
 * @param styleOptions - The line chart style options. The subtype defaults to `line/basic`.
 * @returns A transformer that sets `lineType`: `smooth` for `line/spline`, `straight` otherwise.
 */
const withLineTypeFromSubtype =
  (styleOptions: LineStyleOptions) =>
  (options: Partial<LineChartDesignOptions>): Partial<LineChartDesignOptions> => {
    const subtype = styleOptions.subtype || 'line/basic';
    const lineType = lineSubtypeToLineType[subtype];
    return lineType ? { ...options, lineType } : options;
  };

/**
 * Creates transformer to apply step line configuration.
 *
 * @param styleOptions - The line chart style options.
 * @returns A transformer that sets `step` (default `left`) for the `line/step` subtype, and
 *   changes nothing otherwise.
 */
const withStepLineConfiguration =
  (styleOptions: LineStyleOptions) =>
  (options: Partial<LineChartDesignOptions>): Partial<LineChartDesignOptions> => {
    const stepConfiguration =
      styleOptions.subtype === 'line/step'
        ? { step: styleOptions.stepPosition || ('left' as const) }
        : {};

    return {
      ...options,
      ...stepConfiguration,
    };
  };

/**
 * Translates LineStyleOptions to LineChartDesignOptions using functional composition.
 *
 * @param styleOptions - The line chart style options.
 * @param dataOptionsInternal - The internal data options.
 * @returns The line chart design options.
 */
export function translateLineStyleOptionsToDesignOptions(
  styleOptions: LineStyleOptions,
  dataOptionsInternal: CartesianChartDataOptionsInternal,
): LineChartDesignOptions {
  const baseOptions = getBasicCartesianDesignOptions(styleOptions, dataOptionsInternal);

  return flow(
    withLineSpecificStyles(styleOptions),
    withDesignPerSeries(styleOptions, dataOptionsInternal),
    withLineTypeFromSubtype(styleOptions),
    withStepLineConfiguration(styleOptions),
  )(baseOptions) as LineChartDesignOptions;
}

/**
 * Valid line chart subtypes.
 */
const VALID_LINE_SUBTYPES: readonly string[] = ['line/basic', 'line/spline', 'line/step'] as const;

/**
 * Type guard to check if chart style options are valid for line charts
 * Uses functional approach without mutations.
 *
 * @param styleOptions - The style options of any chart type.
 * @returns `true` when there is no subtype, or the subtype is a line subtype.
 */
export function isLineStyleOptions(
  styleOptions: ChartStyleOptions,
): styleOptions is LineStyleOptions {
  const hasSubtype = 'subtype' in styleOptions && styleOptions.subtype;
  return hasSubtype ? VALID_LINE_SUBTYPES.includes(styleOptions.subtype!) : true;
}
