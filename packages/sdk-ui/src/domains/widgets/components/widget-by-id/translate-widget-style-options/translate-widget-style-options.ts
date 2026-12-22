/* eslint-disable sonarjs/no-duplicate-string */
import isString from 'lodash-es/isString';

import { CALENDAR_HEATMAP_DEFAULTS } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/calendar-heatmap-chart/constants.js';
import type {
  FunnelDirection,
  FunnelSize,
  FunnelType,
} from '@/domains/visualizations/core/chart-options-processor/translations/funnel-plot-options.js';
import { LEGACY_DESIGN_TYPES } from '@/infra/themes/legacy-design-settings';
import { TranslatableError } from '@/infra/translation/translatable-error.js';
import type {
  AlignmentTypes,
  AreamapStyleOptions,
  AreamapType,
  AxisLabel,
  BaseAxisStyleOptions,
  BaseStyleOptions,
  BoxplotStyleOptions,
  CalendarDayOfWeek,
  CalendarHeatmapStyleOptions,
  CalendarHeatmapSubtype,
  CalendarHeatmapViewType,
  CartesianStyleOptions,
  ChartStyleOptions,
  DashStyle,
  FunnelStyleOptions,
  GaugeIndicatorStyleOptions,
  IndicatorStyleOptions,
  KpiStyleOptions,
  LegendPosition,
  LineStyleOptions,
  LineWidth,
  Markers,
  NumericBarIndicatorStyleOptions,
  NumericSimpleIndicatorStyleOptions,
  PieStyleOptions,
  PivotTableStyleOptions,
  PolarStyleOptions,
  RadiusSizes,
  SankeyStyleOptions,
  ScattermapStyleOptions,
  ScatterStyleOptions,
  ShadowsTypes,
  SpaceSizes,
  StackableStyleOptions,
  SunburstStyleOptions,
  TabberButtonsWidgetStyleOptions,
  TableStyleOptions,
  TextWidgetStyleOptions,
  TreemapStyleOptions,
  WidgetStyleOptions,
} from '@/types.js';

import type {
  AxisStyle,
  BoxplotWidgetStyle,
  CalendarHeatmapWidgetStyle,
  CartesianWidgetStyle,
  FunnelWidgetStyle,
  FusionWidgetType,
  IndicatorWidgetStyle,
  KpiWidgetStyle,
  Panel,
  PieWidgetStyle,
  PivotWidgetStyle,
  PolarWidgetStyle,
  SankeyWidgetStyle,
  ScattermapWidgetStyle,
  ScatterWidgetStyle,
  SunburstWidgetStyle,
  TabberWidgetDtoStyle,
  TableWidgetStyle,
  TextWidgetDtoStyle,
  TreemapWidgetStyle,
  WidgetDesign,
  WidgetDto,
  WidgetStyle,
  WidgetSubtype,
} from '../types.js';
import { isValidScrollerLocation, WidgetDashboardFilterMode } from '../types.js';
import { getChartSubtype, getEnabledPanelItems } from '../utils.js';
import {
  buildFunnelSeriesLabelsFromFusionLabels,
  buildPieSeriesLabelsFromFusionLabels,
  type CategoricalFusionLabels,
} from './categorical-labels-style.js';
import { extractNarrativeWidgetStyleOptions } from './narrative-widget-style.js';
import {
  extractSeriesLabelAffixFromFusion,
  extractSeriesLabelTextStyleFromFusion,
  toPublicSeriesLabelAffixFields,
} from './series-label-affix-style.js';
import { extractTabberButtonsWidgetStyleOptions } from './tabber.js';

/**
 * Helper function to extract axis style options from WidgetDto.
 *
 * Keeps `min` and `max` only when they are numbers (Fusion may store other values there), and
 * copies `title` and `labels.enabled` only when the DTO has them.
 *
 * @param widgetAxisStyleOptions - Fusion style of one axis, if any.
 * @returns The CSDK options for that axis; every field is `undefined` when the axis is missing.
 */
function extractAxisStyleOptions(widgetAxisStyleOptions?: AxisStyle): AxisLabel {
  const {
    min,
    max,
    enabled,
    gridLines,
    intervalJumps,
    isIntervalEnabled,
    labels,
    logarithmic,
    title,
  } = widgetAxisStyleOptions || {};

  return {
    enabled,
    gridLines,
    intervalJumps,
    isIntervalEnabled,
    // any non-number value of 'min/max' options should be removed
    min: typeof min === 'number' ? min : undefined,
    max: typeof max === 'number' ? max : undefined,
    logarithmic,
    ...(title && { title: { enabled: title.enabled, text: title.text } }),
    ...(labels && { labels: { enabled: labels.enabled } }),
  };
}

type AxisStyleOptions = Pick<BaseAxisStyleOptions, 'xAxis' | 'yAxis' | 'y2Axis'>;

/**
 * Helper function to extract cartesian chart axis options from WidgetDto.
 *
 * With two x-axis panel items, Fusion `title` (top axis) and `x2Title` (bottom axis) are swapped
 * to match the CSDK meaning. A title the style leaves without text falls back to the JAQL title
 * of the related panel item: the last x-axis item for `title`, the first for `x2Title`, and the
 * value item for `yAxis` / `y2Axis` when exactly one value sits on that axis.
 *
 * @param widgetType - Fusion widget type; line and area charts read the `x-axis` panel, the
 * other cartesian types read `categories`.
 * @param widgetStyle - Fusion cartesian widget style.
 * @param panels - Widget metadata panels, used for the axis title fallbacks.
 * @returns The `xAxis`, `yAxis` and `y2Axis` style options.
 */
