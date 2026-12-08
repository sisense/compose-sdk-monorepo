import flow from 'lodash-es/flow';

import type { CartesianChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types.js';
import { getDefaultStyleOptions } from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';
import {
  extendStyleOptionsWithDefaults,
  getDesignOptionsPerSeries,
} from '@/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/prepare-design-options.js';
import { getCartesianChartStyle } from '@/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/translate-to-highcharts-options.js';
import type { AreaChartDesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/design-options.js';
import type { Marker } from '@/domains/visualizations/core/chart-options-processor/translations/marker-section.js';
import type {
  LineType,
  StackType,
} from '@/domains/visualizations/core/chart-options-processor/translations/translations-to-highcharts.js';
import type { AreaStyleOptions, AreaSubtype, ChartStyleOptions, LineWidth, Markers } from '@/types';

import { shouldHaveY2Axis } from '../../../helpers/data-options.js';

/**
 * Area subtype to lineType and stackType mapping (from legacy chartSubtypeToDesignOptions).
 */
const areaSubtypeToDesignOptions: Record<
  AreaSubtype,
  { lineType: LineType; stackType: StackType }
> = {
  'area/basic': { lineType: 'straight', stackType: 'classic' },
  'area/stacked': { lineType: 'straight', stackType: 'stacked' },
  'area/stacked100': { lineType: 'straight', stackType: 'stack100' },
  'area/spline': { lineType: 'smooth', stackType: 'classic' },
  'area/stackedspline': { lineType: 'smooth', stackType: 'stacked' },
  'area/stackedspline100': { lineType: 'smooth', stackType: 'stack100' },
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
 * @param styleOptions - The area chart style options.
 * @param dataOptionsInternal - The internal data options, used to tell whether a right y-axis
 *   is needed.
 * @returns The design options shared by all cartesian charts.
 */
const getBasicCartesianDesignOptions = (
  styleOptions: AreaStyleOptions,
  dataOptionsInternal: CartesianChartDataOptionsInternal,
): Partial<AreaChartDesignOptions> =>
  getCartesianChartStyle(styleOptions, shouldHaveY2Axis(dataOptionsInternal));

/**
 * Creates transformer to apply area-specific styles (width and markers).
 *
 * @param styleOptions - The area chart style options. `line.width` wins over `lineWidth`, which
 *   defaults to `thin`.
 * @returns A transformer that sets `line` and `marker` on the design options.
 */
const withAreaSpecificStyles =
  (styleOptions: AreaStyleOptions) =>
  (options: Partial<AreaChartDesignOptions>): Partial<AreaChartDesignOptions> => ({
    ...options,
    line: {
      width:
        styleOptions.line?.width ??
        convertLineWidthToNumber(styleOptions.lineWidth || { width: 'thin' }),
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
 * @param styleOptions - The area chart style options, filled in with the defaults.
 * @param dataOptionsInternal - The internal data options, whose values get one design each.
 * @returns A transformer that sets `designPerSeries` on the design options.
 */
const withDesignPerSeries =
  (styleOptions: AreaStyleOptions, dataOptionsInternal: CartesianChartDataOptionsInternal) =>
  (options: Partial<AreaChartDesignOptions>): Partial<AreaChartDesignOptions> => {
    const styleOptionsWithDefaults = extendStyleOptionsWithDefaults(
      styleOptions ?? {},
      getDefaultStyleOptions(),
    );
    const designPerSeries = getDesignOptionsPerSeries(
      dataOptionsInternal,
      'area',
      styleOptionsWithDefaults,
    );
    return {
      ...options,
      designPerSeries,
    };
  };

/**
 * Creates transformer to apply subtype-specific line type and stack type.
 *
 * @param styleOptions - The area chart style options. The subtype defaults to `area/basic`.
 * @returns A transformer that sets `lineType` (`smooth` for the spline subtypes) and `stackType`
 *   (`classic`, `stacked` or `stack100`) from the subtype.
 */
const withSubtypeBasedDesignOptions =
  (styleOptions: AreaStyleOptions) =>
  (options: Partial<AreaChartDesignOptions>): Partial<AreaChartDesignOptions> => {
    const subtype = styleOptions.subtype || 'area/basic';
    const subtypeOptions = areaSubtypeToDesignOptions[subtype];

    return subtypeOptions
      ? {
          ...options,
          lineType: subtypeOptions.lineType,
          stackType: subtypeOptions.stackType,
        }
      : options;
  };

/**
 * Creates transformer to apply stacking-specific options.
 *
 * @param styleOptions - The area chart style options.
 * @returns A transformer that sets `totalLabels`, hidden and unrotated by default.
 */
const withStackingOptions =
  (styleOptions: AreaStyleOptions) =>
  (options: Partial<AreaChartDesignOptions>): Partial<AreaChartDesignOptions> => ({
    ...options,
    totalLabels: styleOptions.totalLabels ?? { enabled: false, rotation: 0 },
  });

/**
 * Translates AreaStyleOptions to AreaChartDesignOptions using functional composition.
 *
 * @param styleOptions - The area chart style options.
 * @param dataOptionsInternal - The internal data options.
 * @returns The area chart design options.
 */
export function translateAreaStyleOptionsToDesignOptions(
  styleOptions: AreaStyleOptions,
  dataOptionsInternal: CartesianChartDataOptionsInternal,
): AreaChartDesignOptions {
  const baseOptions = getBasicCartesianDesignOptions(styleOptions, dataOptionsInternal);

  return flow(
    withAreaSpecificStyles(styleOptions),
    withDesignPerSeries(styleOptions, dataOptionsInternal),
    withSubtypeBasedDesignOptions(styleOptions),
    withStackingOptions(styleOptions),
  )(baseOptions) as AreaChartDesignOptions;
}

/**
 * Valid area chart subtypes.
 */
const VALID_AREA_SUBTYPES: readonly string[] = [
  'area/basic',
  'area/stacked',
  'area/stacked100',
  'area/spline',
  'area/stackedspline',
  'area/stackedspline100',
] as const;

/**
 * Type guard to check if chart style options are valid for area charts
 * Uses functional approach without mutations.
 *
 * @param styleOptions - The style options of any chart type.
 * @returns `true` when there is no subtype, or the subtype is an area subtype.
 */
export function isAreaStyleOptions(
  styleOptions: ChartStyleOptions,
): styleOptions is AreaStyleOptions {
  const hasSubtype = 'subtype' in styleOptions && styleOptions.subtype;
  return hasSubtype ? VALID_AREA_SUBTYPES.includes(styleOptions.subtype!) : true;
}
