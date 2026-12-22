import type { Attribute, Filter, JaqlDataSourceForDto, Measure } from '@sisense/sdk-data';
import {
  convertDataSource,
  convertJaqlDataSourceForDto,
  createAttribute,
  createDimensionalElementFromJaql,
  DateLevels,
  DimensionalLevelAttribute,
  isDimensionalBaseMeasure,
  isDimensionalCalculatedMeasure,
  MetadataTypes,
} from '@sisense/sdk-data';

import { jumpToDashboardConfigFromWidgetDto } from '@/domains/dashboarding/dashboard-model/translate-dashboard-utils.js';
import type {
  JumpToDashboardConfig,
  JumpToDashboardConfigForPivot,
} from '@/domains/dashboarding/hooks/jtd/jtd-types.js';
import type {
  ExecutePivotQueryParams,
  ExecuteQueryParams,
} from '@/domains/query-execution/index.js';
import { getPivotQueryOptions } from '@/domains/visualizations/components/pivot-table/hooks/use-get-pivot-table-query.js';
import { getTableAttributesAndMeasures } from '@/domains/visualizations/components/table/hooks/use-table-data.js';
import {
  DEFAULT_TABLE_ROWS_PER_PAGE,
  PAGES_BATCH_SIZE,
} from '@/domains/visualizations/components/table/table-component.js';
import { hasAdvancedAnalyticsMeasure } from '@/domains/visualizations/core/chart-data-options/apply-styled-options-to-query.js';
import { getTranslatedDataOptions } from '@/domains/visualizations/core/chart-data-options/get-translated-data-options.js';
import {
  translatePivotTableDataOptions,
  translateTableDataOptions,
} from '@/domains/visualizations/core/chart-data-options/translate-data-options.js';
import type {
  AreamapChartDataOptions,
  BoxplotChartDataOptions,
  CalendarHeatmapChartDataOptions,
  CartesianChartDataOptions,
  CategoricalChartDataOptions,
  ChartDataOptions,
  IndicatorChartDataOptions,
  KpiChartDataOptions,
  PivotTableDataOptions,
  SankeyChartDataOptions,
  ScatterChartDataOptions,
  ScattermapChartDataOptions,
  TableDataOptions,
  TableDataOptionsInternal,
} from '@/domains/visualizations/core/chart-data-options/types.js';
import type { ChartWidgetProps } from '@/domains/widgets/components/chart-widget/types';
import type { CommonWidgetProps } from '@/domains/widgets/components/common-widget/types';
import type { CustomWidgetProps } from '@/domains/widgets/components/custom-widget/types';
import { extractFilterWidgetControlStyle } from '@/domains/widgets/components/filter-widget/filter-widget-design';
import { getFilterWidgetDimensions } from '@/domains/widgets/components/filter-widget/filter-widget-dimensions';
import type {
  FilterWidgetDimension,
  FilterWidgetFilterType,
  FilterWidgetProps,
} from '@/domains/widgets/components/filter-widget/types';
import type { NarrativeWidgetProps } from '@/domains/widgets/components/narrative-widget/types';
import type { PivotTableWidgetProps } from '@/domains/widgets/components/pivot-table-widget/types';
import type { TextWidgetProps } from '@/domains/widgets/components/text-widget/types';
import { kpiSubtypeOfComparisonType } from '@/domains/widgets/components/widget-by-id/kpi-subtypes.js';
import {
  attachDataSourceToPanels,
  createDataOptionsFromPanels,
  extractDataOptions,
} from '@/domains/widgets/components/widget-by-id/translate-widget-data-options.js';
import { extractDrilldownOptions } from '@/domains/widgets/components/widget-by-id/translate-widget-drilldown-options.js';
import { extractWidgetFilters } from '@/domains/widgets/components/widget-by-id/translate-widget-filters.js';
import {
  extractStyleOptions,
  getFlattenWidgetDesign,
  getStyleWithWidgetDesign,
  toAreamapSubtype,
  toAreaWidgetStyle,
  toBarWidgetStyle,
  toBoxplotWidgetStyle,
  toCalendarHeatmapWidgetStyle,
  toColumnWidgetStyle,
  toFunnelWidgetStyle,
  toIndicatorWidgetStyle,
  toKpiWidgetStyle,
  toLineWidgetStyle,
  toPieWidgetStyle,
  toPivotTableWidgetStyle,
  toPolarWidgetStyle,
  toSankeyWidgetStyle,
  toScattermapWidgetStyle,
  toScatterWidgetStyle,
  toSunburstWidgetStyle,
  toTableWidgetStyle,
  toTreemapWidgetStyle,
  withWidgetDesign,
} from '@/domains/widgets/components/widget-by-id/translate-widget-style-options/index.js';
import { toNarrativeWidgetStyle } from '@/domains/widgets/components/widget-by-id/translate-widget-style-options/narrative-widget-style.js';
import { toTabberWidgetStyle } from '@/domains/widgets/components/widget-by-id/translate-widget-style-options/tabber.js';
import {
  extractWidgetNarrativeConfigFromDto,
  mergeWidgetStyleWithNarrativeForDto,
} from '@/domains/widgets/components/widget-by-id/translate-widget-style-options/widget-narrative-style.js';
import type {
  FilterWidgetDtoItemSettings,
  FilterWidgetDtoStyle,
  FusionWidgetType,
  IndicatorWidgetStyle,
  Panel,
  PanelItem,
  WidgetDto,
  WidgetStyle,
  WidgetSubtype,
} from '@/domains/widgets/components/widget-by-id/types.js';
import {
  getChartType,
  getFusionWidgetType,
  getWidgetType,
  isChartFusionWidget,
  isChartWidgetProps,
  isCustomWidget,
  isCustomWidgetProps,
  isFilterWidgetProps,
  isNarrativeWidget,
  isNarrativeWidgetProps,
  isPivotTableWidgetProps,
  isPivotWidget,
  isSupportedPluginCsdkWidget,
  isSupportedPluginFusionWidget,
  isSupportedWidgetType,
  isTableWidgetModel,
  isTextWidget,
  isTextWidgetProps,
} from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import type { AppSettings } from '@/infra/app/settings/settings.js';
import { getDefaultThemeSettings } from '@/infra/contexts/theme-provider/default-theme-settings';
import { TranslatableError } from '@/infra/translation/translatable-error';
import type { ChartProps, PivotTableProps, TableProps } from '@/props';
import type {
  AreamapStyleOptions,
  AreaStyleOptions,
  BoxplotStyleOptions,
  CalendarHeatmapStyleOptions,
  ChartStyleOptions,
  CompleteThemeSettingsInternal,
  CustomWidgetStyleOptions,
  FunnelStyleOptions,
  GenericDataOptions,
  IndicatorStyleOptions,
  KpiStyleOptions,
  LineStyleOptions,
  PieStyleOptions,
  PivotTableDrilldownOptions,
  PivotTableWidgetStyleOptions,
  PolarStyleOptions,
  SankeyStyleOptions,
  ScattermapStyleOptions,
  ScatterStyleOptions,
  StackableStyleOptions,
  SunburstStyleOptions,
  TabberButtonsWidgetCustomOptions,
  TabberButtonsWidgetStyleOptions,
  TableStyleOptions,
  TextWidgetStyleOptions,
  TreemapStyleOptions,
  WidgetStyleOptions,
} from '@/types.js';

import type { FilterWidgetDimensionData, WidgetDataOptions, WidgetModel } from '../widget-model';
import { processTabberWidget } from './process-tabber-widget';
import {
  isSerializableKpiTarget,
  toAreamapPanels,
  toAreaPanels,
  toBarPanels,
  toBoxplotPanels,
  toCalendarHeatmapPanels,
  toColumnPanels,
  toCustomWidgetPanels,
  toFilterWidgetPanels,
  toFunnelPanels,
  toIndicatorPanels,
  toKpiPanels,
  toLinePanels,
  toPiePanels,
  toPivotTablePanels,
  toPolarPanels,
  toSankeyPanels,
  toScattermapPanels,
  toScatterPanels,
  toSunburstPanels,
  toTablePanels,
  toTreemapPanels,
} from './to-widget-dto-panels';
import { isWidgetDesignEnabled } from './utils';

/**
 * Thrown when a widget-model method has no meaning for the widget's type, such as the chart-props
 * methods for a custom widget, which has no chart type.
 */
class UnsupportedWidgetTypeError extends TranslatableError {
  constructor(widgetType: string) {
    super('errors.widgetModel.unsupportedWidgetType', { widgetType });
  }
}

class IncompleteWidgetTypeError extends TranslatableError {
  constructor(prop: string) {
    super('errors.widgetModel.incompleteWidget', { prop });
  }
}
class UnsupportedChartTypeError extends TranslatableError {
  constructor(chartType: string) {
    super('errors.widgetModel.unsupportedWidgetTypeDto', { chartType });
  }
}

class PivotNotSupportedMethodError extends TranslatableError {
  constructor(methodName: string) {
    super('errors.widgetModel.pivotWidgetNotSupported', { methodName });
  }
}

class TextWidgetNotSupportedMethodError extends TranslatableError {
  constructor(methodName: string) {
    super('errors.widgetModel.textWidgetNotSupported', { methodName });
  }
}

/**
 * Thrown by the widget-model methods that have no meaning for a `narrative` widget, which runs no query.
 */
class NarrativeWidgetNotSupportedMethodError extends UnsupportedWidgetTypeError {
  constructor() {
    super('narrative');
  }
}