function extractCartesianChartAxisOptions(
  widgetType: FusionWidgetType,
  widgetStyle: CartesianWidgetStyle,
  panels: Panel[],
): AxisStyleOptions {
  const axisOptions: AxisStyleOptions = {
    xAxis: extractAxisStyleOptions(widgetStyle.xAxis),
    yAxis: extractAxisStyleOptions(widgetStyle.yAxis),
    y2Axis: extractAxisStyleOptions(widgetStyle.y2Axis),
  };
  const widgetTypesWithXAxis: FusionWidgetType[] = ['chart/line', 'chart/area'];
  const xAxesRelatedPanelName = widgetTypesWithXAxis.includes(widgetType) ? 'x-axis' : 'categories';
  const xAxesRelatedPanelItems = getEnabledPanelItems(panels, xAxesRelatedPanelName);
  const yAxesRelatedPanelItems = getEnabledPanelItems(panels, 'values');
  const hasX2Axis = xAxesRelatedPanelItems.length === 2;

  if (hasX2Axis) {
    const { title, x2Title } = widgetStyle.xAxis;
    // Notes: Swap 'title' and 'x2Title' options since, in the current widget model, 'title' represents the top axis
    // while 'x2Title' represents the bottom axis, which contradicts our interface.
    axisOptions.xAxis = {
      ...axisOptions.xAxis,
      title: {
        enabled: x2Title?.enabled ?? false,
        text: x2Title?.text,
      },
      x2Title: {
        enabled: title?.enabled ?? false,
        text: title?.text,
      },
    };
  }

  const hasXAxisTitleText = isString(axisOptions.xAxis?.title?.text);
  const xAxisRelatedPanelItem = xAxesRelatedPanelItems[xAxesRelatedPanelItems.length - 1];
  if (!hasXAxisTitleText && xAxisRelatedPanelItem) {
    axisOptions.xAxis = {
      ...axisOptions.xAxis,
      title: {
        ...axisOptions.xAxis?.title,
        enabled: axisOptions.xAxis?.title?.enabled ?? false,
        text: xAxisRelatedPanelItem.jaql.title,
      },
    };
  }

  const hasX2AxisTitleText = isString(axisOptions.xAxis?.x2Title?.text);
  const x2AxisRelatedPanelItem = xAxesRelatedPanelItems[0];
  if (!hasX2AxisTitleText && hasX2Axis) {
    axisOptions.xAxis = {
      ...axisOptions.xAxis,
      x2Title: {
        ...axisOptions.xAxis?.x2Title,
        enabled: axisOptions.xAxis?.x2Title?.enabled ?? false,
        text: x2AxisRelatedPanelItem.jaql.title,
      },
    };
  }
  const hasYAxisTitleText = isString(axisOptions.yAxis?.title?.text);
  const yAxisRelatedPanelItems = yAxesRelatedPanelItems.filter((item) => !item.y2);
  if (!hasYAxisTitleText && yAxisRelatedPanelItems.length === 1) {
    axisOptions.yAxis = {
      ...axisOptions.yAxis,
      title: {
        ...axisOptions.yAxis?.title,
        enabled: axisOptions.yAxis?.title?.enabled ?? false,
        text: yAxisRelatedPanelItems[0].jaql.title,
      },
    };
  }

  const hasY2AxisTitleText = isString(axisOptions.y2Axis?.title?.text);
  const y2AxisRelatedPanelItems = yAxesRelatedPanelItems.filter((item) => item.y2);
  if (!hasY2AxisTitleText && y2AxisRelatedPanelItems.length === 1) {
    axisOptions.y2Axis = {
      ...axisOptions.y2Axis,
      title: {
        ...axisOptions.y2Axis?.title,
        enabled: axisOptions.y2Axis?.title?.enabled ?? false,
        text: y2AxisRelatedPanelItems[0].jaql.title,
      },
    };
  }

  return axisOptions;
}

/**
 * Helper function to extract polar chart axis options from WidgetDto.
 *
 * The x-axis title falls back to the JAQL title of the first `categories` panel item; the y-axis
 * title is always disabled.
 *
 * @param widgetStyle - Fusion polar widget style (its `categories` and `axis` styles).
 * @param panels - Widget metadata panels, used for the x-axis title fallback.
 * @returns The `xAxis` and `yAxis` style options.
 */
function extractPolarChartAxisOptions(
  widgetStyle: PolarWidgetStyle,
  panels: Panel[],
): AxisStyleOptions {
  const axisOptions: AxisStyleOptions = {
    xAxis: extractAxisStyleOptions(widgetStyle.categories),
    yAxis: extractAxisStyleOptions(widgetStyle.axis),
  };
  const xAxisRelatedPanelItem = getEnabledPanelItems(panels, 'categories')[0];

  const hasXAxisTitleText = isString(axisOptions.xAxis?.title?.text);
  if (!hasXAxisTitleText && xAxisRelatedPanelItem) {
    axisOptions.xAxis = {
      ...axisOptions.xAxis,
      title: {
        ...axisOptions.xAxis?.title,
        enabled: axisOptions.xAxis?.title?.enabled ?? false,
        text: xAxisRelatedPanelItem.jaql.title,
      },
    };
  }

  axisOptions.yAxis = {
    ...axisOptions.yAxis,
    title: {
      enabled: false,
    },
  };

  return axisOptions;
}

function extractScatterChartAxisOptions(
  widgetStyle: ScatterWidgetStyle,
  panels: Panel[],
): AxisStyleOptions {
  const axisOptions: AxisStyleOptions = {
    xAxis: extractAxisStyleOptions(widgetStyle.xAxis),
    yAxis: extractAxisStyleOptions(widgetStyle.yAxis),
  };
  const xAxisRelatedPanelItem = getEnabledPanelItems(panels, 'x-axis')[0];
  const yAxisRelatedPanelItems = getEnabledPanelItems(panels, 'y-axis')[0];

  const hasXAxisTitleText = isString(axisOptions.xAxis?.title?.text);
  if (!hasXAxisTitleText && xAxisRelatedPanelItem) {
    axisOptions.xAxis = {
      ...axisOptions.xAxis,
      title: {
        ...axisOptions.xAxis?.title,
        enabled: axisOptions.xAxis?.title?.enabled ?? false,
        text: xAxisRelatedPanelItem.jaql.title,
      },
    };
  }

  const hasYAxisTitleText = isString(axisOptions.yAxis?.title?.text);
  if (!hasYAxisTitleText && yAxisRelatedPanelItems) {
    axisOptions.yAxis = {
      ...axisOptions.yAxis,
      title: {
        ...axisOptions.yAxis?.title,
        enabled: axisOptions.yAxis?.title?.enabled ?? false,
        text: yAxisRelatedPanelItems.jaql.title,
      },
    };
  }

  return axisOptions;
}

/**
 * Helper function to extract boxplot chart axis options from WidgetDto.
 *
 * An axis title the style leaves without text falls back to the JAQL title of the first
 * `category` (x-axis) or `value` (y-axis) panel item.
 *
 * @param widgetStyle - Fusion boxplot widget style.
 * @param panels - Widget metadata panels, used for the axis title fallbacks.
 * @returns The `xAxis` and `yAxis` style options.
 */
function extractBoxplotChartAxisOptions(
  widgetStyle: BoxplotWidgetStyle,
  panels: Panel[],
): AxisStyleOptions {
  const axisOptions: AxisStyleOptions = {
    xAxis: extractAxisStyleOptions(widgetStyle.xAxis),
    yAxis: extractAxisStyleOptions(widgetStyle.yAxis),
  };
  const xAxisRelatedPanelItem = getEnabledPanelItems(panels, 'category')[0];
  const yAxisRelatedPanelItem = getEnabledPanelItems(panels, 'value')[0];

  const hasXAxisTitleText = isString(axisOptions.xAxis?.title?.text);
  if (!hasXAxisTitleText && xAxisRelatedPanelItem) {
    axisOptions.xAxis = {
      ...axisOptions.xAxis,
      title: {
        ...axisOptions.xAxis?.title,
        enabled: axisOptions.xAxis?.title?.enabled ?? false,
        text: xAxisRelatedPanelItem.jaql.title,
      },
    };
  }

  const hasYAxisTitleText = isString(axisOptions.yAxis?.title?.text);
  if (!hasYAxisTitleText && yAxisRelatedPanelItem) {
    axisOptions.yAxis = {
      ...axisOptions.yAxis,
      title: {
        ...axisOptions.yAxis?.title,
        enabled: axisOptions.yAxis?.title?.enabled ?? false,
        text: yAxisRelatedPanelItem.jaql.title,
      },
    };
  }

  return axisOptions;
}

/**
 * Resolves effective value-label rotation from Fusion DTO.
 * Reads customRotation (Fusion design panel) or preset rotation token.
 *
 * @param seriesLabels - Fusion `style.seriesLabels`, if any.
 * @returns Rotation in degrees: `customRotation` when set, else the preset `rotation`, else `0`.
 */
