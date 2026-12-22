import cloneDeep from 'lodash-es/cloneDeep';
import flow from 'lodash-es/flow';
import { merge } from 'ts-deepmerge';

import type { CartesianChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types.js';
import { getDefaultStyleOptions } from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';
import { getDesignOptionsPerSeries } from '@/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/prepare-design-options.js';
import { getCartesianChartStyle } from '@/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/translate-to-highcharts-options.js';
import type { Marker } from '@/domains/visualizations/core/chart-options-processor/translations/marker-section.js';
import { STREAMGRAPH_STYLE_DEFAULTS } from '@/domains/widgets/built-in-widgets/streamgraph/style-defaults';
import type { ChartStyleOptions, LineWidth, Markers, StreamgraphStyleOptions } from '@/types';

import { shouldHaveY2Axis } from '../../../helpers/data-options.js';
import type { StreamgraphChartDesignOptions } from '../types.js';

/**
 * Pure function to convert LineWidth to numeric value.
 *
 * @param lineWidth - Legacy line width preset (`thin`, `bold` or `thick`).
 * @returns The line width in pixels: 1 for `thin`, 3 for `bold`, 5 for `thick`.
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
 * @param markers - Public markers style options.
 * @returns The internal marker settings; a `filled` fill maps to `full`, anything else to
 *   `hollow`, and any size other than `small` maps to `large`.
 */
const convertMarkersToInternal = (markers: Markers): Marker => ({
  enabled: markers.enabled,
  fill: markers.fill === 'filled' ? 'full' : 'hollow',
  size: markers.size === 'small' ? 'small' : 'large',
});

/**
 * Gets base cartesian design options.
 *
 * @param styleOptions - Streamgraph style options.
 * @param dataOptionsInternal - Internal data options; they decide whether a right (Y2) axis is
 *   needed.
 * @returns The generic cartesian design options (axes, legend, labels and so on) that the
 *   streamgraph transformers build on.
 */
const getBasicCartesianDesignOptions = (
  styleOptions: StreamgraphStyleOptions,
  dataOptionsInternal: CartesianChartDataOptionsInternal,
): Partial<StreamgraphChartDesignOptions> =>
  getCartesianChartStyle(styleOptions, shouldHaveY2Axis(dataOptionsInternal));

/**
 * Creates transformer to apply streamgraph-specific styles (width and markers).
 *
 * @param styleOptions - Streamgraph style options.
 * @returns A transformer that sets `seriesTitles` (shown by default), `line` (the new `line`
 *   options win over the legacy `lineWidth`, which defaults to `thin`) and `marker` (disabled by
 *   default).
 */
const withStreamgraphSpecificStyles =
  (styleOptions: StreamgraphStyleOptions) =>
  (options: Partial<StreamgraphChartDesignOptions>): Partial<StreamgraphChartDesignOptions> => ({
    ...options,
    seriesTitles: {
      enabled: styleOptions.seriesTitles?.enabled ?? true,
      textStyle: styleOptions.seriesTitles?.textStyle,
    },
    line: {
      width:
        styleOptions.line?.width ??
        convertLineWidthToNumber(styleOptions.lineWidth || { width: 'thin' }),
      dashStyle: styleOptions.line?.dashStyle,
      endCap: styleOptions.line?.endCap,
      shadow: styleOptions.line?.shadow,
    },
    marker: convertMarkersToInternal(
      styleOptions?.markers ?? { enabled: false, fill: 'filled', size: 'small' },
    ),
  });

/**
 * Creates transformer to apply design per series configuration.
 *
 * @param styleOptions - Streamgraph style options.
 * @param dataOptionsInternal - Internal data options whose value columns may carry their own
 *   series style.
 * @returns A transformer that sets `designPerSeries`, computed as for an area chart.
 */
const withDesignPerSeries =
  (styleOptions: StreamgraphStyleOptions, dataOptionsInternal: CartesianChartDataOptionsInternal) =>
  (options: Partial<StreamgraphChartDesignOptions>): Partial<StreamgraphChartDesignOptions> => {
    const designPerSeries = getDesignOptionsPerSeries(
      dataOptionsInternal,
      'area', // Use area for now, similar rendering
      styleOptions,
    );
    return {
      ...options,
      designPerSeries,
    };
  };

/**
 * Creates transformer to apply series labels defaults.
 *
 * @param styleOptions - Streamgraph style options.
 * @returns A transformer that sets `seriesLabels`: disabled, unrotated and black by default,
 *   with `showValue` following `enabled` unless set explicitly.
 */
const withSeriesLabelsDefaults =
  (styleOptions: StreamgraphStyleOptions) =>
  (options: Partial<StreamgraphChartDesignOptions>): Partial<StreamgraphChartDesignOptions> => {
    return {
      ...options,
      seriesLabels: {
        ...styleOptions.seriesLabels,
        enabled: styleOptions.seriesLabels?.enabled ?? false,
        rotation: styleOptions.seriesLabels?.rotation ?? 0,
        showValue:
          styleOptions.seriesLabels?.showValue ?? styleOptions.seriesLabels?.enabled ?? false,
        textStyle: {
          ...styleOptions.seriesLabels?.textStyle,
          color: styleOptions.seriesLabels?.textStyle?.color ?? '#000000',
        },
      },
    };
  };

/**
 * Translates StreamgraphStyleOptions to StreamgraphChartDesignOptions using functional composition.
 *
 * @param styleOptions - Streamgraph style options, already merged with the defaults.
 * @param dataOptionsInternal - Internal data options of the chart.
 * @returns The design options the streamgraph highcharts options builder reads.
 */
export function translateStreamgraphStyleOptionsToDesignOptions(
  styleOptions: StreamgraphStyleOptions,
  dataOptionsInternal: CartesianChartDataOptionsInternal,
): StreamgraphChartDesignOptions {
  const baseOptions = getBasicCartesianDesignOptions(styleOptions, dataOptionsInternal);

  return flow(
    withStreamgraphSpecificStyles(styleOptions),
    withDesignPerSeries(styleOptions, dataOptionsInternal),
    withSeriesLabelsDefaults(styleOptions),
  )(baseOptions) as StreamgraphChartDesignOptions;
}

/**
 * Type guard to check if chart style options are valid for streamgraph charts.
 *
 * It does not inspect the options: every style options object is accepted.
 *
 * @param _styleOptions - Chart style options to check.
 * @returns Always `true`.
 */
export function isStreamgraphStyleOptions(
  _styleOptions: ChartStyleOptions,
): _styleOptions is StreamgraphStyleOptions {
  return true;
}

/**
 * Gets the default style options of a streamgraph chart.
 *
 * @returns The common chart style defaults overridden by the streamgraph widget defaults; a new
 *   object on every call.
 */
export function getDefaultStreamgraphStyleOptions(): StreamgraphStyleOptions {
  const commonDefaults: StreamgraphStyleOptions =
    getDefaultStyleOptions() as StreamgraphStyleOptions;

  return merge(commonDefaults, cloneDeep(STREAMGRAPH_STYLE_DEFAULTS));
}