/**
 * Translates a {@link WidgetModel} to the parameters for executing a query for the widget.
 *
 * @param widgetModel - The widget model to translate.
 * @returns The query parameters: data source, dimensions, measures, filters and highlights.
 * @example
 * ```tsx
 * const {data, isLoading, isError} = useExecuteQuery(widgetModelTranslator.toExecuteQueryParams(widgetModel));
 * ```
 *
 * Note: this method is not supported for getting pivot query.
 * Use {@link toExecutePivotQueryParams} instead for getting query parameters for the pivot widget.
 */
export function toExecuteQueryParams(widgetModel: WidgetModel): ExecuteQueryParams {
  if (isPivotWidget(widgetModel.widgetType)) {
    throw new PivotNotSupportedMethodError('toExecuteQueryParams');
  }
  let dimensions: Attribute[];
  let measures: Measure[];
  let count: number | undefined = undefined;
  let ungroup: boolean | undefined = undefined;
  if (isTableWidgetModel(widgetModel)) {
    const { attributes: tableAttributes, measures: tableMeasures } = getTableAttributesAndMeasures(
      translateTableDataOptions(widgetModel.dataOptions as TableDataOptions),
    );
    dimensions = tableAttributes;
    measures = tableMeasures;
    count = DEFAULT_TABLE_ROWS_PER_PAGE * PAGES_BATCH_SIZE + 1;
    // ungroup is needed so query without aggregation returns correct result. Skipped when a
    // trend/forecast measure is present — those backend functions require a grouped,
    // monotonically-sorted-by-date query.
    ungroup = !hasAdvancedAnalyticsMeasure(tableMeasures);
  } else {
    // The else branch is entered only when isTableWidgetModel(widgetModel) is false, and
    // every non-table WidgetModel carries a chartType — vite's stricter type-check refuses
    // to narrow through the isTableWidgetModel guard, so the non-null assertion has to
    // stay explicit.
    const { attributes: chartAttributes, measures: chartMeasures } = getTranslatedDataOptions(
      widgetModel.dataOptions as ChartDataOptions,
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- tsc needs this cast
      widgetModel.chartType!,
    );
    dimensions = chartAttributes;
    measures = chartMeasures;
  }
  return {
    dataSource: widgetModel.dataSource,
    dimensions,
    measures,
    filters: widgetModel.filters,
    highlights: widgetModel.highlights,
    count,
    ungroup,
  };
}

/**
 * Translates a {@link WidgetModel} to the parameters for executing a query for the pivot widget.
 *
 * @param widgetModel - The widget model to translate.
 * @returns The pivot query parameters: data source, rows, columns, values, grand totals,
 *   filters and highlights.
 * @example
 * ```tsx
 * const {data, isLoading, isError} = useExecutePivotQuery(widgetModelTranslator.toExecutePivotQueryParams(widgetModel));
 * ```
 *
 * Note: this method is supported only for getting pivot query.
 * Use {@link toExecuteQueryParams} instead for getting query parameters for non-pivot widgets.
 */
export function toExecutePivotQueryParams(widgetModel: WidgetModel): ExecutePivotQueryParams {
  if (!isPivotWidget(widgetModel.widgetType)) {
    // eslint-disable-next-line sonarjs/no-duplicate-string
    throw new TranslatableError('errors.widgetModel.onlyPivotWidgetSupported', {
      methodName: 'toExecutePivotQueryParams',
    });
  }

  const { rows, columns, values, grandTotals } = getPivotQueryOptions(
    translatePivotTableDataOptions(widgetModel.dataOptions as PivotTableDataOptions),
  );

  return {
    dataSource: widgetModel.dataSource,
    rows,
    columns,
    values,
    grandTotals,
    filters: widgetModel.filters,
    highlights: widgetModel.highlights,
  };
}

/**
 * Translates a {@link WidgetModel} to the props for rendering a chart.
 *
 * @param widgetModel - The widget model to translate.
 * @returns The props for the `Chart` component.
 * @example
 * ```tsx
 * <Chart {...widgetModelTranslator.toChartProps(widgetModel)} />
 * ```
 *
 * Note: this method is not supported for pivot widgets.
 * Use {@link toPivotTableProps} instead for getting props for the <PivotTable> component.
 * It throws for a widget without a chart type, such as a custom widget.
 */
export function toChartProps(widgetModel: WidgetModel): ChartProps {
  if (isPivotWidget(widgetModel.widgetType)) {
    throw new PivotNotSupportedMethodError('toChartProps');
  }

  if (isTextWidget(widgetModel.widgetType)) {
    throw new TextWidgetNotSupportedMethodError('toChartProps');
  }

  if (isNarrativeWidget(widgetModel.widgetType)) {
    throw new NarrativeWidgetNotSupportedMethodError();
  }

  if (isTableWidgetModel(widgetModel)) {
    return {
      // isTableWidgetModel holds only for chartType 'table'
      chartType: 'table',
      ...toTableProps(widgetModel),
    };
  }
  if (!widgetModel.chartType) {
    throw new UnsupportedWidgetTypeError(widgetModel.widgetType);
  }
  return {
    chartType: widgetModel.chartType,
    dataOptions: widgetModel.dataOptions as ChartDataOptions,
    styleOptions: widgetModel.styleOptions as ChartStyleOptions,
    dataSet: widgetModel.dataSource,
    filters: widgetModel.filters,
    highlights: widgetModel.highlights,
  };
}

/**
 * Translates a {@link WidgetModel} to the props for rendering a table.
 *
 * @param widgetModel - The widget model to translate.
 * @returns The props for the `Table` component.
 * @example
 * ```tsx
 * <Table {...widgetModelTranslator.toTableProps(widgetModel)} />
 * ```
 *
 * Note: this method is not supported for chart and pivot widgets.
 * Use {@link toChartProps} instead for getting props for the <Chart> component.
 * Use {@link toPivotTableProps} instead for getting props for the <PivotTable> component.
 */
export function toTableProps(widgetModel: WidgetModel): TableProps {
  if (!isTableWidgetModel(widgetModel)) {
    throw new TranslatableError('errors.widgetModel.onlyTableWidgetSupported', {
      methodName: 'toTableProps',
    });
  }
  return {
    dataOptions: widgetModel.dataOptions as TableDataOptions,
    styleOptions: widgetModel.styleOptions as TableStyleOptions,
    dataSet: widgetModel.dataSource,
    filters: widgetModel.filters,
  };
}

/**
 * Translates a {@link WidgetModel} to the props for rendering a pivot table.
 *
 * @param widgetModel - The widget model to translate.
 * @returns The props for the `PivotTable` component.
 * @example
 * ```tsx
 * <PivotTable {...widgetModelTranslator.toPivotTableProps(widgetModel)} />
 * ```
 *
 * Note: this method is not supported for chart or table widgets.
 * Use {@link toChartProps} instead for getting props for the <Chart> component.
 * Use {@link toTableProps} instead for getting props for the <Table> component.
 */
export function toPivotTableProps(widgetModel: WidgetModel): PivotTableProps {
  if (!isPivotWidget(widgetModel.widgetType)) {
    throw new TranslatableError('errors.widgetModel.onlyPivotWidgetSupported', {
      methodName: 'toPivotTableProps',
    });
  }
  return {
    dataOptions: widgetModel.dataOptions as PivotTableDataOptions,
    styleOptions: widgetModel.styleOptions as PivotTableWidgetStyleOptions,
    dataSet: widgetModel.dataSource,
    filters: widgetModel.filters,
    highlights: widgetModel.highlights,
  };
}

/**
 * Translates a {@link WidgetModel} to the props for rendering a chart widget.
 *
 * @param widgetModel - The widget model to translate.
 * @returns The props for the `ChartWidget` component.
 * @example
 * ```tsx
 * <ChartWidget {...widgetModelTranslator.toChartWidgetProps(widgetModel)} />
 * ```
 *
 * Note: this method is not supported for pivot widgets.
 * It throws for a widget without a chart type, such as a custom widget.
 */
export function toChartWidgetProps(widgetModel: WidgetModel): ChartWidgetProps {
  if (isPivotWidget(widgetModel.widgetType)) {
    throw new PivotNotSupportedMethodError('toChartWidgetProps');
  }

  if (isTextWidget(widgetModel.widgetType)) {
    throw new TextWidgetNotSupportedMethodError('toChartWidgetProps');
  }

  if (isNarrativeWidget(widgetModel.widgetType)) {
    throw new NarrativeWidgetNotSupportedMethodError();
  }

  if (!widgetModel.chartType) {
    throw new UnsupportedWidgetTypeError(widgetModel.widgetType);
  }

  return {
    chartType: widgetModel.chartType,
    dataOptions: widgetModel.dataOptions as ChartDataOptions,
    styleOptions: widgetModel.styleOptions,
    config: widgetModel.config,
    dataSource: widgetModel.dataSource,
    filters: widgetModel.filters,
    highlights: widgetModel.highlights,
    title: widgetModel.title,
    description: widgetModel.description || '',
    drilldownOptions: widgetModel.drilldownOptions,
  };
}

/**
 * Translates a {@link WidgetModel} to the props for rendering a pivot table widget.
 *
 * @param widgetModel - The widget model to translate.
 * @returns The props for the `PivotTableWidget` component.
 * @example
 * ```tsx
 * <PivotTableWidget {...widgetModelTranslator.toPivotTableWidgetProps(widgetModel)} />
 * ```
 *
 * Note: this method is not supported for chart or table widgets.
 * Use {@link toChartWidgetProps} instead for getting props for the <ChartWidget> component.
 */