function getFusionSeriesLabelsRotation(
  seriesLabels?: CartesianWidgetStyle['seriesLabels'],
): number {
  const customRotation = seriesLabels?.customRotation;
  if (customRotation != null) {
    return customRotation;
  }
  return seriesLabels?.rotation ?? 0;
}

/**
 * Helper function to extract values (series labels) chart labels options from WidgetDto.
 *
 * On stacked subtypes the value is shown only when the Fusion `relative` label type is on, and on
 * 100% stacked subtypes only when `count` is on; percentages are shown on 100% stacked subtypes
 * only.
 *
 * @param widgetSubtype - Fusion widget subtype, which decides the stacking rules above.
 * @param widgetStyle - Fusion widget style holding `seriesLabels`.
 * @returns `seriesLabels`, plus `totalLabels` when Fusion total labels are enabled.
 */
function extractValueLabelsOptions(
  widgetSubtype: WidgetSubtype,
  widgetStyle: CartesianWidgetStyle | PolarWidgetStyle | ScatterWidgetStyle | BoxplotWidgetStyle,
) {
  const showTotals =
    widgetStyle.seriesLabels?.enabled && widgetStyle.seriesLabels?.labels?.types?.totals;
  const isStacked =
    widgetSubtype === 'area/stacked' ||
    widgetSubtype === 'area/stackedspline' ||
    widgetSubtype === 'column/stackedcolumn' ||
    widgetSubtype === 'bar/stacked';
  const isStacked100 =
    widgetSubtype === 'area/stacked100' ||
    widgetSubtype === 'area/stackedspline100' ||
    widgetSubtype === 'column/stackedcolumn100' ||
    widgetSubtype === 'bar/stacked100';
  let showValue = widgetStyle.seriesLabels?.enabled ?? false;
  if (isStacked || isStacked100) {
    showValue = !!(
      (isStacked && widgetStyle.seriesLabels?.labels?.types?.relative) ||
      (isStacked100 && widgetStyle.seriesLabels?.labels?.types?.count)
    );
  }
  const textStyle = extractSeriesLabelTextStyleFromFusion(widgetStyle.seriesLabels ?? {});

  return {
    ...(showTotals && {
      totalLabels: {
        enabled: showTotals,
        rotation: getFusionSeriesLabelsRotation(widgetStyle.seriesLabels),
      },
    }),
    seriesLabels: {
      enabled: widgetStyle.seriesLabels?.enabled ?? false,
      rotation: getFusionSeriesLabelsRotation(widgetStyle.seriesLabels),
      showValue: showValue,
      showPercentage: !!(isStacked100 && widgetStyle.seriesLabels?.labels?.types?.percentage),
      ...(textStyle != null ? { textStyle } : {}),
      ...toPublicSeriesLabelAffixFields(
        extractSeriesLabelAffixFromFusion(widgetStyle.seriesLabels ?? {}),
      ),
    },
  };
}

/**
 * Helper function to extract chart subtype.
 *
 * @param widgetSubtype - Fusion widget subtype.
 * @returns `subtype` set to the matching CSDK chart subtype, or an empty object when the Fusion
 * subtype has no CSDK match.
 */
function extractChartSubtype(widgetSubtype: WidgetSubtype): { subtype?: string } {
  const chartSubtype = getChartSubtype(widgetSubtype);
  return chartSubtype ? { subtype: chartSubtype } : {};
}

/**
 * Helper function to extract navigator options with scroller location from WidgetDto.
 *
 * @param widgetStyle - Fusion widget style; only styles with a `navigator` field yield options.
 * @param widgetOptions - Widget DTO options, read for the saved `previousScrollerLocation`.
 * @returns `navigator` with its `enabled` flag and, when valid, the saved scroller location; an
 * empty object when the style has no navigator.
 */
function extractNavigatorOptions(
  widgetStyle: WidgetStyle,
  widgetOptions?: WidgetDto['options'],
): Pick<BaseAxisStyleOptions, 'navigator'> {
  if ('navigator' in widgetStyle) {
    const navigator: CartesianStyleOptions['navigator'] = {
      enabled: widgetStyle.navigator.enabled,
    };
    const scrollerLocation = widgetOptions?.previousScrollerLocation;
    if (scrollerLocation && isValidScrollerLocation(scrollerLocation)) {
      navigator.scrollerLocation = scrollerLocation;
    }

    return { navigator };
  }

  return {};
}

/**
 * Helper function to extract legend options from WidgetDto.
 *
 * @param widgetStyle - Fusion widget style.
 * @returns `legend` with `enabled`, `position` and, when Fusion sets any, the item text style; an
 * empty object when the style has no legend.
 */
function extractLegendOptions(widgetStyle: WidgetStyle): Pick<BaseStyleOptions, 'legend'> {
  if ('legend' in widgetStyle && widgetStyle.legend) {
    const { enabled, position, color, fontSize, fontStyle } = widgetStyle.legend;
    const textStyle = extractSeriesLabelTextStyleFromFusion({ color, fontSize, fontStyle });

    return {
      legend: {
        enabled,
        position: position as LegendPosition,
        ...(textStyle != null ? { items: { textStyle } } : {}),
      },
    };
  }

  return {};
}

/**
 * Helper function to extract data limits options from WidgetDto.
 *
 * @param widgetStyle - Fusion widget style.
 * @returns `dataLimits` with the series and categories capacities, or an empty object when the
 * style has none.
 */
function extractDataLimitsOptions(
  widgetStyle: WidgetStyle,
): Pick<CartesianStyleOptions, 'dataLimits'> {
  if ('dataLimits' in widgetStyle && widgetStyle.dataLimits) {
    const { seriesCapacity, categoriesCapacity } = widgetStyle.dataLimits;
    return {
      dataLimits: {
        seriesCapacity,
        categoriesCapacity,
      },
    };
  }

  return {};
}

const LINE_WIDTH_PRESETS: readonly string[] = [
  'thin',
  'bold',
  'thick',
] satisfies LineWidth['width'][];

function isLineWidthPreset(value: string): value is LineWidth['width'] {
  return LINE_WIDTH_PRESETS.includes(value);
}

/**
 * Helper function to extract line width options from WidgetDto.
 *
 * @param widgetStyle - Fusion cartesian widget style.
 * @returns `lineWidth` with the Fusion width preset (`'thin'` when the Fusion width is not one of
 * the presets), or an empty object when the style has no `lineWidth`.
 */
function extractLineWidthOptions(
  widgetStyle: CartesianWidgetStyle,
): Pick<LineStyleOptions, 'lineWidth'> {
  if (widgetStyle.lineWidth) {
    const { width } = widgetStyle.lineWidth;
    // Intentionally normalize an unknown width to 'thin' (1px). Passed through as is, line and area
    // charts would draw it at the Highcharts default (2px).
    return { lineWidth: { width: isLineWidthPreset(width) ? width : 'thin' } };
  }

  return {};
}

/**
 * Helper function to extract custom line width (px) from WidgetDto.
 * Reads CSDK-shaped `style.line.width` or Fusion `style.lineWidth.customWidth`.
 *
 * @param widgetStyle - Fusion cartesian widget style.
 * @returns `line.width` in pixels, taken from the first source holding a positive width, or an
 * empty object when neither does.
 */
function extractLineCustomWidthOptions(
  widgetStyle: CartesianWidgetStyle,
): Pick<LineStyleOptions, 'line'> {
  const widthFromLine = widgetStyle.line?.width;
  if (typeof widthFromLine === 'number' && widthFromLine > 0) {
    return { line: { width: widthFromLine } };
  }

  const customWidth = widgetStyle.lineWidth?.customWidth;
  if (customWidth != null && customWidth > 0) {
    return { line: { width: customWidth } };
  }

  return {};
}

/**
 * Merges CSDK/Fusion line stroke options (dashStyle + custom width) into styleOptions.line.
 *
 * @param widgetStyle - Fusion cartesian widget style.
 * @returns `line` with whichever of `dashStyle` and `width` were found, or an empty object when
 * neither was.
 */
function extractLineOptions(widgetStyle: CartesianWidgetStyle): Pick<LineStyleOptions, 'line'> {
  const line = {
    ...extractLineDashOptions(widgetStyle).line,
    ...extractLineCustomWidthOptions(widgetStyle).line,
  };

  return Object.keys(line).length > 0 ? { line } : {};
}

const FUSION_LINE_TYPE_TO_DASH_STYLE: Record<string, DashStyle> = {
  solid: 'Solid',
  dashed: 'ShortDash',
  dotted: 'ShortDot',
  shortDash: 'ShortDash',
  shortDot: 'ShortDot',
  shortDashDot: 'ShortDashDot',
  shortDashDotDot: 'ShortDashDotDot',
  dot: 'Dot',
  dash: 'Dash',
  longDash: 'LongDash',
  dashDot: 'DashDot',
  longDashDot: 'LongDashDot',
  longDashDotDot: 'LongDashDotDot',
};

const VALID_DASH_STYLES: ReadonlySet<string> = new Set(
  Object.values(FUSION_LINE_TYPE_TO_DASH_STYLE),
);

function isDashStyle(value: string): value is DashStyle {
  return VALID_DASH_STYLES.has(value);
}

/**
 * Helper function to extract line dash options from WidgetDto.
 * Reads CSDK-shaped `style.line.dashStyle` or Fusion `style.lineStyle.lineType`.
 *
 * @param widgetStyle - Fusion cartesian widget style.
 * @returns `line.dashStyle`, or an empty object when neither source holds a known dash style.
 */
function extractLineDashOptions(widgetStyle: CartesianWidgetStyle): Pick<LineStyleOptions, 'line'> {
  const dashFromLine = widgetStyle.line?.dashStyle;
  if (dashFromLine && isDashStyle(dashFromLine)) {
    return { line: { dashStyle: dashFromLine } };
  }

  const lineType = widgetStyle.lineStyle?.lineType;
  if (lineType && lineType in FUSION_LINE_TYPE_TO_DASH_STYLE) {
    return { line: { dashStyle: FUSION_LINE_TYPE_TO_DASH_STYLE[lineType] } };
  }

  return {};
}

function isMarkerSize(value: number | string): value is NonNullable<Markers['size']> {
  return value === 'small' || value === 'large';
}

function isMarkerFill(value: string): value is NonNullable<Markers['fill']> {
  return value === 'filled' || value === 'hollow';
}

/**
 * Maps a Fusion marker size to the CSDK preset. The renderer draws any size other than `'small'`
 * as large, so an unknown defined size becomes `'large'`; an undefined size stays undefined.
 *
 * @param size - Fusion `markers.size`, if any.
 * @returns The CSDK marker size, or `undefined` when the Fusion style has none.
 */
function toMarkerSize(size: number | string | undefined): Markers['size'] {
  if (size === undefined) return undefined;
  return isMarkerSize(size) ? size : 'large';
}

/**
 * Maps a Fusion marker fill to the CSDK preset. The renderer draws any fill other than `'filled'`
 * as hollow, so an unknown defined fill becomes `'hollow'`; an undefined fill stays undefined.
 *
 * @param fill - Fusion `markers.fill`, if any.
 * @returns The CSDK marker fill, or `undefined` when the Fusion style has none.
 */
function toMarkerFill(fill: string | undefined): Markers['fill'] {
  if (fill === undefined) return undefined;
  return isMarkerFill(fill) ? fill : 'hollow';
}

/**
 * Helper function to extract markers options from WidgetDto.
 *
 * @param widgetStyle - Fusion cartesian widget style.
 * @returns `markers` with `enabled`, `size` and `fill` (an unknown size becomes `'large'`, an
 * unknown fill `'hollow'`), or an empty object when the style has no markers.
 */
function extractMarkersOptions(
  widgetStyle: CartesianWidgetStyle,
): Pick<BaseAxisStyleOptions, 'markers'> {
  if (widgetStyle.markers) {
    const { enabled, size, fill } = widgetStyle.markers;
    return {
      markers: {
        enabled,
        size: toMarkerSize(size),
        fill: toMarkerFill(fill),
      },
    };
  }

  return {};
}

function extractCategoricalLabelsOptions<TSeriesLabels>(
  widgetStyle: { labels?: CategoricalFusionLabels },
  buildSeriesLabels: (labels: CategoricalFusionLabels) => TSeriesLabels,
) {
  if (!widgetStyle.labels) {
    return {};
  }

  const labels = widgetStyle.labels;
  const { enabled, categories, percent, decimals, value } = labels;

  return {
    labels: {
      enabled,
      categories,
      percent,
      decimals,
      value,
    },
    seriesLabels: buildSeriesLabels(labels),
  };
}

const extractPieLabelsOptions = (
  widgetStyle: PieWidgetStyle,
): Pick<PieStyleOptions, 'labels' | 'seriesLabels'> =>
  extractCategoricalLabelsOptions(widgetStyle, buildPieSeriesLabelsFromFusionLabels);

const extractFunnelLabelsOptions = (
  widgetStyle: FunnelWidgetStyle,
): Pick<FunnelStyleOptions, 'labels' | 'seriesLabels'> =>
  extractCategoricalLabelsOptions(widgetStyle, buildFunnelSeriesLabelsFromFusionLabels);

/**
 * Common function to extract base cartesian chart style options (without navigator).
 *
 * @param widgetType - Fusion widget type, which picks the x-axis panel.
 * @param widgetSubtype - Fusion widget subtype, which sets the chart subtype and value labels.
 * @param widgetStyle - Fusion cartesian widget style.
 * @param panels - Widget metadata panels, used for the axis title fallbacks.
 * @returns Subtype, legend, axis, value label and data limit style options.
 */
function extractBaseCartesianStyleOptions(
  widgetType: FusionWidgetType,
  widgetSubtype: WidgetSubtype,
  widgetStyle: CartesianWidgetStyle,
  panels: Panel[],
): CartesianStyleOptions {
  return {
    ...(extractChartSubtype(widgetSubtype) as StackableStyleOptions),
    ...extractLegendOptions(widgetStyle),
    ...extractCartesianChartAxisOptions(widgetType, widgetStyle, panels),
    ...extractValueLabelsOptions(widgetSubtype, widgetStyle),
    ...extractDataLimitsOptions(widgetStyle),
  };
}