export function toPivotTableWidgetProps(widgetModel: WidgetModel): PivotTableWidgetProps {
  if (!isPivotWidget(widgetModel.widgetType)) {
    throw new TranslatableError('errors.widgetModel.onlyPivotWidgetSupported', {
      methodName: 'toPivotTableWidgetProps',
    });
  }
  return {
    dataOptions: widgetModel.dataOptions as PivotTableDataOptions,
    styleOptions: widgetModel.styleOptions,
    config: widgetModel.config,
    dataSource: widgetModel.dataSource,
    filters: widgetModel.filters,
    highlights: widgetModel.highlights,
    drilldownOptions: widgetModel.drilldownOptions as PivotTableDrilldownOptions,
    title: widgetModel.title,
    description: widgetModel.description || '',
  };
}

/**
 * Translates a {@link WidgetModel} to the props for rendering a text widget.
 *
 * @param widgetModel - The widget model to translate.
 * @returns The props for the `TextWidget` component.
 * @example
 * ```tsx
 * <TextWidget {...widgetModelTranslator.toTextWidgetProps(widgetModel)} />
 * ```
 *
 * Note: this method is not supported for chart or pivot widgets.
 * Use {@link toChartWidgetProps} instead for getting props for the <ChartWidget> component.
 * Use {@link toPivotTableWidgetProps} instead for getting props for the <PivotTableWidget> component.
 */
export function toTextWidgetProps(widgetModel: WidgetModel): TextWidgetProps {
  if (!isTextWidget(widgetModel.widgetType)) {
    throw new TranslatableError('errors.widgetModel.onlyTextWidgetSupported', {
      methodName: 'toTextWidgetProps',
    });
  }
  return { styleOptions: widgetModel.styleOptions as TextWidgetStyleOptions };
}

/**
 * Translates a {@link WidgetModel} to the props for rendering the dashboard narrative widget.
 *
 * @param widgetModel - Widget model of a `narrative` widget.
 * @returns Dashboard narrative widget props.
 * @throws If the widget model is not a `narrative` widget.
 * @internal
 */
export function toNarrativeWidgetProps(widgetModel: WidgetModel): NarrativeWidgetProps {
  if (!isNarrativeWidget(widgetModel.widgetType)) {
    throw new TranslatableError('errors.widgetModel.unsupportedWidgetType', {
      widgetType: widgetModel.widgetType,
    });
  }
  return {
    title: widgetModel.title,
    styleOptions: widgetModel.styleOptions,
  };
}

/**
 * Translates a {@link WidgetModel} to the props for rendering a custom widget.
 *
 * @param widgetModel - The widget model to translate.
 * @returns The props for the `CustomWidget` component.
 * @internal
 */
export function toCustomWidgetProps(widgetModel: WidgetModel): CustomWidgetProps {
  if (!isCustomWidget(widgetModel.widgetType)) {
    throw new TranslatableError('errors.widgetModel.onlyCustomWidgetSupported', {
      methodName: 'toCustomWidgetProps',
    });
  }

  return {
    customWidgetType: widgetModel.customWidgetType,
    dataOptions: widgetModel.dataOptions as GenericDataOptions,
    styleOptions: widgetModel.styleOptions as CustomWidgetStyleOptions,
    dataSource: widgetModel.dataSource,
    filters: widgetModel.filters,
    highlights: widgetModel.highlights,
    title: widgetModel.title,
    description: widgetModel.description || '',
    customOptions: widgetModel.customOptions,
  };
}

/**
 * Translates {@link WidgetModel} to {@link CommonWidgetProps}.
 *
 * @param widgetModel - The widget model to translate.
 * @returns The props of the widget, tagged with its `widgetType`.
 * @internal
 */
export function toCommonWidgetProps(widgetModel: WidgetModel): CommonWidgetProps {
  const { widgetType } = widgetModel;

  if (widgetType === 'filter') {
    return toFilterWidgetProps(widgetModel);
  } else if (isPivotWidget(widgetType)) {
    return { widgetType: 'pivot', ...toPivotTableWidgetProps(widgetModel) };
  } else if (isTextWidget(widgetType)) {
    return { widgetType: 'text', ...toTextWidgetProps(widgetModel) };
  } else if (isNarrativeWidget(widgetType)) {
    return { widgetType: 'narrative', ...toNarrativeWidgetProps(widgetModel) };
  } else if (isCustomWidget(widgetType)) {
    return { widgetType: 'custom', ...toCustomWidgetProps(widgetModel) };
  } else {
    return { widgetType: 'chart', ...toChartWidgetProps(widgetModel) };
  }
}

/**
 * Maps a raw DTO `style.filterType` string to the canonical FilterWidgetFilterType.
 * Handles the legacy `'list'` value that was stored before the type was aligned with
 * FilterWidgetFilterType naming (legacy `'list'` → `'members'`).
 *
 * @param raw - The `filterType` (or legacy `subtype`) string from the DTO style, if any. A
 *   `'filter/<type>'` subtype is unwrapped.
 * @returns The canonical filter type; `'members'` when the value is missing or unknown.
 */
function normalizeFilterWidgetType(
  raw: FilterWidgetDtoStyle['filterType'],
): FilterWidgetFilterType {
  if (raw === 'list') return 'members';
  // Handle subtype format: 'filter/members' → 'members'
  const value = raw?.startsWith('filter/') ? raw.slice('filter/'.length) : raw;
  const known: FilterWidgetFilterType[] = [
    'members',
    'calendar',
    'range',
    'period',
    'condition',
    'rank',
    'chips',
  ];
  const isKnownFilterType = (v: string | undefined): v is FilterWidgetFilterType =>
    v !== undefined && (known as string[]).includes(v);
  return isKnownFilterType(value) ? value : 'members';
}

/**
 * Reads the measure a Rank filter ranks by from the DTO `style.rankBy` JAQL.
 *
 * Returns `undefined` for a missing, malformed or non-measure value, so the widget reads as if
 * no measure were set (a disabled control) rather than failing the whole dashboard.
 *
 * @param raw - The stored `style.rankBy` JAQL.
 * @returns The measure, or `undefined` when none can be read.
 */
function readRankByMeasure(raw: FilterWidgetDtoStyle['rankBy']): Measure | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  // The stored value is the measure JAQL; tolerate the `{ jaql }` item wrapper some hosts keep.
  const jaql = 'jaql' in raw ? (raw as { jaql: typeof raw }).jaql : raw;
  if (!jaql || typeof jaql !== 'object') return undefined;
  const isMeasureJaql =
    'formula' in jaql || ('agg' in jaql && typeof jaql.agg === 'string' && jaql.agg !== '');
  if (!isMeasureJaql) return undefined;
  try {
    const element = createDimensionalElementFromJaql(jaql);
    return isDimensionalBaseMeasure(element) || isDimensionalCalculatedMeasure(element)
      ? element
      : undefined;
  } catch {
    return undefined;
  }
}

/**
 * A dimension item's settings over the widget's style — the per-dimension read rule:
 * a field the item carries under `filterWidget` wins, any other is the style's, so a
 * widget saved before several dimensions reads exactly as it always has.
 *
 * @param item - The dimension panel item, if any.
 * @param style - The widget's DTO style.
 * @returns The style the dimension is read from.
 */
function readFilterWidgetItemStyle(
  item: PanelItem | undefined,
  style: FilterWidgetDtoStyle,
): FilterWidgetDtoStyle {
  const own = item?.filterWidget;
  if (!own) return style;
  /* An item's `rankBy: null` is its own "no measure", so the style's — the first dimension's —
     is not read in its place. */
  const { rankBy: ownRankBy, ...ownRest } = own;
  const merged: FilterWidgetDtoStyle = {
    ...style,
    ...ownRest,
    ...('rankBy' in own ? { rankBy: ownRankBy ?? undefined } : {}),
  };
  /* A host that keeps one multi-select key per item must not be overruled by the widget's other
     key, which mirrors the first dimension only: whichever of the two the item carries sets both. */
  if ('allowMultiselect' in own && !('multiSelection' in own)) {
    merged.multiSelection = own.allowMultiselect;
  } else if ('multiSelection' in own && !('allowMultiselect' in own)) {
    merged.allowMultiselect = own.multiSelection;
  }
  return merged;
}

/**
 * Extracts one dimension of a filter widget from its panel item and the style it is read from.
 *
 * @param item - The dimension panel item; none for an unconfigured widget.
 * @param style - The style the dimension is read from (`readFilterWidgetItemStyle`).
 * @returns The dimension's attribute and settings.
 */
function extractFilterWidgetDimension(
  item: PanelItem | undefined,
  style: FilterWidgetDtoStyle,
): FilterWidgetDimensionData {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- raw JAQL access
  const jaql = item?.jaql as any;

  // Datetime dims carry a level in the JAQL — translate it to a granularity so
  // createAttribute builds a LevelAttribute. isSameAttribute compares expression
  // AND granularity: without it the widget attribute never matches the translated
  // dashboard filter's LevelAttribute, so the linked filter is not adopted
  // (not hidden in the FiltersPanel, no selection shown in the dropdown).
  const isDatetimeLevel = Boolean(jaql?.level || jaql?.dateTimeLevel || jaql?.dateTimePart);
  // A datetime dim without an explicit level (hand-crafted / legacy DTO — both pickers
  // stamp a level) falls back to Years, mirroring the picker semantics (a date pick
  // always creates a Years filter).
  const isDatetime = isDatetimeLevel || jaql?.datatype === 'datetime';
  // The attribute type must be a METADATA type ('text-attribute'/'numeric-attribute'),
  // not the raw JAQL datatype ('text'/'numeric') — validateQueryDescription rejects
  // non-metadata types, which killed the FilterWidget member query before any request
  // was sent. Datetime dims are unaffected: the granularity branch builds
  // a LevelAttribute whose type is the valid 'datelevel'.
  const attributeType =
    jaql?.datatype === 'numeric' ? MetadataTypes.NumericAttribute : MetadataTypes.TextAttribute;
  const attribute: Attribute = jaql?.dim
    ? createAttribute({
        name: jaql.title || jaql.dim,
        expression: jaql.dim,
        type: attributeType,
        ...(isDatetime
          ? {
              granularity: isDatetimeLevel
                ? DimensionalLevelAttribute.translateJaqlToGranularity(jaql)
                : DateLevels.Years,
            }
          : {}),
      })
    : createAttribute({ name: '', expression: '', type: MetadataTypes.TextAttribute });

  const normalizedFilterType = normalizeFilterWidgetType(style?.filterType ?? style?.subtype);
  // 'range' fits a datetime attribute (two date fields) or a numeric one (Minimum / Maximum
  // and a slider) — never text. A text attribute paired with a stale/API-provided
  // 'range' DTO falls back to 'members', the same way the legacy 'list' value normalises
  // regardless of the string alone.
  const isNumeric = !isDatetime && jaql?.datatype === 'numeric';
  // 'chips' is the reverse: text and numeric values only — a date dimension's chips are the Time
  // Frame's (`showAsChips`), so a 'chips' DTO on a datetime dimension falls back to 'members'.
  const filterType: FilterWidgetFilterType =
    (normalizedFilterType === 'range' && !isDatetime && !isNumeric) ||
    (normalizedFilterType === 'chips' && isDatetime)
      ? 'members'
      : normalizedFilterType;

  // Time Frame curated set — carry the array through only when the designer has flipped
  // `customizeTimeFrames` on. Off (or missing) leaves the widget on sdk-ui's default 11
  // frames via the `readTimeFramesInput` guard — same semantics as omitting the prop.
  const timeFrames =
    style?.customizeTimeFrames === true && Array.isArray(style?.timeFrames)
      ? [...style.timeFrames]
      : undefined;

  // Time Frame presentation — chips only when the designer switched them on for a `'period'`
  // widget. A value stored on any other type is stale and ignored.
  const showAsChips = filterType === 'period' && style?.showAsChips === true;

  // Rank — the measure the filter ranks by. Read only for a `'rank'` widget; a stored value on
  // any other type is stale and ignored.
  const rankBy = filterType === 'rank' ? readRankByMeasure(style?.rankBy) : undefined;

  return {
    attribute,
    filterType,
    // allowMultiselect: legacy Fusion DTO field; multiSelection: current Fusion filter field
    isMultiselect: style?.allowMultiselect !== false && style?.multiSelection !== false,
    ...(timeFrames ? { timeFrames } : {}),
    ...(showAsChips ? { showAsChips } : {}),
    ...(rankBy ? { rankBy } : {}),
  };
}

/**
 * Extracts typed filter widget field data from the dimension panel JAQL and style.
 * Called once during model building so toFilterWidgetProps needs no raw DTO access.
 *
 * Every dimension item is read, each under the per-dimension read rule; the
 * top-level fields are the first dimension's. `dimensions` is set for every widget that has a
 * dimension — one saved before several dimensions too, read as a list of one. Nothing is
 * migrated: the stored widget is read as it is.
 *
 * @param panels - The widget DTO's panels.
 * @param style - The widget DTO's style.
 * @returns The filter widget data.
 */
function extractFilterWidgetData(
  panels: Panel[],
  style: FilterWidgetDtoStyle,
): NonNullable<WidgetModel['filterWidgetData']> {
  const dimensionPanel = panels.find((p) => p.name === 'dimension');
  const items = (dimensionPanel?.items ?? []).filter(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- raw JAQL access
    (item) => Boolean((item?.jaql as any)?.dim),
  );
  const dimensions = (items.length ? items : [undefined]).map((item) =>
    extractFilterWidgetDimension(item, readFilterWidgetItemStyle(item, style ?? {})),
  );
  const [first] = dimensions;
  const showTitle = typeof style?.showTitle === 'boolean' ? style.showTitle : undefined;

  // A host asks for a one-time height fit on the copy it renders after its editor's Apply —
  // for every filter type, a row of several dimensions wrapping onto more lines as chips do.
  const fitHeight = style?.fitHeight === true;

  return {
    ...first,
    // `style.filterDesign` is the host's persisted key for the control's styling.
    controlStyleOptions: extractFilterWidgetControlStyle(style?.filterDesign),
    ...(fitHeight ? { fitHeight } : {}),
    // A widget with no dimension yet stays without `dimensions`: it draws its empty state
    // ("Set up filter" on a dashboard), which the row has none of.
    ...(items.length ? { dimensions } : {}),
    ...(showTitle !== undefined ? { showTitle } : {}),
  };
}

/**
 * Returns the typed filter widget data of a filter widget model.
 *
 * `filterWidgetData` is always set when the model is built from a DTO
 * ({@link extractFilterWidgetData}) or from props ({@link fromFilterWidgetProps}); the fallback
 * handles programmatically-constructed models that carry neither.
 *
 * @param widgetModel - A filter widget model.
 * @returns The filter widget data, or the read-side defaults.
 */
function getFilterWidgetData(
  widgetModel: WidgetModel,
): NonNullable<WidgetModel['filterWidgetData']> {
  return (
    widgetModel.filterWidgetData ?? {
      attribute: createAttribute({ name: '', expression: '', type: 'text' }),
      filterType: 'members',
      isMultiselect: true,
    }
  );
}

/**
 * Translates filter widget data to the filter widget DTO style — the inverse of the style part
 * of {@link extractFilterWidgetData}.
 *
 * Writes the canonical `filterType`, the multi-select flag under both `multiSelection` and the
 * legacy `allowMultiselect`, the control styling under
 * `filterDesign`, the Time Frame set (with `customizeTimeFrames` on) only when one is curated, the
 * Time Frame presentation as an explicit `showAsChips` boolean for a `'period'` widget, and the
 * Rank measure's JAQL under `rankBy` only for a `'rank'` widget.
 *
 * The style is replaced as a whole, so a stored widget that had only one of the two multi-select
 * keys gets both on its next write, with the same effective value.
 *
 * @param data - The filter widget data of the model.
 * @returns The filter widget DTO style.
 */
function toFilterWidgetDtoStyle(
  data: NonNullable<WidgetModel['filterWidgetData']>,
): FilterWidgetDtoStyle {
  return {
    filterType: data.filterType,
    multiSelection: data.isMultiselect,
    // Also written because some hosts read only this legacy field.
    allowMultiselect: data.isMultiselect,
    ...(data.controlStyleOptions ? { filterDesign: { ...data.controlStyleOptions } } : {}),
    ...(data.timeFrames ? { customizeTimeFrames: true, timeFrames: [...data.timeFrames] } : {}),
    ...(data.filterType === 'period' ? { showAsChips: data.showAsChips === true } : {}),
    ...(data.filterType === 'rank' && data.rankBy ? { rankBy: data.rankBy.jaql(true) } : {}),
    ...(data.showTitle !== undefined ? { showTitle: data.showTitle } : {}),
  };
}

/**
 * One dimension's own settings for its panel item (`filterWidget`) — the per-dimension
 * part of {@link toFilterWidgetDtoStyle}, under the same names.
 *
 * @param dimension - The dimension.
 * @returns The item's settings.
 */
function toFilterWidgetDtoItemSettings(
  dimension: FilterWidgetDimensionData,
): FilterWidgetDtoItemSettings {
  return {
    filterType: dimension.filterType,
    allowMultiselect: dimension.isMultiselect,
    multiSelection: dimension.isMultiselect,
    customizeTimeFrames: Boolean(dimension.timeFrames),
    timeFrames: dimension.timeFrames ? [...dimension.timeFrames] : [],
    showAsChips: dimension.filterType === 'period' && dimension.showAsChips === true,
    /* Always written, `null` when there is no measure: an item without the field would read the
       style's, which mirrors the first dimension — another dimension's measure. */
    rankBy:
      dimension.filterType === 'rank' && dimension.rankBy ? dimension.rankBy.jaql(true) : null,
  };
}

/**
 * The props of one dimension of a filter widget, from its model data.
 *
 * @param dimension - The dimension.
 * @returns The dimension's props.
 */
function toFilterWidgetDimensionProps(dimension: FilterWidgetDimensionData): FilterWidgetDimension {
  return {
    attribute: dimension.attribute,
    filterType: dimension.filterType,
    isMultiselect: dimension.isMultiselect,
    ...(dimension.timeFrames ? { timeFrames: dimension.timeFrames } : {}),
    ...(dimension.showAsChips ? { showAsChips: true } : {}),
    ...(dimension.rankBy ? { rankBy: dimension.rankBy } : {}),
  };
}

/**
 * Translates a filter widget model (type: 'filter') to FilterWidgetProps.
 * Reads from the typed filterWidgetData extracted during model building.
 *
 * @param widgetModel - The model of a filter widget.
 * @returns The filter widget props, tagged `widgetType: 'filter'`. The model's own filters become
 *   both `parentFilters` and `dimensionFilters`, and any `isAutoHeight` style option is dropped.
 */