/**
 * Extract style options for line charts.
 *
 * @param widget - Fusion line chart widget DTO.
 * @returns Line chart style options, including navigator, line width, line and marker options.
 */
function extractLineChartStyleOptions(widget: WidgetDto): CartesianStyleOptions {
  const widgetSubtype = widget.subtype as WidgetSubtype;
  const widgetStyle = widget.style as CartesianWidgetStyle;

  return {
    ...extractBaseCartesianStyleOptions(
      'chart/line',
      widgetSubtype,
      widgetStyle,
      widget.metadata.panels,
    ),
    ...extractNavigatorOptions(widgetStyle, widget.options),
    // Line-specific properties:
    ...extractLineWidthOptions(widgetStyle),
    ...extractLineOptions(widgetStyle),
    ...extractMarkersOptions(widgetStyle),
  };
}

/**
 * Extract style options for area charts.
 *
 * @param widget - Fusion area chart widget DTO.
 * @returns Area chart style options, including navigator, line width, line and marker options.
 */
function extractAreaChartStyleOptions(widget: WidgetDto): CartesianStyleOptions {
  const widgetSubtype = widget.subtype as WidgetSubtype;
  const widgetStyle = widget.style as CartesianWidgetStyle;

  return {
    ...extractBaseCartesianStyleOptions(
      'chart/area',
      widgetSubtype,
      widgetStyle,
      widget.metadata.panels,
    ),
    ...extractNavigatorOptions(widgetStyle, widget.options),
    // Area-specific properties:
    ...extractLineWidthOptions(widgetStyle),
    ...extractLineOptions(widgetStyle),
    ...extractMarkersOptions(widgetStyle),
  };
}

/**
 * Extract style options for bar charts.
 *
 * @param widget - Fusion bar chart widget DTO.
 * @returns Bar chart style options, including navigator options.
 */
function extractBarChartStyleOptions(widget: WidgetDto): CartesianStyleOptions {
  const widgetSubtype = widget.subtype as WidgetSubtype;
  const widgetStyle = widget.style as CartesianWidgetStyle;

  return {
    ...extractBaseCartesianStyleOptions(
      'chart/bar',
      widgetSubtype,
      widgetStyle,
      widget.metadata.panels,
    ),
    ...extractNavigatorOptions(widgetStyle, widget.options),
  };
}

/**
 * Extract style options for column charts.
 *
 * @param widget - Fusion column chart widget DTO.
 * @returns Column chart style options, including navigator options.
 */
function extractColumnChartStyleOptions(widget: WidgetDto): CartesianStyleOptions {
  const widgetSubtype = widget.subtype as WidgetSubtype;
  const widgetStyle = widget.style as CartesianWidgetStyle;

  return {
    ...extractBaseCartesianStyleOptions(
      'chart/column',
      widgetSubtype,
      widgetStyle,
      widget.metadata.panels,
    ),
    ...extractNavigatorOptions(widgetStyle, widget.options),
  };
}

function extractPolarChartStyleOptions(
  widgetSubtype: WidgetSubtype,
  widgetStyle: PolarWidgetStyle,
  panels: Panel[],
): PolarStyleOptions {
  return {
    ...(extractChartSubtype(widgetSubtype) as PolarStyleOptions),
    ...extractLegendOptions(widgetStyle),
    ...extractPolarChartAxisOptions(widgetStyle, panels),
    ...extractDataLimitsOptions(widgetStyle),
    ...extractValueLabelsOptions(widgetSubtype, widgetStyle),
  };
}

/**
 * Helper function to extract scatter chart style options from WidgetDto.
 *
 * @param widgetSubtype - Fusion widget subtype.
 * @param widgetStyle - Fusion scatter widget style.
 * @param panels - Widget metadata panels, used for the axis title fallbacks.
 * @returns Scatter chart style options; `markerSize` is set only when the style has one.
 */
function extractScatterChartStyleOptions(
  widgetSubtype: WidgetSubtype,
  widgetStyle: ScatterWidgetStyle,
  panels: Panel[],
): ScatterStyleOptions {
  return {
    ...(extractChartSubtype(widgetSubtype) as ScatterStyleOptions),
    ...extractLegendOptions(widgetStyle),
    ...extractScatterChartAxisOptions(widgetStyle, panels),
    ...extractDataLimitsOptions(widgetStyle),
    ...extractValueLabelsOptions(widgetSubtype, widgetStyle),
    // Extract scatter-specific properties
    ...(widgetStyle.markerSize && {
      markerSize: {
        scatterDefaultSize: widgetStyle.markerSize.defaultSize,
        scatterBubbleMinSize: widgetStyle.markerSize.min,
        scatterBubbleMaxSize: widgetStyle.markerSize.max,
      },
    }),
  };
}

/**
 * Helper function to extract table chart style options from WidgetDto.
 *
 * @param widgetStyle - Fusion table widget style.
 * @returns Table style options; `isAutoHeight` is `true` unless Fusion explicitly turns it off.
 */
export function extractTableChartStyleOptions(widgetStyle: TableWidgetStyle): TableStyleOptions {
  return {
    rowsPerPage: widgetStyle.pageSize,
    // Fusion treats a missing `automaticHeight` as enabled, so a dashboard loaded from a Fusion
    // instance renders with auto height unless it explicitly opts out. This deliberately differs
    // from the pivot translator, which passes the raw value through and defaults to `false`.
    isAutoHeight: widgetStyle.automaticHeight ?? true,
    header: {
      color: {
        enabled: widgetStyle['colors/headers'],
      },
      wordWrap: widgetStyle['wordwrap/headers'],
    },
    rows: {
      alternatingColor: {
        enabled: widgetStyle['colors/rows'],
      },
      wordWrap: widgetStyle['wordwrap/rows'],
    },
    columns: {
      alternatingColor: {
        enabled: widgetStyle['colors/columns'],
      },
      width: widgetStyle['width/content']
        ? 'content'
        : widgetStyle['width/window']
        ? 'auto'
        : undefined,
    },
    ...withTableBorders(widgetStyle),
  };
}

/**
 * Maps the Fusion table borders mode (a radio group of `borders/*` keys) to table borders options.
 *
 * @param widgetStyle - Fusion table widget style.
 * @returns The `borders` style option, or an empty object when no mode is set, so the table keeps
 * its default borders.
 */
function withTableBorders(widgetStyle: TableWidgetStyle): Pick<TableStyleOptions, 'borders'> {
  if (widgetStyle['borders/grid']) {
    return { borders: { outer: false, rows: true, columns: true } };
  }
  if (widgetStyle['borders/rows']) {
    return { borders: { outer: true, rows: true, columns: false } };
  }
  if (widgetStyle['borders/columns']) {
    return { borders: { outer: true, rows: false, columns: true } };
  }
  if (widgetStyle['borders/all']) {
    return { borders: { outer: true, rows: true, columns: true } };
  }
  return {};
}

/**
 * Helper function to extract funnel chart style options from WidgetDto.
 *
 * @param widgetSubtype - Fusion widget subtype.
 * @param widgetStyle - Fusion funnel widget style.
 * @returns Funnel style options with subtype, legend, labels and the size, type and direction
 * presets.
 */
function extractFunnelChartStyleOptions(
  widgetSubtype: WidgetSubtype,
  widgetStyle: FunnelWidgetStyle,
): FunnelStyleOptions {
  return {
    ...(extractChartSubtype(widgetSubtype) as FunnelStyleOptions),
    ...extractLegendOptions(widgetStyle),
    ...extractFunnelLabelsOptions(widgetStyle),
    // Extract funnel-specific properties
    funnelSize: widgetStyle.size as FunnelSize,
    funnelType: widgetStyle.type as FunnelType,
    funnelDirection: widgetStyle.direction as FunnelDirection,
  };
}

function extractPieChartStyleOptions(
  widgetSubtype: WidgetSubtype,
  widgetStyle: PieWidgetStyle,
): PieStyleOptions {
  // Extract pie-specific style options without spreading all widget properties
  const chartSubtype = extractChartSubtype(widgetSubtype) as PieStyleOptions;
  return {
    // Add subtype if available and it's a pie subtype
    ...(chartSubtype.subtype &&
      ['pie/classic', 'pie/donut', 'pie/ring'].includes(chartSubtype.subtype) &&
      chartSubtype),
    ...extractLegendOptions(widgetStyle),
    ...extractPieLabelsOptions(widgetStyle),
    ...extractDataLimitsOptions(widgetStyle),
    ...(widgetStyle.convolution && {
      convolution: {
        enabled: widgetStyle.convolution.enabled ?? false,
        independentSlicesCount: widgetStyle.convolution.independentSlicesCount,
        minimalIndependentSlicePercentage:
          widgetStyle.convolution.minimalIndependentSlicePercentage,
        selectedConvolutionType: widgetStyle.convolution.selectedConvolutionType,
      },
    }),
  };
}

/**
 * Builds the subtype-specific part of indicator style options from a Fusion indicator widget.
 *
 * A gauge gets skin `2` when the Fusion skin is `2`, else skin `1`. Any other indicator becomes
 * `indicator/numeric`: `numericBar` when the Fusion style subtype is `bar`, else `numericSimple`
 * with skin `'vertical'` when the Fusion skin is `'vertical'` or missing, else `'horizontal'` (Fusion's
 * `'1'` / `'2'` keep the value and the title on one row, but the horizontal layout fits the title
 * beside the value, which the old path did not).
 *
 * @param widgetSubtype - Fusion widget subtype, mapped to the CSDK indicator subtype.
 * @param widgetStyle - Fusion indicator widget style.
 * @returns Gauge, numeric bar or numeric simple indicator style options.
 */
export const getIndicatorTypeSpecificOptions = (
  widgetSubtype: WidgetSubtype,
  widgetStyle: IndicatorWidgetStyle,
):
  | GaugeIndicatorStyleOptions
  | NumericBarIndicatorStyleOptions
  | NumericSimpleIndicatorStyleOptions => {
  const chartSubtype = getChartSubtype(widgetSubtype);

  if (chartSubtype === 'indicator/gauge') {
    return {
      subtype: chartSubtype,
      // gauge rendering only distinguishes skin 2 from every other skin
      skin: +widgetStyle.skin === 2 ? 2 : 1,
    };
  } else {
    if (widgetStyle.subtype === 'bar') {
      return {
        subtype: 'indicator/numeric',
        numericSubtype: 'numericBar',
      };
    } else {
      return {
        subtype: 'indicator/numeric',
        numericSubtype: 'numericSimple',
        // Fusion numeric skins '1' / '2' have no CSDK equivalent, so they become 'horizontal': the value and
        // the title stay on one row, but the renderer's horizontal path differs slightly (the title width is
        // reduced by the value width, and the title is skipped when the value is truncated).
        // A missing skin falls back to 'vertical' as before.
        skin: !widgetStyle.skin || widgetStyle.skin === 'vertical' ? 'vertical' : 'horizontal',
      };
    }
  }
};

/**
 * Helper function to extract indicator chart style options from WidgetDto.
 *
 * @param widgetSubtype - Fusion widget subtype.
 * @param widgetStyle - Fusion indicator widget style.
 * @param panels - Widget metadata panels; the first `value` and `secondary` items give the
 * title and secondary title texts.
 * @returns Indicator style options with the subtype-specific options and the visibility and text
 * of the title, secondary title, ticks and labels.
 */
function extractIndicatorChartStyleOptions(
  widgetSubtype: WidgetSubtype,
  widgetStyle: IndicatorWidgetStyle,
  panels: Panel[],
): IndicatorStyleOptions {
  const indicatorTypeSpecificOptions = getIndicatorTypeSpecificOptions(widgetSubtype, widgetStyle);
  const title = getEnabledPanelItems(panels, 'value')[0]?.jaql.title;
  const secondaryTitle = getEnabledPanelItems(panels, 'secondary')[0]?.jaql.title;

  return {
    ...indicatorTypeSpecificOptions,
    indicatorComponents: {
      title: {
        shouldBeShown: widgetStyle.components?.title?.enabled || false,
        text: title,
      },
      secondaryTitle: {
        text: secondaryTitle || '',
      },
      ticks: {
        shouldBeShown: widgetStyle.components?.ticks?.enabled || false,
      },
      labels: {
        shouldBeShown: widgetStyle.components?.labels?.enabled || false,
      },
    },
  };
}

/**
 * Helper function to extract treemap chart style options from WidgetDto.
 *
 * @param widgetStyle - Fusion treemap widget style.
 * @returns Treemap style options; each of the three category level labels, and the value tooltip
 * mode, is on unless Fusion turns it off.
 */
function extractTreemapChartStyleOptions(widgetStyle: TreemapWidgetStyle): TreemapStyleOptions {
  return {
    labels: {
      category: [
        { enabled: widgetStyle['title/1'] ?? true },
        { enabled: widgetStyle['title/2'] ?? true },
        { enabled: widgetStyle['title/3'] ?? true },
      ],
    },
    tooltip: {
      mode: widgetStyle['tooltip/value'] ?? true ? 'value' : 'contribution',
    },
  };
}

/**
 * Helper function to extract sankey chart style options from WidgetDto.
 *
 * @param widgetStyle - Fusion sankey widget style.
 * @returns Sankey style options, copied field by field from the style.
 */
function extractSankeyChartStyleOptions(widgetStyle: SankeyWidgetStyle): SankeyStyleOptions {
  return {
    orientation: widgetStyle.orientation,
    nodeAlignment: widgetStyle.nodeAlignment,
    curveFactor: widgetStyle.curveFactor,
    linkOpacity: widgetStyle.linkOpacity,
    nodeWidth: widgetStyle.nodeWidth,
    nodePadding: widgetStyle.nodePadding,
    minLinkWidth: widgetStyle.minLinkWidth,
  };
}

/**
 * Extracts kpi chart style options from WidgetDto. Covers only the Design-tab-editable
 * subset of {@link KpiStyleOptions} — see {@link KpiWidgetStyle}.
 *
 * @param widgetStyle - Fusion DTO style for a `'kpi'` widget.
 * @returns The Design-tab-editable subset of KPI style options.
 */
function extractKpiChartStyleOptions(widgetStyle: KpiWidgetStyle): KpiStyleOptions {
  return {
    ...(widgetStyle.layout && { layout: widgetStyle.layout }),
    ...(widgetStyle.value && { value: widgetStyle.value }),
    ...(widgetStyle.title && { title: widgetStyle.title }),
    ...(widgetStyle.sparkline && { sparkline: widgetStyle.sparkline }),
    ...(widgetStyle.comparison && { comparison: widgetStyle.comparison }),
    ...(widgetStyle.card && { card: widgetStyle.card }),
  };
}