function toFilterWidgetProps(widgetModel: WidgetModel): CommonWidgetProps {
  const data = getFilterWidgetData(widgetModel);
  /* A filter widget on a dashboard has no auto height: chips are fitted once, after the host's
     editor applied the widget (`fitHeight`), and the height is the designer's from then on. An
     `isAutoHeight` already on the model (a host's props, say) is dropped, so it cannot put the
     widget's dashboard row in auto-height mode. */
  const modelStyle: WidgetModel['styleOptions'] & { isAutoHeight?: boolean } =
    widgetModel.styleOptions ?? {};
  const { isAutoHeight: modelAutoHeight, ...modelStyleOptions } = modelStyle;

  // Cast rationale: this object is a FilterWidgetProps but the function's declared
  // return is the wider CommonWidgetProps union; TS cannot infer the discriminated
  // member from the `widgetType: 'filter'` literal in an object literal, so assert it.
  return {
    widgetType: 'filter',
    attribute: data.attribute,
    title: widgetModel.title || undefined,
    isMultiselect: data.isMultiselect,
    filterType: data.filterType,
    dataSource: widgetModel.dataSource,
    // The widget's own filters (DTO 'filters' panel) narrow the member list;
    // dashboard filters are appended separately in useCommonFilters.
    parentFilters: widgetModel.filters,
    // The same filters again, as the restriction the published filter has to encode. Kept
    // separate because only `parentFilters` goes on to collect the dashboard's own filters.
    dimensionFilters: widgetModel.filters,
    // Time Frame's curated set (only present when the designer flipped
    // `style.customizeTimeFrames` on) — omitted otherwise so the widget falls back to
    // sdk-ui's default 11 frames via the readTimeFramesInput guard.
    ...(data.timeFrames ? { timeFrames: data.timeFrames } : {}),
    // Time Frame's chips presentation — omitted (the dropdown) unless switched on.
    ...(data.showAsChips ? { showAsChips: true } : {}),
    // Rank's measure — omitted unless the widget is a Rank filter that has one set.
    ...(data.rankBy ? { rankBy: data.rankBy } : {}),
    // The one-time height fit a host asked for after its editor's Apply.
    ...(data.fitHeight ? { fitHeight: true } : {}),
    // Every dimension, each with its own settings.
    ...(data.dimensions ? { dimensions: data.dimensions.map(toFilterWidgetDimensionProps) } : {}),
    // The header in view mode: the dashboard hides it when this is off — and a widget saved
    // before the setting existed has it off.
    showTitleInViewMode: data.showTitle ?? false,
    // Carry the widget-design container style (space around, corner radius, shadow,
    // border, background, header) so the CSDK-rendered FilterWidget's WidgetContainer
    // applies the same Widget Style as every other widget type. (`styleOptions` is
    // already typed WidgetStyleOptions on WidgetModel, so no inner cast is needed.)
    // The control's own styling rides along under `control`, beside the chrome.
    styleOptions: {
      ...modelStyleOptions,
      control: data.controlStyleOptions,
    },
  };
}

/**
 * Translates {@link WidgetModel} to {@link WidgetProps}.
 *
 * @param widgetModel - The widget model to translate.
 * @returns The props for the `Widget` component, with the widget's `oid` as `id`.
 * @example
 * ```tsx
 * <Widget {...widgetModelTranslator.toWidgetProps(widgetModel)} />
 * ```
 */
export function toWidgetProps(widgetModel: WidgetModel): WidgetProps {
  const { oid } = widgetModel;

  return { ...toCommonWidgetProps(widgetModel), id: oid };
}

/**
 * Returns Jump to Dashboard configuration for a {@link WidgetModel} that was built from
 * Fusion via {@link fromWidgetDto}.
 *
 * @param widgetModel - The {@link WidgetModel} built from Fusion via {@link fromWidgetDto};.
 *
 * @returns `JumpToDashboardConfig`, `JumpToDashboardConfigForPivot`, or `null` when the model is not
 * Fusion-sourced, or the widget has no versioned JTD.
 *
 * @example
 * ```tsx
 * const widgetProps = widgetModelTranslator.toWidgetProps(widgetModel);
 * const jtdConfig = widgetModelTranslator.toJtdConfig(widgetModel);
 * // When jtdConfig is non-null, pass widgetProps and jtdConfig to useJtdWidget; otherwise render the widget with widgetProps alone.
 * ```
 *
 * @sisenseInternal
 * @alpha
 */
export function toJtdConfig(
  widgetModel: WidgetModel,
): JumpToDashboardConfig | JumpToDashboardConfigForPivot | null {
  return widgetModel.jtdConfig ?? null;
}

/**
 * The default widget model.
 */
const DEFAULT_WIDGET_MODEL: WidgetModel = {
  oid: '',
  title: '',
  dataSource: '',
  description: '',
  widgetType: 'custom',
  customWidgetType: '',
  dataOptions: {},
  styleOptions: {},
  customOptions: undefined,
  drilldownOptions: {},
  filters: [],
  highlights: [],
  chartType: undefined,
  config: undefined,
};

/**
 * Widget category discriminated union for type-safe processing.
 */
type WidgetCategory =
  | { type: 'unsupported-custom'; originalType: string }
  | { type: 'official-custom'; originalType: string }
  | { type: 'standard'; fusionType: FusionWidgetType };

/**
 * Determines the category of a widget based on its type.
 * Pure function that classifies widgets into three categories.
 *
 * @param fusionWidgetType - The fusion widget type string from DTO.
 * @returns The widget category.
 */
const categorizeWidget = (fusionWidgetType: string): WidgetCategory => {
  // Check for officially supported custom widgets (e.g., 'WidgetsTabber' from DTO)
  if (isSupportedPluginFusionWidget(fusionWidgetType)) {
    return { type: 'official-custom', originalType: fusionWidgetType };
  }

  if (isSupportedWidgetType(fusionWidgetType)) {
    return { type: 'standard', fusionType: fusionWidgetType };
  }

  return { type: 'unsupported-custom', originalType: fusionWidgetType };
};

/**
 * Extracts variant colors from theme settings.
 * Pure function with default fallback that filters out null values.
 *
 * @param themeSettings - Optional theme settings.
 * @returns Array of variant colors as strings (nulls filtered out).
 */
const getVariantColors = (themeSettings?: CompleteThemeSettingsInternal): string[] => {
  const colors = themeSettings?.palette.variantColors ?? [];
  return colors.filter((color): color is string => color !== null);
};

type ProcessUnsupportedCustomWidgetParams = {
  originalType: string;
  panels: Panel[];
  widgetStyle: WidgetStyle;
  variantColors: string[];
};

/**
 * Processes unsupported custom widgets.
 * Pure function that creates data and style options for unknown widget types.
 *
 * @param params - Parameters for processing unsupported custom widget: the DTO widget type, which
 *   becomes the custom widget type (`originalType`), the panels, the DTO style (`widgetStyle`) and
 *   the palette (`variantColors`). The style is passed through with its widget design flattened
 *   in and its narration dropped.
 * @returns Object containing fusion type, custom type, data options, and style options.
 */
const processUnsupportedCustomWidget = (
  params: ProcessUnsupportedCustomWidgetParams,
): {
  fusionWidgetType: FusionWidgetType;
  customWidgetType: string;
  dataOptions: GenericDataOptions;
  styleOptions: CustomWidgetStyleOptions;
} => {
  const { originalType, panels, widgetStyle, variantColors } = params;
  const { widgetDesign, narration, ...styleRest } = widgetStyle;
  void narration; // Narration is intentionally excluded from unsupported custom widget styles

  return {
    fusionWidgetType: 'custom',
    customWidgetType: originalType,
    dataOptions: createDataOptionsFromPanels(panels, variantColors),
    styleOptions: {
      ...styleRest,
      ...(widgetDesign ? getFlattenWidgetDesign(widgetDesign) : {}),
    },
  };
};

type ProcessOfficialCustomWidgetParams = {
  originalType: string;
  panels: Panel[];
  widgetDto: WidgetDto;
  variantColors: string[];
};

/**
 * Processes officially supported custom widgets.
 * Pure function that creates data and style options for official custom widgets like TabberButtonsWidget.
 * These widgets use the custom widget infrastructure but have official support.
 * Maps from DTO widget type (e.g., 'WidgetsTabber') to CSDK widget type (e.g., 'tabber-buttons').
 *
 * @param params - Parameters for processing official custom widget: the DTO widget type
 *   (`originalType`), the panels, the whole DTO (`widgetDto`) and the palette (`variantColors`).
 * @returns Object containing fusion type, custom type, data options, and style options.
 * @throws If the type is not an officially supported custom widget.
 */
const processOfficialCustomWidget = (
  params: ProcessOfficialCustomWidgetParams,
): {
  fusionWidgetType: FusionWidgetType;
  customWidgetType: string;
  dataOptions: GenericDataOptions;
  styleOptions: CustomWidgetStyleOptions;
  customOptions?: Record<string, unknown>;
} => {
  const { originalType, panels, widgetDto, variantColors } = params;

  // for now only Tabber is officially supported custom widget
  if (originalType === 'WidgetsTabber') {
    return processTabberWidget({ panels, widgetDto, variantColors });
  }

  throw new TranslatableError('errors.unsupportedWidgetType', { widgetType: originalType });
};
type ProcessStandardWidgetParams = {
  fusionType: FusionWidgetType;
  panels: Panel[];
  widgetStyle: WidgetStyle;
  widgetDto: WidgetDto;
  variantColors: string[];
};

/**
 * Processes standard supported widgets.
 * Pure function that extracts data and style options for standard widgets.
 *
 * @param params - Parameters for processing standard widget: the Fusion widget type
 *   (`fusionType`), the panels, the DTO style (`widgetStyle`), the whole DTO (`widgetDto`, for its
 *   subtype and style) and the palette (`variantColors`).
 * @returns Object containing fusion type, custom type, data options, and style options.
 */