/**
 * Helper function to extract sunburst chart style options from WidgetDto.
 *
 * @param widgetStyle - Fusion sunburst widget style.
 * @returns Sunburst legend options and tooltip mode; the tooltip shows the value unless Fusion
 * turns it off.
 */
function extractSunburstChartStyleOptions(widgetStyle: SunburstWidgetStyle): SunburstStyleOptions {
  return {
    legend: {
      enabled: widgetStyle['legend/enabled'],
      position: widgetStyle['legend/position'],
    },
    tooltip: {
      mode: widgetStyle['tooltip/value'] ?? true ? 'value' : 'contribution',
    },
  };
}

/**
 * Helper function to extract boxplot chart style options from WidgetDto.
 *
 * @param widget - Fusion boxplot widget DTO.
 * @returns Boxplot style options, including navigator options.
 */
function extractBoxplotChartStyleOptions(widget: WidgetDto): BoxplotStyleOptions {
  const widgetSubtype = widget.subtype as WidgetSubtype;
  const widgetStyle = widget.style as BoxplotWidgetStyle;

  return {
    ...(extractChartSubtype(widgetSubtype) as BoxplotStyleOptions),
    ...extractLegendOptions(widgetStyle),
    ...extractBoxplotChartAxisOptions(widgetStyle, widget.metadata.panels),
    ...extractValueLabelsOptions(widgetSubtype, widgetStyle),
    ...extractDataLimitsOptions(widgetStyle),
    ...extractNavigatorOptions(widgetStyle, widget.options),
  };
}

/**
 * Helper function to extract scattermap chart style options from WidgetDto.
 *
 * @param widgetSubtype - Fusion widget subtype.
 * @param widgetStyle - Fusion scattermap widget style; `markers` and `markers.size` must be set.
 * @returns Scattermap style options with the marker fill and default, min and max sizes.
 */
function extractScattermapChartStyleOptions(
  widgetSubtype: WidgetSubtype,
  widgetStyle: ScattermapWidgetStyle,
): ScattermapStyleOptions {
  return {
    ...(extractChartSubtype(widgetSubtype) as ScattermapStyleOptions),
    // Extract scattermap-specific properties
    markers: {
      fill: widgetStyle.markers.fill,
      size: {
        defaultSize: widgetStyle.markers.size.defaultSize,
        minSize: widgetStyle.markers.size.min,
        maxSize: widgetStyle.markers.size.max,
      },
    },
  };
}

/**
 * Helper function to extract areamap chart style options from WidgetDto.
 *
 * @param widgetSubtype - Fusion widget subtype, `areamap/world` or `areamap/usa`.
 * @returns The `mapType` style option.
 * @throws {@link TranslatableError} When the subtype is not one of the two above.
 */
function extractAreamapChartStyleOptions(widgetSubtype: WidgetSubtype): AreamapStyleOptions {
  let mapType: AreamapType;
  switch (widgetSubtype) {
    case 'areamap/world':
      mapType = 'world';
      break;
    case 'areamap/usa':
      mapType = 'usa';
      break;
    default:
      throw new TranslatableError('errors.unsupportedWidgetType', { widgetSubtype });
  }
  return {
    mapType,
  };
}

/**
 * Helper function to extract calendar heatmap chart style options from WidgetDto.
 *
 * @param widgetStyle - Fusion calendar heatmap widget style.
 * @returns Calendar heatmap style options; anything Fusion does not set falls back to
 * `CALENDAR_HEATMAP_DEFAULTS`.
 */
function extractCalendarHeatmapChartStyleOptions(
  widgetStyle: CalendarHeatmapWidgetStyle,
): CalendarHeatmapStyleOptions {
  let viewType: CalendarHeatmapViewType = CALENDAR_HEATMAP_DEFAULTS.VIEW_TYPE;
  let subtype: CalendarHeatmapSubtype = CALENDAR_HEATMAP_DEFAULTS.SUBTYPE;

  if (widgetStyle['view/weekly']) {
    subtype = 'calendar-heatmap/continuous';
  }

  if (widgetStyle['domain/year']) {
    viewType = 'year';
  } else if (widgetStyle['domain/half-year']) {
    viewType = 'half-year';
  } else if (widgetStyle['domain/quarter']) {
    viewType = 'quarter';
  } else if (widgetStyle['domain/month']) {
    viewType = 'month';
  }

  let startOfWeek: CalendarDayOfWeek = CALENDAR_HEATMAP_DEFAULTS.START_OF_WEEK;

  if (widgetStyle['week/monday']) {
    startOfWeek = 'monday';
  } else if (widgetStyle['week/sunday']) {
    startOfWeek = 'sunday';
  }

  let startMonth: Date | undefined;
  if (widgetStyle.startMonth) {
    if (typeof widgetStyle.startMonth === 'object') {
      // Create date from object containing year and month values
      startMonth = new Date(widgetStyle.startMonth.year, widgetStyle.startMonth.month);
    } else {
      // Create date from date string
      startMonth = new Date(widgetStyle.startMonth);
    }
  }

  return {
    subtype,
    viewType,
    startOfWeek,
    cellLabels: {
      enabled: widgetStyle.dayNumberEnabled ?? CALENDAR_HEATMAP_DEFAULTS.SHOW_CELL_LABEL,
    },
    dayLabels: {
      enabled: widgetStyle.dayNameEnabled ?? CALENDAR_HEATMAP_DEFAULTS.SHOW_DAY_LABEL,
    },
    monthLabels: {
      enabled: CALENDAR_HEATMAP_DEFAULTS.SHOW_MONTH_LABEL,
    },
    weekends: {
      enabled: widgetStyle.grayoutEnabled ?? CALENDAR_HEATMAP_DEFAULTS.WEEKEND_ENABLED,
      days: widgetStyle.grayoutEnabled ? [...CALENDAR_HEATMAP_DEFAULTS.WEEKEND_DAYS] : [],
      cellColor: CALENDAR_HEATMAP_DEFAULTS.WEEKEND_CELL_COLOR,
      hideValues: true,
    },
    pagination: {
      enabled: CALENDAR_HEATMAP_DEFAULTS.SHOW_PAGINATION,
      startMonth,
    },
  };
}

/**
 * Helper function to extract pivot table chart style options from WidgetDto.
 *
 * The whole-widget styling (`style.pivotStyle.widget`) adds only the fields it sets, so a widget
 * without it gets the same options as before.
 *
 * @param widget - Fusion pivot widget DTO.
 * @returns Pivot table style options; `highlightClickableCells` is on only for a selector widget
 * in select dashboard filter mode.
 */