const processStandardWidget = (
  params: ProcessStandardWidgetParams,
): {
  fusionWidgetType: FusionWidgetType;
  customWidgetType: string;
  dataOptions: ChartDataOptions | PivotTableDataOptions | TableDataOptions;
  styleOptions:
    | ChartStyleOptions
    | TableStyleOptions
    | TextWidgetStyleOptions
    | PivotTableWidgetStyleOptions;
} => {
  const { fusionType, panels, widgetStyle, widgetDto, variantColors } = params;

  return {
    fusionWidgetType: fusionType,
    customWidgetType: '',
    dataOptions: extractDataOptions(
      fusionType,
      panels,
      widgetStyle,
      variantColors,
      widgetDto.subtype,
    ),
    // extractStyleOptions returns a wider union including TabberButtonsWidgetStyleOptions, which is excluded here by design.
    styleOptions: extractStyleOptions(fusionType, widgetDto) as
      | ChartStyleOptions
      | TableStyleOptions
      | TextWidgetStyleOptions
      | PivotTableWidgetStyleOptions,
  };
};

type ApplyWidgetDesignParams = {
  styleOptions:
    | ChartStyleOptions
    | TableStyleOptions
    | TextWidgetStyleOptions
    | CustomWidgetStyleOptions
    | PivotTableWidgetStyleOptions;
  widgetStyle: WidgetStyle;
  isEnabled: boolean;
};

/**
 * Applies widget design to style options based on feature flag.
 * Pure function that conditionally merges widget design.
 *
 * @param params - Parameters for applying widget design: the translated style options, the DTO
 *   style whose `widgetDesign` is merged in (`widgetStyle`), and whether widget design is enabled
 *   (`isEnabled`).
 * @returns Updated style options.
 */
const applyWidgetDesign = (params: ApplyWidgetDesignParams): WidgetStyleOptions => {
  const { styleOptions, widgetStyle, isEnabled } = params;

  return getStyleWithWidgetDesign(styleOptions, widgetStyle.widgetDesign, isEnabled);
};

type ProcessWidgetByCategoryParams = {
  category: WidgetCategory;
  panels: Panel[];
  widgetDto: WidgetDto;
  variantColors: string[];
  isWidgetDesignEnabled: boolean;
};

/**
 * Processes widget based on its category.
 * Pure function that delegates to category-specific processors.
 *
 * @param params - Parameters for processing widget: the widget's `category`, the panels, the
 *   whole DTO (`widgetDto`), the palette (`variantColors`) and whether widget design is enabled
 *   (`isWidgetDesignEnabled`). Widget design is applied to official custom and standard widgets.
 * @returns Processed widget data.
 */
const processWidgetByCategory = (
  params: ProcessWidgetByCategoryParams,
): {
  fusionWidgetType: FusionWidgetType;
  customWidgetType: string;
  dataOptions: WidgetDataOptions;
  styleOptions: WidgetStyleOptions;
  customOptions?: Record<string, unknown>;
} => {
  const { category, panels, widgetDto, variantColors, isWidgetDesignEnabled } = params;

  switch (category.type) {
    case 'unsupported-custom':
      // Widget design is already applied in processUnsupportedCustomWidget
      return processUnsupportedCustomWidget({
        originalType: category.originalType,
        panels,
        widgetStyle: widgetDto.style,
        variantColors,
      });

    case 'official-custom': {
      const result = processOfficialCustomWidget({
        originalType: category.originalType,
        panels,
        widgetDto,
        variantColors,
      });
      // Apply widget design for official custom widgets
      const styleOptionsWithDesign = applyWidgetDesign({
        styleOptions: result.styleOptions,
        widgetStyle: widgetDto.style,
        isEnabled: isWidgetDesignEnabled,
      });
      return {
        ...result,
        styleOptions: styleOptionsWithDesign,
      };
    }

    case 'standard': {
      const result = processStandardWidget({
        fusionType: category.fusionType,
        panels,
        widgetStyle: widgetDto.style,
        widgetDto,
        variantColors,
      });
      // Apply widget design for standard widgets
      const styleOptionsWithDesign = applyWidgetDesign({
        styleOptions: result.styleOptions,
        widgetStyle: widgetDto.style,
        isEnabled: isWidgetDesignEnabled,
      });
      return {
        ...result,
        styleOptions: styleOptionsWithDesign,
      };
    }
  }
};

type BuildWidgetModelParams = {
  widgetDto: WidgetDto;
  fusionWidgetType: FusionWidgetType;
  customWidgetType: string;
  dataOptions: WidgetDataOptions;
  styleOptions: WidgetStyleOptions;
  customOptions?: Record<string, unknown>;
  panels: Panel[];
};

/**
 * Builds the final widget model from processed data.
 * Pure function that constructs the widget model.
 *
 * @param params - Parameters for building widget model: the source DTO (`widgetDto`), the output
 *   of the category processor (`fusionWidgetType`, `customWidgetType`, `dataOptions`,
 *   `styleOptions`, `customOptions`) and the panels the drilldown options and widget filters are
 *   read from.
 * @returns Complete widget model.
 */
const buildWidgetModel = (params: BuildWidgetModelParams): WidgetModel => {
  const {
    widgetDto,
    fusionWidgetType,
    customWidgetType,
    dataOptions,
    styleOptions,
    customOptions,
    panels,
  } = params;

  const drilldownOptions = extractDrilldownOptions(fusionWidgetType, panels);
  const filters = extractWidgetFilters(panels);
  const chartType = isChartFusionWidget(fusionWidgetType)
    ? getChartType(fusionWidgetType)
    : undefined;

  const jtdConfig = jumpToDashboardConfigFromWidgetDto(widgetDto);

  const narrativeConfig = extractWidgetNarrativeConfigFromDto(widgetDto.style?.narration);
  // Widget-level AI context is a top-level widget field (sibling to `style`/`metadata`), not part
  // of `style.narration`. Fold the trimmed, non-empty value into the narrative config so it reaches
  // the narrative request even when the widget has no other narration settings.
  const trimmedAiContext =
    typeof widgetDto.aiContext === 'string' ? widgetDto.aiContext.trim() : '';
  const widgetAiContext = trimmedAiContext || undefined;
  const mergedNarrativeConfig =
    narrativeConfig !== undefined || widgetAiContext !== undefined
      ? {
          ...narrativeConfig,
          ...(widgetAiContext !== undefined ? { aiContext: widgetAiContext } : {}),
        }
      : undefined;
  const config =
    mergedNarrativeConfig !== undefined ? { narrative: mergedNarrativeConfig } : undefined;

  // Merge the opaque DTO `customOptions` bag (persisted plugin runtime state)
  // under any category-specific options (e.g. Tabber's), which take precedence.
  const mergedCustomOptions =
    widgetDto.customOptions || customOptions
      ? { ...widgetDto.customOptions, ...customOptions }
      : undefined;

  return {
    ...DEFAULT_WIDGET_MODEL,
    oid: widgetDto.oid,
    title: widgetDto.title,
    dataSource: convertDataSource(widgetDto.datasource),
    description: widgetDto.desc || '',
    widgetType: getWidgetType(fusionWidgetType),
    chartType,
    customWidgetType,
    dataOptions,
    styleOptions,
    customOptions: mergedCustomOptions,
    drilldownOptions,
    filters,
    config,
    ...(jtdConfig ? { jtdConfig } : {}),
    ...(fusionWidgetType === 'filter'
      ? {
          // Cast rationale: WidgetStyle is a union across all widget types; the
          // fusionWidgetType === 'filter' guard selects the FilterWidgetDtoStyle member.
          filterWidgetData: extractFilterWidgetData(
            panels,
            widgetDto.style as FilterWidgetDtoStyle,
          ),
        }
      : {}),
  };
};

/**
 * Creates a {@link WidgetModel} from a widget DTO.
 *
 * @param widgetDto - The widget DTO to be converted to a widget model.
 * @param themeSettings - The theme settings to be used for the widget model.
 * @param appSettings - The application settings to be used for the widget model.
 * @returns The widget model.
 * @internal
 * @sisenseInternal
 */
export function fromWidgetDto(
  widgetDto: WidgetDto,
  // todo: remove after making palette-dependant colors calculation inside the chart component
  themeSettings?: CompleteThemeSettingsInternal,
  appSettings?: AppSettings,
): WidgetModel {
  const panels = attachDataSourceToPanels(widgetDto.metadata.panels, widgetDto.datasource);
  const category = categorizeWidget(widgetDto.type);
  const variantColors = getVariantColors(themeSettings);
  const widgetDesignEnabled = isWidgetDesignEnabled(appSettings);

  const processed = processWidgetByCategory({
    category,
    panels,
    widgetDto,
    variantColors,
    isWidgetDesignEnabled: widgetDesignEnabled,
  });

  return buildWidgetModel({
    widgetDto,
    panels,
    ...processed,
  });
}

/**
 * Creates a {@link WidgetModel} from a {@link ChartWidgetProps}.
 *
 * @param chartWidgetProps - The ChartWidgetProps to be converted to a widget model.
 * @returns WidgetModel.
 * @internal
 */
export function fromChartWidgetProps(chartWidgetProps: ChartWidgetProps): WidgetModel {
  const widgetModel: WidgetModel = {
    ...DEFAULT_WIDGET_MODEL,
    ...chartWidgetProps,
    filters: (chartWidgetProps.filters as Filter[]) || [], // typecast because of FilterRelation tmp incompatibility
    widgetType: 'chart',
  };

  return widgetModel;
}

/**
 * Creates a {@link WidgetModel} from a {@link PivotTableWidgetProps}.
 *
 * @param pivotTableWidgetProps - The PivotTableWidgetProps to be converted to a widget model.
 * @returns WidgetModel.
 * @internal
 */
export function fromPivotTableWidgetProps(
  pivotTableWidgetProps: PivotTableWidgetProps,
): WidgetModel {
  const widgetModel: WidgetModel = {
    ...DEFAULT_WIDGET_MODEL,
    ...pivotTableWidgetProps,
    filters: (pivotTableWidgetProps.filters as Filter[]) || [], // typecast because of FilterRelation tmp incompatibility
    widgetType: 'pivot',
  };

  return widgetModel;
}

/**
 * Creates a {@link WidgetModel} from a {@link TextWidgetProps}.
 *
 * @param textWidgetProps - The TextWidgetProps to be converted to a widget model.
 * @returns WidgetModel.
 * @internal
 */
export function fromTextWidgetProps(textWidgetProps: TextWidgetProps): WidgetModel {
  const widgetModel: WidgetModel = {
    ...DEFAULT_WIDGET_MODEL,
    styleOptions: textWidgetProps.styleOptions,
    widgetType: 'text',
  };

  return widgetModel;
}

/**
 * Creates a {@link WidgetModel} from a {@link NarrativeWidgetProps}.
 *
 * @param narrativeWidgetProps - The NarrativeWidgetProps to be converted to a widget model.
 * @returns WidgetModel.
 * @internal
 */
export function fromNarrativeWidgetProps(narrativeWidgetProps: NarrativeWidgetProps): WidgetModel {
  return {
    ...DEFAULT_WIDGET_MODEL,
    title: narrativeWidgetProps.title ?? '',
    styleOptions: narrativeWidgetProps.styleOptions ?? {},
    widgetType: 'narrative',
  };
}

/**
 * Creates a {@link WidgetModel} from a {@link FilterWidgetProps} — the inverse of
 * {@link toFilterWidgetProps}.
 *
 * The widget's own dimension filters become the model `filters` (the DTO `filters` panel);
 * `parentFilters` is used only when `dimensionFilters` is not set. The control styling moves from
 * `styleOptions.control` to `filterWidgetData`, leaving the container style in `styleOptions`.
 * Runtime-only props (`filter`, `onChange`, `excludedDateLevels`, …) are not part of the model.
 *
 * @param filterWidgetProps - The FilterWidgetProps to be converted to a widget model.
 * @returns WidgetModel.
 * @internal
 */
export function fromFilterWidgetProps(filterWidgetProps: FilterWidgetProps): WidgetModel {
  const { control, ...containerStyleOptions } = filterWidgetProps.styleOptions ?? {};
  const ownFilters = filterWidgetProps.dimensionFilters ?? filterWidgetProps.parentFilters ?? [];
  /* Every dimension, each with its own settings — a widget without `dimensions` as the list of the
     one its top-level props describe; the top-level fields are the first one's, as the DTO style
     mirrors it. A widget with no dimension yet has none to write. */
  const given = getFilterWidgetDimensions(filterWidgetProps);
  const withAttribute = given.filter((dimension) => !!dimension.attribute.expression);
  const dimensions = withAttribute.length
    ? withAttribute.map(fromFilterWidgetDimension)
    : undefined;
  /* With no dimension picked, the first one given — an explicit empty one included — not the
     top-level `attribute`, which a widget with `dimensions` does not read. */
  const first = dimensions?.[0] ?? fromFilterWidgetDimension(given[0]);

  return {
    ...DEFAULT_WIDGET_MODEL,
    title: filterWidgetProps.title ?? '',
    dataSource: filterWidgetProps.dataSource ?? DEFAULT_WIDGET_MODEL.dataSource,
    filters: [...ownFilters],
    styleOptions: containerStyleOptions,
    widgetType: 'filter',
    filterWidgetData: {
      ...first,
      ...(control ? { controlStyleOptions: control } : {}),
      ...(dimensions ? { dimensions } : {}),
      /* Written as the header reads — off unless set — so a host that still tells a legacy widget
         by an absent `showTitle` reads the saved widget as the row it is. */
      showTitle: filterWidgetProps.showTitleInViewMode ?? false,
    },
  };
}

/**
 * One dimension's model data, from its props.
 *
 * @param dimension - The dimension's props.
 * @returns The dimension's model data.
 */
function fromFilterWidgetDimension(dimension: FilterWidgetDimension): FilterWidgetDimensionData {
  const filterType = dimension.filterType ?? 'members';
  return {
    attribute: dimension.attribute,
    filterType,
    isMultiselect: dimension.isMultiselect ?? true,
    ...(dimension.timeFrames ? { timeFrames: [...dimension.timeFrames] } : {}),
    ...(filterType === 'period' && dimension.showAsChips === true ? { showAsChips: true } : {}),
    ...(filterType === 'rank' && dimension.rankBy ? { rankBy: dimension.rankBy } : {}),
  };
}

/**
 * Creates a {@link WidgetModel} from a {@link CustomWidgetProps}.
 *
 * @param customWidgetProps - The CustomWidgetProps to be converted to a widget model.
 * @returns WidgetModel.
 * @internal
 */
export function fromCustomWidgetProps(customWidgetProps: CustomWidgetProps): WidgetModel {
  const widgetModel: WidgetModel = {
    ...DEFAULT_WIDGET_MODEL,
    ...customWidgetProps,
    filters: (customWidgetProps.filters as Filter[]) || [],
    widgetType: 'custom',
  };

  return widgetModel;
}

/**
 * Creates a {@link WidgetModel} from a {@link WidgetProps}.
 *
 * @param widgetProps - The WidgetProps to be converted to a widget model.
 * @returns WidgetModel.
 * @internal
 * @sisenseInternal
 */
export function fromWidgetProps(widgetProps: WidgetProps): WidgetModel {
  if (isChartWidgetProps(widgetProps)) {
    return withOid(widgetProps.id)(fromChartWidgetProps(widgetProps));
  }
  if (isPivotTableWidgetProps(widgetProps)) {
    return withOid(widgetProps.id)(fromPivotTableWidgetProps(widgetProps));
  }
  if (isTextWidgetProps(widgetProps)) {
    return withOid(widgetProps.id)(fromTextWidgetProps(widgetProps));
  }
  if (isNarrativeWidgetProps(widgetProps)) {
    return withOid(widgetProps.id)(fromNarrativeWidgetProps(widgetProps));
  }
  if (isCustomWidgetProps(widgetProps)) {
    return withOid(widgetProps.id)(fromCustomWidgetProps(widgetProps));
  }
  if (isFilterWidgetProps(widgetProps)) {
    return withOid(widgetProps.id)(fromFilterWidgetProps(widgetProps));
  }

  throw new TranslatableError('errors.otherWidgetTypesNotSupported');
}

function withOid(oid: string): (widgetModel: WidgetModel) => WidgetModel {
  return (widgetModel: WidgetModel) => ({
    ...widgetModel,
    oid,
  });
}

/**
 * Translates a {@link WidgetModel} to {@link WidgetDto}.
 *
 * @param widgetModel - The WidgetModel to be converted to a widgetDto.
 * @param dataSource - The full datasource details.
 * @param themeSettings - The theme settings to be used for the widget design.
 * @param appSettings - The application settings to be used for the widget design.
 * @returns WidgetDto.
 *
 * @sisenseInternal
 */