export function extractPivotTableStyleOptions(widget: WidgetDto): PivotTableStyleOptions {
  const widgetStyle = widget.style as PivotWidgetStyle;
  const wholeStyle = widgetStyle.pivotStyle?.widget;
  return {
    rowsPerPage: parseInt(`${widgetStyle.pageSize}`),
    isAutoHeight: widgetStyle.automaticHeight,
    rowHeight: widgetStyle.rowHeight,
    alternatingRowsColor: widgetStyle.colors?.rows,
    alternatingColumnsColor: widgetStyle.colors?.columns,
    headersColor: widgetStyle.colors?.headers,
    membersColor: widgetStyle.colors?.members,
    totalsColor: widgetStyle.colors?.totals,
    imageColumns: widget.options?.imageColumns,
    highlightClickableCells:
      widget.options?.selector &&
      widget.options?.dashboardFiltersMode === WidgetDashboardFilterMode.SELECT,
    ...(wholeStyle?.fontFamily !== undefined && { fontFamily: wholeStyle.fontFamily }),
    ...(wholeStyle?.fontSize !== undefined && { fontSize: wholeStyle.fontSize }),
    ...(wholeStyle?.textColor !== undefined && { textColor: wholeStyle.textColor }),
    ...(wholeStyle?.backgroundColor !== undefined && {
      tableBackgroundColor: wholeStyle.backgroundColor,
    }),
    ...(wholeStyle?.alternatingRowsColor !== undefined && {
      alternatingRowsFillColor: wholeStyle.alternatingRowsColor,
    }),
    ...(wholeStyle?.alternatingColumnsColor !== undefined && {
      alternatingColumnsFillColor: wholeStyle.alternatingColumnsColor,
    }),
  };
}

/**
 * Helper function to extract style options from WidgetDto.
 *
 * @param widgetType - Fusion widget type, which picks the translator.
 * @param widget - Fusion widget DTO.
 * @returns The CSDK style options for that widget type; an empty object for filter widgets,
 * whose props are built straight from the DTO elsewhere.
 * @throws {@link TranslatableError} When the widget type, or an area map subtype, is not
 * supported.
 */
export function extractStyleOptions<WType extends FusionWidgetType>(
  widgetType: WType,
  widget: WidgetDto,
):
  | ChartStyleOptions
  | TableStyleOptions
  | TextWidgetStyleOptions
  | TabberButtonsWidgetStyleOptions {
  const {
    subtype: widgetSubtype,
    style,
    metadata: { panels },
  } = widget as WidgetDto & { subtype: WidgetSubtype };
  switch (widgetType) {
    case 'chart/line':
      return extractLineChartStyleOptions(widget);
    case 'chart/area':
      return extractAreaChartStyleOptions(widget);
    case 'chart/bar':
      return extractBarChartStyleOptions(widget);
    case 'chart/column':
      return extractColumnChartStyleOptions(widget);
    case 'chart/polar':
      return extractPolarChartStyleOptions(widgetSubtype, style as PolarWidgetStyle, panels);
    case 'chart/scatter':
      return extractScatterChartStyleOptions(widgetSubtype, style as ScatterWidgetStyle, panels);
    case 'chart/funnel':
      return extractFunnelChartStyleOptions(widgetSubtype, style as FunnelWidgetStyle);
    case 'treemap':
      return extractTreemapChartStyleOptions(style as TreemapWidgetStyle);
    case 'sunburst':
      return extractSunburstChartStyleOptions(style as SunburstWidgetStyle);
    case 'sankey':
      return extractSankeyChartStyleOptions(style as SankeyWidgetStyle);
    case 'kpi':
      return extractKpiChartStyleOptions(style as KpiWidgetStyle);
    case 'chart/pie':
      return extractPieChartStyleOptions(widgetSubtype, style as PieWidgetStyle);
    case 'tablewidget':
    case 'tablewidgetagg':
      return extractTableChartStyleOptions(style as TableWidgetStyle);
    case 'pivot':
    case 'pivot2':
      return extractPivotTableStyleOptions(widget);
    case 'indicator':
      return extractIndicatorChartStyleOptions(
        widgetSubtype,
        style as IndicatorWidgetStyle,
        panels,
      );
    case 'chart/boxplot':
      return extractBoxplotChartStyleOptions(widget);
    case 'map/scatter':
      return extractScattermapChartStyleOptions(widgetSubtype, style as ScattermapWidgetStyle);
    case 'map/area':
      return extractAreamapChartStyleOptions(widgetSubtype);
    case 'heatmap':
      return extractCalendarHeatmapChartStyleOptions(style as CalendarHeatmapWidgetStyle);
    case 'richtexteditor':
      return (style as TextWidgetDtoStyle).content;
    case 'dashboardnarrative':
      // Container design is flattened separately by the pipeline; the widget's own key is its height.
      return extractNarrativeWidgetStyleOptions(
        style as { automaticHeight?: boolean },
      ) as ChartStyleOptions;
    case 'WidgetsTabber': // DTO type from Fusion (maps to 'tabber-buttons' in CSDK)
      return extractTabberButtonsWidgetStyleOptions(style as TabberWidgetDtoStyle);
    case 'filter':
      // Filter widgets extract all relevant data directly from the DTO in toFilterWidgetProps;
      // dataOptions/styleOptions produced here are unused.
      return {};
    default:
      throw new TranslatableError('errors.unsupportedWidgetType', { widgetType });
  }
}

/**
 * Flattens a Fusion widget design into CSDK widget container style options.
 *
 * Spacing, corner radius, shadow and title alignment are legacy Fusion tokens, mapped through
 * `LEGACY_DESIGN_TYPES`.
 *
 * @param widgetDesign - Fusion widget design.
 * @returns Background, spacing, corner radius, shadow, border and header style options.
 */
export const getFlattenWidgetDesign = (widgetDesign: WidgetDesign) => {
  return {
    backgroundColor: widgetDesign.widgetBackgroundColor,
    spaceAround: LEGACY_DESIGN_TYPES[widgetDesign.widgetSpacing] as SpaceSizes,
    cornerRadius: LEGACY_DESIGN_TYPES[widgetDesign.widgetCornerRadius] as RadiusSizes,
    shadow: LEGACY_DESIGN_TYPES[widgetDesign.widgetShadow] as ShadowsTypes,
    border: widgetDesign.widgetBorderEnabled,
    borderColor: widgetDesign.widgetBorderColor,
    header: {
      titleTextColor: widgetDesign.widgetTitleColor,
      titleAlignment: LEGACY_DESIGN_TYPES[widgetDesign.widgetTitleAlignment] as AlignmentTypes,
      dividerLine: widgetDesign.widgetTitleDividerEnabled,
      dividerLineColor: widgetDesign.widgetTitleDividerColor,
      backgroundColor: widgetDesign.widgetTitleBackgroundColor,
    },
  };
};

/**
 * Merges the widget style with the widget design.
 *
 * @param widgetStyle - The widget style.
 * @param widgetDesign - The widget design.
 * @param isWidgetDesignStyleEnabled - The flag to enable the widget design style.
 * @returns The merged widget style.
 */
export function getStyleWithWidgetDesign(
  widgetStyle:
    | ChartStyleOptions
    | TableStyleOptions
    | TextWidgetStyleOptions
    | TabberButtonsWidgetStyleOptions,
  widgetDesign?: WidgetDesign,
  isWidgetDesignStyleEnabled?: boolean,
): WidgetStyleOptions {
  if (!widgetDesign || !isWidgetDesignStyleEnabled) return widgetStyle;
  const flattenedWidgetDesign = getFlattenWidgetDesign(widgetDesign);

  return {
    ...widgetStyle,
    ...flattenedWidgetDesign,
  };
}