export function toWidgetDto(
  widgetModel: WidgetModel,
  dataSource?: JaqlDataSourceForDto,
  themeSettings?: CompleteThemeSettingsInternal,
  appSettings?: AppSettings,
): WidgetDto {
  const datasource = dataSource ?? convertJaqlDataSourceForDto(widgetModel.dataSource);
  const isLive = Boolean(datasource.live);
  if (!datasource.id || (!isLive && !datasource.address)) {
    throw new IncompleteWidgetTypeError('dataSource');
  }

  const chartType = widgetModel.chartType;
  const fusionWidgetType = getFusionWidgetType(
    widgetModel.widgetType,
    chartType,
    widgetModel.customWidgetType,
  );
  let style: WidgetStyle = {};
  // TODO: For some reason TreeMap, Sunburst (and maybe others) are not include subtype in the styleOptions
  let subtype: string = (widgetModel.styleOptions as IndicatorWidgetStyle).subtype || '';

  const panels: Panel[] = [];
  if (isPivotWidget(widgetModel.widgetType)) {
    const pivotDataOptions = widgetModel.dataOptions as PivotTableDataOptions;
    panels.push(...toPivotTablePanels(pivotDataOptions));
    subtype = subtype || 'pivot2';
    style = toPivotTableWidgetStyle(widgetModel.styleOptions, pivotDataOptions.grandTotals);
  } else if (isTextWidget(widgetModel.widgetType)) {
    const textStyleOptions = widgetModel.styleOptions as TextWidgetStyleOptions;
    subtype = 'richtexteditor';
    style = {
      content: {
        html: textStyleOptions.html,
        vAlign: textStyleOptions.vAlign,
        bgColor: textStyleOptions.bgColor,
        textAlign: 'center',
      },
    };
  } else if (isNarrativeWidget(widgetModel.widgetType)) {
    // The widget runs no query; its one style key is the automatic height, and the container
    // design is appended below. The generated narrative never survives a reload.
    subtype = 'dashboardnarrative';
    style = toNarrativeWidgetStyle(widgetModel.styleOptions);
  } else if (isCustomWidget(widgetModel.widgetType)) {
    panels.push(...toCustomWidgetPanels(widgetModel.dataOptions as GenericDataOptions));
    if (widgetModel.customWidgetType && isSupportedPluginCsdkWidget(widgetModel.customWidgetType)) {
      // Officially-supported plugin widgets (e.g. Tabber) round-trip through a dedicated
      // DTO shape: the Fusion type doubles as the subtype, and the CSDK style + custom
      // options are re-encoded into the Fusion DTO style — opaque pass-through is invalid.
      subtype = fusionWidgetType;
      style = toTabberWidgetStyle(
        (widgetModel.styleOptions ?? {}) as TabberButtonsWidgetStyleOptions,
        (widgetModel.customOptions ?? { tabNames: [] }) as TabberButtonsWidgetCustomOptions,
      );
    } else {
      // Custom-widget styles are plugin-defined; pass through opaquely.
      style = (widgetModel.styleOptions as unknown as WidgetStyle) ?? {};
    }
  } else if (widgetModel.widgetType === 'filter') {
    // Inverse of the filter branch of fromWidgetDto: the attribute is the single
    // `dimension` panel item, the rest of filterWidgetData lives in the DTO style.
    const filterWidgetData = getFilterWidgetData(widgetModel);
    /* Every dimension, each item with its own settings; the style mirrors the first. A widget
       still in the form saved before several dimensions — one dimension, no `showTitle` — is
       written back in that form, the style alone: nothing is migrated that was not edited. */
    const dimensions = filterWidgetData.dimensions ?? [filterWidgetData];
    const isStoredBeforeSeveral =
      dimensions.length === 1 && filterWidgetData.showTitle === undefined;
    panels.push(
      ...toFilterWidgetPanels(
        dimensions.map((dimension) => ({
          attribute: dimension.attribute,
          ...(isStoredBeforeSeveral ? {} : { settings: toFilterWidgetDtoItemSettings(dimension) }),
        })),
      ),
    );
    subtype = 'filter';
    style = toFilterWidgetDtoStyle(filterWidgetData);
  } else if (!chartType) {
    throw new Error('Chart type is required');
  } else if (chartType === 'line') {
    panels.push(...toLinePanels(widgetModel.dataOptions as CartesianChartDataOptions));
    subtype = subtype || 'line/basic';
    style = toLineWidgetStyle(widgetModel.styleOptions as LineStyleOptions);
  } else if (chartType === 'area') {
    panels.push(...toAreaPanels(widgetModel.dataOptions as CartesianChartDataOptions));
    subtype = subtype || 'area/basic';
    style = toAreaWidgetStyle(
      widgetModel.styleOptions as AreaStyleOptions,
      subtype as WidgetSubtype,
    );
  } else if (chartType === 'bar') {
    panels.push(...toBarPanels(widgetModel.dataOptions as CartesianChartDataOptions));
    subtype = subtype || 'bar/classic';
    style = toBarWidgetStyle(
      widgetModel.styleOptions as StackableStyleOptions,
      subtype as WidgetSubtype,
    );
  } else if (chartType === 'column') {
    panels.push(...toColumnPanels(widgetModel.dataOptions as CartesianChartDataOptions));
    subtype = subtype || 'column/classic';
    style = toColumnWidgetStyle(
      widgetModel.styleOptions as StackableStyleOptions,
      subtype as WidgetSubtype,
    );
  } else if (chartType === 'polar') {
    panels.push(...toPolarPanels(widgetModel.dataOptions as CartesianChartDataOptions));
    const polarSubtypeToWidgetSubtype: Record<string, string> = {
      'polar/column': 'column/polar',
      'polar/area': 'area/polar',
      'polar/line': 'line/polar',
    };
    const polarSubtype = (widgetModel.styleOptions as PolarStyleOptions).subtype;
    subtype = (polarSubtype && polarSubtypeToWidgetSubtype[polarSubtype]) || 'column/polar';
    style = toPolarWidgetStyle(widgetModel.styleOptions as PolarStyleOptions);
  } else if (chartType === 'table') {
    panels.push(...toTablePanels(widgetModel.dataOptions as TableDataOptionsInternal));
    subtype = 'tablewidget';
    style = toTableWidgetStyle(widgetModel.styleOptions as TableStyleOptions);
  } else if (chartType === 'indicator') {
    panels.push(...toIndicatorPanels(widgetModel.dataOptions as IndicatorChartDataOptions));
    subtype = subtype || 'indicator/numeric';
    style = toIndicatorWidgetStyle(widgetModel.styleOptions as IndicatorStyleOptions);
  } else if (chartType === 'pie') {
    panels.push(...toPiePanels(widgetModel.dataOptions as CategoricalChartDataOptions));
    subtype = subtype || 'pie/basic';
    style = toPieWidgetStyle(widgetModel.styleOptions as PieStyleOptions);
  } else if (chartType === 'funnel') {
    panels.push(...toFunnelPanels(widgetModel.dataOptions as CategoricalChartDataOptions));
    subtype = subtype || 'chart/funnel';
    style = toFunnelWidgetStyle(widgetModel.styleOptions as FunnelStyleOptions);
  } else if (chartType === 'treemap') {
    panels.push(...toTreemapPanels(widgetModel.dataOptions as CategoricalChartDataOptions));
    subtype = subtype || chartType;
    style = toTreemapWidgetStyle(widgetModel.styleOptions as TreemapStyleOptions);
  } else if (chartType === 'sankey') {
    panels.push(...toSankeyPanels(widgetModel.dataOptions as SankeyChartDataOptions));
    subtype = subtype || chartType;
    style = toSankeyWidgetStyle(widgetModel.styleOptions as SankeyStyleOptions);
  } else if (chartType === 'kpi') {
    const kpiDataOptions = widgetModel.dataOptions as KpiChartDataOptions;
    panels.push(...toKpiPanels(kpiDataOptions));
    // A `'target'` comparison whose goal cannot be saved is written as no comparison.
    const comparisonType =
      kpiDataOptions.comparison?.type === 'target' &&
      !isSerializableKpiTarget(kpiDataOptions.comparison)
        ? undefined
        : kpiDataOptions.comparison?.type;
    subtype = subtype || kpiSubtypeOfComparisonType(comparisonType);
    style = toKpiWidgetStyle(widgetModel.styleOptions as KpiStyleOptions, kpiDataOptions.valueMode);
  } else if (chartType === 'sunburst') {
    panels.push(...toSunburstPanels(widgetModel.dataOptions as CategoricalChartDataOptions));
    subtype = subtype || chartType;
    style = toSunburstWidgetStyle(widgetModel.styleOptions as SunburstStyleOptions);
  } else if (chartType === 'scatter') {
    panels.push(...toScatterPanels(widgetModel.dataOptions as ScatterChartDataOptions));
    subtype = subtype || 'bubble/scatter';
    style = toScatterWidgetStyle(widgetModel.styleOptions as ScatterStyleOptions);
  } else if (chartType === 'boxplot') {
    const boxplotDataOptions = widgetModel.dataOptions as BoxplotChartDataOptions;
    panels.push(...toBoxplotPanels(boxplotDataOptions));
    subtype = subtype || 'boxplot/full';
    style = toBoxplotWidgetStyle(
      widgetModel.styleOptions as BoxplotStyleOptions,
      boxplotDataOptions.boxType,
      boxplotDataOptions.outliersEnabled,
    );
  } else if (chartType === 'scattermap') {
    const scattermapStyleOptions = widgetModel.styleOptions as ScattermapStyleOptions;
    panels.push(
      ...toScattermapPanels(
        widgetModel.dataOptions as ScattermapChartDataOptions,
        scattermapStyleOptions.markers?.size,
      ),
    );
    // Scattermap DTO always uses the `map/scatter` subtype; the `'scattermap'`
    // subtype picked up from styleOptions is the CSDK chart-subtype, not the DTO one.
    subtype = 'map/scatter';
    style = toScattermapWidgetStyle(scattermapStyleOptions);
  } else if (chartType === 'areamap') {
    const areamapStyleOptions = widgetModel.styleOptions as AreamapStyleOptions;
    panels.push(...toAreamapPanels(widgetModel.dataOptions as AreamapChartDataOptions));
    subtype = toAreamapSubtype(areamapStyleOptions.mapType);
  } else if (chartType === 'calendar-heatmap') {
    panels.push(
      ...toCalendarHeatmapPanels(widgetModel.dataOptions as CalendarHeatmapChartDataOptions),
    );
    // Calendar heatmap DTO uses `heatmap` as both `type` and `subtype`; the CSDK
    // styleOptions.subtype (`'calendar-heatmap/split' | 'calendar-heatmap/continuous'`)
    // is the chart-subtype, not the DTO one, and is encoded in style flags instead.
    subtype = 'heatmap';
    style = toCalendarHeatmapWidgetStyle(widgetModel.styleOptions as CalendarHeatmapStyleOptions);
  } else {
    throw new UnsupportedChartTypeError(chartType);
  }
  const filterItems = (widgetModel.filters || []).map((filter) => filter.jaql());
  panels.push({
    name: 'filters',
    items: filterItems,
  });

  const styleWithWidgetDesign = withWidgetDesign(
    style,
    widgetModel.styleOptions,
    themeSettings ?? getDefaultThemeSettings(),
    appSettings,
  );

  // `WidgetModel.config` spans every widget type; only the chart and pivot configs carry a narrative.
  const narrativeConfig =
    widgetModel.config && 'narrative' in widgetModel.config
      ? widgetModel.config.narrative
      : undefined;

  const styleWithDtoNarration = mergeWidgetStyleWithNarrativeForDto(
    styleWithWidgetDesign,
    narrativeConfig,
  );

  const widget: WidgetDto = {
    oid: widgetModel.oid || '',
    title: widgetModel.title,
    desc: widgetModel.description,
    datasource,
    type: fusionWidgetType,
    metadata: {
      panels,
    },
    style: styleWithDtoNarration,
    subtype,
    // Round-trip the widget-level AI context (a top-level widget field, not part of
    // `style.narration`) so it survives model→DTO conversion, e.g. when a widget is duplicated.
    ...(typeof narrativeConfig?.aiContext === 'string' && narrativeConfig.aiContext.trim()
      ? { aiContext: narrativeConfig.aiContext.trim() }
      : {}),
    // Custom-widget options round-trip opaquely through the DTO's `customOptions` bag.
    ...(isCustomWidget(widgetModel.widgetType) && widgetModel.customOptions
      ? { customOptions: widgetModel.customOptions }
      : {}),
  };
  return widget;
}
