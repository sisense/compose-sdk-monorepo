import type {
  BaseJaql,
  FormulaContext,
  FormulaJaql,
  Jaql,
  JaqlDataSource,
  JaqlSortDirection,
} from '@sisense/sdk-data';

import type { JtdConfigDto } from '@/domains/dashboarding/hooks/jtd/jtd-types';
import type {
  DashStyle,
  KpiCardStyleOptions,
  KpiChartDataOptions,
  KpiComparisonStyleOptions,
  KpiSparklineStyleOptions,
  KpiStyleOptions,
  KpiTitleStyleOptions,
  KpiValueMode,
  KpiValueStyleOptions,
  WidgetContainerStyleOptions,
} from '@/types';

import type { HierarchyId } from '../../../../domains/drilldown/hierarchy-model';
import type { LEGACY_DESIGN_TYPES } from '../../../../infra/themes/legacy-design-settings';
import type { FilterWidgetControlStyleOptions } from '../filter-widget/types';

/**
 * The type of a widget on a dashboard that is a variant of Cartesian widget.
 *
 * @public
 */
export type CartesianWidgetType =
  | 'chart/line'
  | 'chart/area'
  | 'chart/bar'
  | 'chart/column'
  | 'chart/polar';

/**
 * The type of a widget on a dashboard that is a variant of Categorical widget.
 *
 * @public
 */
export type CategoricalWidgetType = 'chart/pie' | 'chart/funnel' | 'treemap' | 'sunburst';

/**
 * The type of a widget on a dashboard that is a variant of tabular widget.
 *
 * @public
 */
export type TabularWidgetType = 'tablewidget' | 'tablewidgetagg' | 'pivot' | 'pivot2';

/**
 * The type of a widget on a dashboard that is a variant of text widget.
 *
 * @public
 */
export type TextWidgetType = 'richtexteditor';

/**
 * The type of a widget on a dashboard that is the AI dashboard narrative widget.
 * Maps to the `'narrative'` widget type in Compose SDK.
 *
 * @sisenseInternal
 */
export type NarrativeWidgetType = 'dashboardnarrative';

/**
 * The `type` of a plugin widget on a dashboard that Compose SDK renders itself, such as the tabber
 * (`'WidgetsTabber'`).
 *
 * @sisenseInternal
 */
export type FusionPluginWidgetType = 'WidgetsTabber';

/**
 * The type of a plugin widget in Compose SDK.
 * This represents the widget type used internally in CSDK components.
 */
export type CsdkPluginWidgetType = 'tabber-buttons';
/**
 * The type of a widget on a dashboard: a string such as `'chart/line'`.
 *
 * @sisenseInternal
 */
export type FusionWidgetType =
  | CartesianWidgetType
  | CategoricalWidgetType
  | 'chart/scatter'
  | 'indicator'
  | 'kpi'
  | 'sankey'
  | TabularWidgetType
  | 'chart/boxplot'
  | 'map/scatter'
  | 'map/area'
  | 'heatmap'
  | TextWidgetType
  | NarrativeWidgetType
  | FusionPluginWidgetType
  | 'filter'
  | string;

/**
 * The `subtype` of a widget on a dashboard: the variant of its {@link FusionWidgetType}, such as
 * `'line/spline'` or `'pie/donut'`. The DTO also accepts any other string.
 */
export type WidgetSubtype =
  | 'area/basic'
  | 'area/stacked'
  | 'area/stacked100'
  | 'area/spline'
  | 'area/stackedspline'
  | 'area/stackedspline100'
  | 'bar/classic'
  | 'bar/stacked'
  | 'bar/stacked100'
  | 'column/classic'
  | 'column/stackedcolumn'
  | 'column/stackedcolumn100'
  | 'line/basic'
  | 'line/spline'
  | 'pie/classic'
  | 'pie/donut'
  | 'pie/ring'
  | 'column/polar'
  | 'area/polar'
  | 'line/polar'
  | 'indicator/numeric'
  | 'indicator/gauge'
  | 'kpi/standard'
  | 'kpi/goal'
  | 'kpi/trend'
  | 'kpi/previous-period'
  | 'kpi/value'
  | 'bubble/scatter'
  | 'treemap'
  | 'sunburst'
  | 'boxplot/full'
  | 'boxplot/hollow'
  | 'map/scatter'
  | 'areamap/world'
  | 'areamap/usa'
  | 'richtexteditor';

/**
 * How dashboard filters reach a widget (`options.dashboardFiltersMode`): `filter` narrows the
 * widget's data to the selected members, `select` keeps all members and highlights the selected
 * ones.
 */
export enum WidgetDashboardFilterMode {
  FILTER = 'filter',
  SELECT = 'select',
}

/**
 * The data transfer object (DTO) containing info of a widget on a dashboard.
 *
 * This is the (not-comprehensive) structure of the response from the
 * `/api/v1/dashboards/${dashboardOid}/widgets/${widgetOid}` endpoint.
 *
 * @sisenseInternal
 */
export interface WidgetDto {
  oid: string;
  type: FusionWidgetType;
  subtype: WidgetSubtype | string;
  datasource: JaqlDataSource;
  metadata: {
    ignore?: FiltersIgnoringRules;
    panels: Panel[];
    drillHistory?: PanelItem[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
    usedFormulasMapping?: any;
  };
  drillToDashboardConfig?: JtdConfigDto;
  style: WidgetStyle;
  title: string;
  desc: string | null;
  /**
   * Widget-level designer AI context — authoritative guidance from the widget's designer on how to
   * narrate this widget. Stored as a top-level widget field (sibling to `style`/`metadata`), not
   * under `style.narration`. Folded into `config.narrative.aiContext` by the widget-model
   * translator and forwarded to the narrative request.
   */
  aiContext?: string;
  options?: {
    dashboardFiltersMode: `${WidgetDashboardFilterMode}`;
    selector: boolean;
    drillToAnywhere?: boolean;
    previousScrollerLocation?:
      | AutoZoomNavigatorScrollerLocation
      | EmptyAutoZoomNavigatorScrollerLocation;
    triggersDomready?: boolean;
    autoUpdateOnEveryChange?: boolean;
    hideFromWidgetList?: boolean;
    disableExportToCSV?: boolean;
    disableExportToImage?: boolean;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
    toolbarButton?: any;
    disallowSelector?: boolean;
    disallowWidgetTitle?: boolean;
    supportsHierarchies?: boolean;
    imageColumns?: number[];
  };
  /**
   * Custom-widget-specific runtime options bag, persisted across reloads for
   * custom (plugin) widgets. Round-trips opaquely between the Fusion DTO and the
   * CSDK widget model's `customOptions`.
   */
  customOptions?: Record<string, unknown>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  source?: any;
  owner?: string;
  userId?: string;
  created?: string;
  lastUpdated?: string;
  instanceType?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  selection?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  tags?: any;
  instanceid?: string;
  realTimeRefreshing?: boolean;
  dashboardid?: string;
  _dataSourcePermission?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  userAuth?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  _toDisableOptionsList?: any;
  _id?: string;
}

/**
 * The data transfer object (DTO) containing info of a hierarchy.
 *
 * This is the (not-comprehensive) structure of the response from the
 * `/api/elasticubes/hierarchies` endpoint.
 */
export interface HierarchyDto {
  _id: string;
  cubeId: string;
  title: string;
  // Note: using jaql type as it has the same structure as datasource column model
  levels: BaseJaql[];
}

/**
 * The scroll location of the navigator scroller / auto zoom feature.
 *
 * @public
 */
export type AutoZoomNavigatorScrollerLocation = {
  min: number;
  max: number;
};

type EmptyAutoZoomNavigatorScrollerLocation = {
  min: null;
  max: null;
};

/**
 * Checks that a saved navigator scroller location holds real bounds. Fusion stores
 * `{ min: null, max: null }` when the user never moved the scroller.
 *
 * @param scrollerLocation - The `options.previousScrollerLocation` of a widget DTO, if any.
 * @returns `true` when both `min` and `max` are set; `false` when the location is missing or empty.
 */
export function isValidScrollerLocation(
  scrollerLocation?: AutoZoomNavigatorScrollerLocation | EmptyAutoZoomNavigatorScrollerLocation,
): scrollerLocation is AutoZoomNavigatorScrollerLocation {
  return !!scrollerLocation && scrollerLocation.min !== null && scrollerLocation.max !== null;
}

/**
 * The legacy widget design settings stored under `style.widgetDesign`: background, spacing,
 * corners, shadow, border and title look of the widget container.
 */
export type WidgetDesign = {
  widgetBackgroundColor: string;
  widgetSpacing: keyof typeof LEGACY_DESIGN_TYPES;
  widgetCornerRadius: keyof typeof LEGACY_DESIGN_TYPES;
  widgetShadow: keyof typeof LEGACY_DESIGN_TYPES;
  widgetBorderEnabled: boolean;
  widgetBorderColor: string;
  widgetTitleColor: string;
  widgetTitleAlignment: keyof typeof LEGACY_DESIGN_TYPES;
  widgetTitleDividerEnabled: boolean;
  widgetTitleDividerColor: string;
  widgetTitleBackgroundColor: string;
};

/**
 * Which dashboard filters a widget ignores (`metadata.ignore`): all of them when `all` is `true`,
 * otherwise those whose IDs are in `ids`. The SDK does not read `dimensions`.
 */
export type FiltersIgnoringRules = {
  dimensions?: string[];
  ids: string[];
  all: boolean;
};

/**
 * One panel of a widget's metadata, such as `'categories'`, `'values'` or `'break by'`, with the
 * items (fields) placed in it.
 */
export type Panel = {
  name: string;
  items: PanelItem[];
};

type SeriesType = 'auto' | 'line' | 'spline' | 'areaspline' | 'bar' | 'area' | 'column';

interface DecimalAbbreviations {
  k: boolean;
  m: boolean;
  b: boolean;
  t: boolean;
}

/**
 * Where a currency symbol goes in a numeric mask: before (`pre`) or after (`post`) the number.
 */
export enum CurrencyPosition {
  PRE = 'pre',
  POST = 'post',
}

/**
 * The number format (`format.mask`) of a numeric panel item: decimals, abbreviations, thousands
 * separators, currency and percent.
 */
export type NumericMask = {
  isdefault?: boolean;
  abbreviations?: DecimalAbbreviations;
  decimals?: 'auto' | number | string;
  currency?: { symbol: string; position: CurrencyPosition };
  percent?: boolean;
  number?: { separated: boolean };
  separated?: boolean;
  type?: string;
  abbreviateAll?: boolean;
};

/**
 * The date format (`format.mask`) of a date panel item: one format string per date level, plus
 * `dateAndTime` for datetime fields.
 */
export type DatetimeMask = {
  isdefault?: boolean;
  years: string;
  quarters: string;
  months: string;
  weeks: string;
  minutes: string;
  seconds: string;
  days: string;
  type: string;
  dateAndTime?: string;
};

/**
 * The forecast and trend settings saved on a value panel item (`statisticalModels`). Translated
 * into Compose SDK forecast and trend data options by `translate-statistical-models.ts`.
 */
export type StatisticalModels = {
  forecast?: {
    isEnabled: boolean;
    isViewerDisabled: boolean;
    explainVariable: null;
    evaluation: {
      type: string;
      numLastPointsForEvaluation: number;
      ignoreLast: number;
    };
    forecastPeriod: number;
    confidence: number;
    modelType: 'en' | 'aa' | 'hw' | 'fb';
    boundaries: {
      upper: {
        isEnabled: boolean;
        value: number | null;
      };
      lower: {
        isEnabled: boolean;
        value: number | null;
      };
      isInt: {
        isEnabled: boolean;
      };
    };
    isAccessible: boolean;
  };
  trend?: {
    isEnabled: boolean;
    isViewerDisabled: boolean;
    trendType: 'linear' | 'logarithmic' | 'smooth' | 'local';
    ignoreAnomalies: boolean;
    trendOnForecast: boolean;
    compare: {
      isEnabled: boolean;
      period: string;
    };
    isAccessible: boolean;
  };
};

/**
 * One item of a widget panel: a field (dimension, measure or formula) with its JAQL, its format,
 * and the per-item options Fusion saves with it.
 */
export type PanelItem = {
  instanceid?: string;
  format?: {
    continuous?: boolean;
    /**
     * "Display Missing Values as Zeros" on a measure item. Translated for the `kpi` widget only,
     * where it becomes `treatNullDataAsZeros` of the `value` data option.
     */
    nullzero?: boolean;
    color?: PanelColorFormat;
    colorSecond?: PanelColorFormat;
    mask?: DatetimeMask | NumericMask;
    members?: PanelMembersFormat;
    subtotal?: boolean;
    databars?: boolean;
    width?: number;
    colorIndex?: number;
    /**
     * Marker-size range carried on the `size` panel item of a scattermap widget.
     * Fusion reads `items[0].format.size.min/max` and overwrites `style.markers.size.min/max`
     * at widget load — so this is the source of truth for rendered marker sizes.
     */
    size?: {
      min?: number;
      max?: number;
    };
  };
  jaql: WidgetJaql;
  /**
   * A filter widget dimension's own filter settings; a field it does not carry is read from the
   * widget's style.
   */
  filterWidget?: FilterWidgetDtoItemSettings;
  disabled?: boolean;
  y2?: boolean;
  parent?: PanelItem;
  through?: PanelItem;
  singleSeriesType?: SeriesType;
  categoriesSorting?: JaqlSortDirection;
  isColored?: boolean;
  geoLevel?: 'country' | 'state' | 'city';
  statisticalModels?: StatisticalModels;
  field?: {
    id: string;
    index: number;
  };
  panel?: string;
  hierarchies?: HierarchyId[];
  /** Fusion item handlers; the SDK does not read them, and keeps them on a rebuilt widget. */
  handlers?: unknown[];
};

type WidgetJaql = Jaql | SharedFormulaJaql;
/**
 * Checks whether a panel item's JAQL is a formula, including one that references shared formulas.
 *
 * @param jaql - The JAQL of a panel item.
 * @returns `true` when the JAQL carries a `formula`.
 */
export function isJaqlWithFormula(jaql: WidgetJaql): jaql is FormulaJaql | SharedFormulaJaql {
  return 'formula' in jaql;
}

type SharedFormulaJaql = FormulaJaql & {
  context?: Record<string, FormulaContext | SharedFormulaReferenceContext> | undefined;
};

/**
 * A shared formula as stored on the server: a formula JAQL plus the `oid` that formula contexts
 * reference it by.
 */
export type SharedFormulaDto = FormulaJaql & {
  oid: string;
};

/**
 * A formula context entry that points at a shared formula by its `oid` (`formulaRef`) instead of
 * inlining its JAQL.
 */
export type SharedFormulaReferenceContext = {
  formulaRef: string;
};

/**
 * Checks whether a formula context entry is a reference to a shared formula.
 *
 * @param context - One entry of a formula JAQL's `context`.
 * @returns `true` when the entry holds a `formulaRef` rather than an inline context.
 */
export function isSharedFormulaReferenceContext(
  context: FormulaContext | SharedFormulaReferenceContext,
): context is SharedFormulaReferenceContext {
  return 'formulaRef' in context;
}

/**
 * The color format of a panel item (`format.color`): a single color, a value range, or a set of
 * conditions.
 */
export type PanelColorFormat =
  | PanelColorFormatSingle
  | PanelColorFormatRange
  | PanelColorFormatConditional;

/**
 * Per-member color formatting stored on Fusion panel items (`format.members`).
 *
 * Used when translating Fusion DTOs into chart `seriesToColorMap` entries.
 */
export type PanelMembersFormat = Record<
  string,
  {
    /** Resolved member color (hex or CSS color string). */
    color: string;
    /**
     * Fusion flag that the member carries an explicit color value.
     * Distinct from `isHandPickedColor`: a member can be colored from the
     * auto palette without being user-picked.
     */
    colored?: boolean;
    /**
     * `true` when the user hand-picked the color in Fusion; `false` when it was
     * auto-assigned from the dashboard palette. Only hand-picked entries are
     * lifted into Sankey `seriesToColorMap`.
     */
    isHandPickedColor?: boolean;
    /** Whether this member is present in the current query result set. */
    inResultset?: boolean;
    /** Display title for the member value (may differ from the map key). */
    title?: string;
  }
>;

/**
 * A panel item color format with one color, given directly or as an index into the palette.
 */
export type PanelColorFormatSingle = {
  type: 'color';
  color?: string;
  colorIndex?: number;
  isHandPickedColor?: boolean;
};

/**
 * A panel item color format that colors values along a gradient between a min and a max color.
 */
export type PanelColorFormatRange = {
  type: 'range';
  steps: number;
  rangeMode: 'min' | 'max' | 'both' | 'auto';
  min?: string;
  max?: string;
  minvalue?: string | null;
  midvalue?: string | null;
  maxvalue?: string | null;
};

/**
 * A panel item color format that colors values by comparing them with a list of conditions.
 */
export type PanelColorFormatConditional = {
  type: 'condition';
  conditions: PanelColorFormatCondition[];
};

/**
 * One condition of a conditional color format, with a constant or a JAQL expression to compare
 * against.
 */
export type PanelColorFormatCondition =
  | PanelColorFormatConditionSimple
  | PanelColorFormatConditionJaql;

/**
 * A color condition that compares a value with a constant, given as a string.
 */
export type PanelColorFormatConditionSimple = {
  color: string;
  expression: string;
  operator: PanelColorFormatConditionOperator;
};

/**
 * A color condition that compares a value with the result of a JAQL expression.
 */
export type PanelColorFormatConditionJaql = {
  color: string;
  expression: { jaql: Jaql };
  operator: PanelColorFormatConditionOperator;
};

/**
 * The comparison operator of a color condition. Fusion stores both the symbol (`≤`) and the ASCII
 * (`<=`) spelling.
 */
export type PanelColorFormatConditionOperator =
  | '<'
  | '>'
  | '≤'
  | '<='
  | '≥'
  | '>='
  | '='
  | '≠'
  | '!=';

type LabelsStyle = {
  enabled: boolean;
  rotation: number;
  /** Custom rotation in degrees from Fusion design panel. Overrides rotation when set. */
  customRotation?: number | null;
  /** Text prepended to each value label. */
  prefix?: string;
  /** Text appended to each value label. */
  suffix?: string;
  /** Text color of each value label. */
  color?: string | null;
  /** Font size of each value label in pixels. */
  fontSize?: number | null;
  /** Font style of each value label. */
  fontStyle?: 'normal' | 'italic';
  /** Background color behind each value label. */
  backgroundColor?: string | null;
  /** Padding in pixels around value label text when background color is set. */
  backgroundPadding?: number | null;
  /** Border color around each value label. */
  borderColor?: string | null;
  /** Border width in pixels when border color is set. */
  borderWidth?: number | null;
  /** Border radius in pixels when border color is set. */
  borderRadius?: number | null;
  /** Horizontal offset of value labels in pixels. */
  xOffset?: number | null;
  /** Vertical offset of value labels in pixels. */
  yOffset?: number | null;
  labels?: {
    enabled?: boolean;
    stacked?: boolean;
    stackedPercentage?: boolean;
    types?: {
      count?: boolean;
      percentage?: boolean;
      relative?: boolean;
      totals?: boolean;
    };
  };
};

type AxisTitleStyle = {
  enabled: boolean;
  text?: string;
};

/**
 * The style of one axis of a Cartesian, scatter or boxplot widget: visibility, ticks, labels,
 * title, grid lines, scale and interval.
 */
export type AxisStyle = {
  inactive?: boolean;
  enabled: boolean;
  ticks: boolean;
  labels: LabelsStyle;
  title?: AxisTitleStyle;
  gridLines: boolean;
  isIntervalEnabled: boolean;
  logarithmic?: boolean;
  min?: number | null;
  max?: number | null;
  intervalJumps?: number;
  x2Title?: AxisTitleStyle;
};

type BaseWidgetStyle = {
  legend: {
    position: string;
    enabled: boolean;
    /** Text color of legend items. */
    color?: string | null;
    /** Font size of legend items in pixels. */
    fontSize?: number | null;
    /** Font style of legend items. */
    fontStyle?: 'normal' | 'italic';
  };
  navigator: {
    enabled: boolean;
  };
};

type DataLimits = {
  categoriesCapacity?: number;
  seriesCapacity?: number;
};

/**
 * The DTO style of a Cartesian widget (line, area, bar, column).
 */
export type CartesianWidgetStyle = BaseWidgetStyle &
  WidgetContainerStyleOptions & {
    seriesLabels: LabelsStyle;
    xAxis: AxisStyle & {
      x2Title?: AxisTitleStyle;
    };
    yAxis: AxisStyle;
    y2Axis?: AxisStyle;
    lineWidth?: {
      width: string;
      /** Custom line width in px from Fusion design panel. Overrides width when \> 0. */
      customWidth?: number | null;
    };
    /** CSDK-compatible line stroke options (e.g. DashStyle, width from styleOptions.line). */
    line?: {
      dashStyle?: DashStyle;
      width?: number;
    };
    /** Fusion design-panel dash style token (`lineType`). Maps to CSDK `line.dashStyle`; not curve line type (straight/smooth). */
    lineStyle?: {
      lineType?: string;
    };
    markers?: {
      enabled: boolean;
      size: number | string;
      fill: string;
    };
    dataLimits?: DataLimits;
  };

/**
 * The DTO style of a polar widget.
 */
export type PolarWidgetStyle = BaseWidgetStyle &
  WidgetContainerStyleOptions & {
    categories?: AxisStyle;
    axis?: AxisStyle;
    dataLimits?: DataLimits;
    seriesLabels: LabelsStyle;
  };

type ScatterMarkerSize = {
  defaultSize: number;
  min: number;
  max: number;
};

/**
 * The DTO style of a scatter widget.
 */
export type ScatterWidgetStyle = BaseWidgetStyle &
  WidgetContainerStyleOptions & {
    seriesLabels: LabelsStyle;
    xAxis: AxisStyle;
    yAxis: AxisStyle;
    markerSize?: ScatterMarkerSize;
    dataLimits?: DataLimits;
  };

/**
 * The DTO style of a funnel widget.
 */
export type FunnelWidgetStyle = BaseWidgetStyle &
  WidgetContainerStyleOptions & {
    size: string;
    type: string;
    direction: string;
    labels: {
      enabled: boolean;
      categories: boolean;
      percent: boolean;
      value: boolean;
      decimals: boolean;
      rotation?: number;
      customRotation?: number | null;
      prefix?: string;
      suffix?: string;
      /** Text color of categorical value labels. */
      labelColor?: string | null;
      fontSize?: number | null;
      fontStyle?: 'normal' | 'italic';
      backgroundColor?: string | null;
      backgroundPadding?: number | null;
      borderColor?: string | null;
      borderWidth?: number | null;
      borderRadius?: number | null;
      xOffset?: number | null;
      yOffset?: number | null;
    };
  };

/**
 * The DTO style of a pie widget.
 */
export type PieWidgetStyle = BaseWidgetStyle &
  WidgetContainerStyleOptions & {
    labels: {
      enabled: boolean;
      categories: boolean;
      percent: boolean;
      value: boolean;
      decimals: boolean;
      rotation?: number;
      customRotation?: number | null;
      prefix?: string;
      suffix?: string;
      /** Text color of categorical value labels. */
      labelColor?: string | null;
      fontSize?: number | null;
      fontStyle?: 'normal' | 'italic';
      backgroundColor?: string | null;
      backgroundPadding?: number | null;
      borderColor?: string | null;
      borderWidth?: number | null;
      borderRadius?: number | null;
      xOffset?: number | null;
      yOffset?: number | null;
    };
    dataLimits?: DataLimits;
    convolution?: {
      enabled?: boolean;
      independentSlicesCount?: number;
      minimalIndependentSlicePercentage?: number;
      selectedConvolutionType?: 'byPercentage' | 'bySlicesCount';
    };
  };

/**
 * The DTO style of a custom (plugin) widget. Its shape belongs to the plugin, so it is untyped.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type CustomWidgetStyle = any;

/**
 * The DTO style of a table widget (`tablewidget` / `tablewidgetagg`).
 */
export type TableWidgetStyle = {
  'colors/columns': boolean;
  'colors/headers': boolean;
  'colors/rows': boolean;
  'width/content': boolean;
  'width/window': boolean;
  /** Whether long column titles wrap onto several lines. Fusion treats a missing value as off. */
  'wordwrap/headers'?: boolean;
  /** Whether long cell values wrap onto several lines. Fusion treats a missing value as off. */
  'wordwrap/rows'?: boolean;
  pageSize: number;
  /**
   * Borders mode. Fusion edits these as a radio group, so at most one is `true`:
   * `all` - every border, `grid` - inner borders only, `rows` - horizontal borders and the outer
   * frame, `columns` - vertical borders and the outer frame.
   */
  'borders/all'?: boolean;
  'borders/grid'?: boolean;
  'borders/rows'?: boolean;
  'borders/columns'?: boolean;
  /**
   * Whether the widget grows to fit all rows of the current page. Fusion treats a missing value
   * as enabled.
   */
  automaticHeight?: boolean;
  /**
   * Live table UI state written by Fusion's table widget. `colResize.columns` is the
   * authoritative source of on-screen column widths — unlike `panels.items[].colSize`
   * (a write-once snapshot that goes stale once a column is disabled/re-enabled), it's
   * kept in sync with the table's currently visible columns.
   */
  tableState?: {
    colResize?: {
      /** Pixel widths (e.g. `'84.3906px'`), one per visible column, in display order. */
      columns: string[];
      /**
       * Total table width in pixels at resize time. Fusion renders each column as
       * `(columnPx / sum(columns)) × tableSize`, so this must stay in sync with the
       * sum of `columns` for absolute pixel rendering.
       */
      tableSize?: number;
    };
  };
};

/**
 * The DTO style of an indicator widget, with the gauge and numeric variants' settings.
 */
export type IndicatorWidgetStyle = WidgetContainerStyleOptions & {
  'indicator/gauge': {
    subtype: string;
    skin: string;
    components: {
      ticks: {
        inactive: boolean;
        enabled: boolean;
      };
      labels: {
        inactive: boolean;
        enabled: boolean;
      };
      title: {
        inactive: boolean;
        enabled: boolean;
      };
      secondaryTitle: {
        inactive: boolean;
        enabled: boolean;
      };
    };
  };
  'indicator/numeric': {
    subtype: string;
    skin: '1' | '2';
    components: {
      title: {
        inactive: boolean;
        enabled: boolean;
      };
      icon: {
        inactive: boolean;
        enabled: boolean;
      };
      secondaryTitle: {
        inactive: boolean;
        enabled: boolean;
      };
    };
  };
  skin: '1' | '2' | 'vertical' | 'horizontal';
  subtype: 'simple' | 'bar' | 'round';
  'indicator/pictogram': {};
  components: {
    ticks: {
      inactive: boolean;
      enabled: boolean;
    };
    labels: {
      inactive: boolean;
      enabled: boolean;
    };
    title: {
      inactive: boolean;
      enabled: boolean;
    };
    secondaryTitle: {
      inactive: boolean;
      enabled: boolean;
    };
  };
};

/**
 * The DTO style of a treemap widget: which level titles show and what the tooltip includes.
 */
export type TreemapWidgetStyle = {
  'title/1': boolean;
  'title/2': boolean;
  'title/3': boolean;
  'tooltip/contribution': boolean;
  'tooltip/value': boolean;
};

/**
 * The DTO style of a sunburst widget: legend and tooltip settings.
 */
export type SunburstWidgetStyle = {
  'legend/enabled': boolean;
  'legend/position': 'top' | 'bottom' | 'left' | 'right';
  'tooltip/contribution': boolean;
  'tooltip/value': boolean;
};

/**
 * The DTO style of a sankey widget: orientation, node layout and link look.
 */
export type SankeyWidgetStyle = {
  orientation?: 'horizontal' | 'vertical';
  nodeAlignment?: 'top' | 'center' | 'bottom';
  curveFactor?: number;
  linkOpacity?: number;
  nodeWidth?: number;
  nodePadding?: number;
  minLinkWidth?: number;
};

/**
 * DTO style for the `'kpi'` Fusion widget type. Mirrors {@link KpiStyleOptions} group for
 * group, plus `valueMode`, which is a data option with nowhere else to live (see the field's
 * own note).
 *
 * Each group is carried whole rather than narrowed to the fields the Design tab can edit. A
 * missing control is a reason not to *offer* a field, not a reason to discard one an SDK
 * author set: dropping it here would silently erase, say, a `comparison.color` inversion for a
 * "down is good" metric the first time the widget was saved from Fusion. Fusion passes
 * `widget.style` to the chart verbatim, so the extra fields take effect there too.
 *
 * Which fields have a Design control is documented on the controls themselves; as of now only
 * `value.conditionalIcons` and `comparison.conditionalIcons` have none. `card`'s border, corner
 * radius and background are set by Fusion's generic Widget Design Styling feature rather than a
 * KPI-specific control.
 */
export type KpiWidgetStyle = {
  layout?: 'standard' | 'comparison-first';
  /**
   * Which number the card headlines when a `category` is set: the last bucket, or an aggregate
   * over the whole period. This is a {@link KpiChartDataOptions} field rather than a style one —
   * it changes the value queried, not how it looks — but it has no Fusion panel to live in and
   * a single Design-tab control fits it, so it is persisted here and lifted back into the data
   * options on the way out. Same treatment `boxType` / `outliersEnabled` get for boxplot.
   */
  valueMode?: KpiValueMode;
  value?: KpiValueStyleOptions;
  title?: KpiTitleStyleOptions;
  sparkline?: KpiSparklineStyleOptions;
  comparison?: KpiComparisonStyleOptions;
  card?: KpiCardStyleOptions;
};

/**
 * The DTO style of a boxplot widget: axes, whisker type and outliers.
 */
export type BoxplotWidgetStyle = WidgetContainerStyleOptions & {
  seriesLabels?: LabelsStyle;
  dataLimits?: DataLimits;
  xAxis: AxisStyle;
  yAxis: AxisStyle;
  whisker: {
    'whisker/iqr': boolean;
    'whisker/extremums': boolean;
    'whisker/deviation': boolean;
  };
  outliers: {
    enabled: boolean;
  };
};

/**
 * The DTO style of a scattermap widget: marker fill and size range.
 */
export type ScattermapWidgetStyle = WidgetContainerStyleOptions & {
  markers: {
    fill: 'filled' | 'filled-light' | 'hollow' | 'hollow-bold';
    size: {
      defaultSize: number;
      min: number;
      max: number;
      /**
       * Fusion-internal UI state / slider bounds. Not read by the renderer but
       * present on widgets produced by the Fusion wizard, so they are included
       * when writing the DTO so round-trips keep them intact.
       */
      inactive?: boolean;
      lowest?: number;
      highest?: number;
      step?: number;
    };
  };
};

/** Currently, WidgetStyle for areamap is an empty object. */
export type AreamapWidgetStyle = {};

/**
 * The DTO style of a calendar heatmap widget: day labels, period, view, first day of the week and
 * start month.
 */
export type CalendarHeatmapWidgetStyle = {
  dayNameEnabled?: boolean;
  dayNumberEnabled?: boolean;
  'domain/month'?: boolean;
  'domain/quarter'?: boolean;
  'domain/half-year'?: boolean;
  'domain/year'?: boolean;
  grayoutEnabled?: boolean;
  'view/monthly'?: boolean;
  'view/weekly'?: boolean;
  'week/monday'?: boolean;
  'week/sunday'?: boolean;
  startMonth?:
    | string
    | {
        year: number;
        month: number;
      };
};

/**
 * Fusion `style.narration` payload (chart widgets and others that support narration).
 */
export type WidgetDtoNarration = {
  enabled?: boolean;
  /** Placement string from Fusion; maps to SDK `displayLocation`. */
  display?: string;
  format?: string;
  verbosity?: string;
  up_sentiment?: string;
  aggregation?: string;
  labels?: readonly {
    id: string;
    title: string;
    singular: string;
    plural: string;
  }[];
  includeTrendAndForecast?: boolean;
  /** When `true`, narrative is shown as soon as the widget loads. */
  autoShow?: boolean;
  /** Narrative feedback actions. */
  feedback?: {
    enabled?: boolean;
  };
  /** Fraction (0–1) of the content area height reserved for the narrative; maps to SDK `height`. */
  size?: number;
};

/**
 * The `style` of a widget DTO: the style of its widget type, plus the shared legacy design and
 * narration settings.
 */
export type WidgetStyle = {
  widgetDesign?: WidgetDesign;
  narration?: WidgetDtoNarration;
} & (
  | CartesianWidgetStyle
  | PolarWidgetStyle
  | FunnelWidgetStyle
  | PieWidgetStyle
  | ScatterWidgetStyle
  | TableWidgetStyle
  | IndicatorWidgetStyle
  | TreemapWidgetStyle
  | SunburstWidgetStyle
  | SankeyWidgetStyle
  | KpiWidgetStyle
  | BoxplotWidgetStyle
  | ScattermapWidgetStyle
  | AreamapWidgetStyle
  | PivotWidgetStyle
  | CalendarHeatmapWidgetStyle
  | TextWidgetDtoStyle
  | TabberWidgetDtoStyle
  | FilterWidgetDtoStyle
);

/**
 * The DTO style of a filter widget (`type: 'filter'`).
 */
export type FilterWidgetDtoStyle = {
  /**
   * Rendering type of the filter. Canonical values match FilterWidgetFilterType
   * ('members' | 'calendar' | 'range' | 'period' | 'condition' | 'rank' | 'chips');
   * legacy DTOs may carry 'list' or a 'filter/<type>' subtype string.
   */
  filterType?: string;
  /** Legacy subtype fallback used when `filterType` is absent. */
  subtype?: string;
  /** Whether the dropdown allows selecting multiple members (legacy Fusion field). */
  allowMultiselect?: boolean;
  /** Whether the dropdown allows selecting multiple members (current Fusion field). */
  multiSelection?: boolean;
  /**
   * The host's persisted styling for the filter control. The key stays `filterDesign` because
   * saved dashboards carry it; the props read it into `styleOptions.control`.
   */
  filterDesign?: FilterWidgetControlStyleOptions;
  /**
   * Time Frame — whether the designer flipped the Customize time frames toggle on. When
   * off (or missing), the widget offers the default 11-frame catalogue; when on, it
   * offers `timeFrames`.
   */
  customizeTimeFrames?: boolean;
  /**
   * Time Frame — the curated set of frame keys the widget offers when
   * `customizeTimeFrames` is on. Canonical `tense:count:grain[:c]` keys, e.g.
   * `'last:7:Day'`, `'last:2:Month:c'` — same shape the FilterWidget's `timeFrames`
   * prop accepts.
   */
  timeFrames?: string[];
  /**
   * Time Frame — whether the frames show as chips instead of a dropdown. Missing reads as
   * `false`. Only meaningful when `filterType` is `'period'`.
   */
  showAsChips?: boolean;
  /**
   * Rank — the JAQL of the measure the filter ranks by (an aggregated column or a formula), as
   * stored by the host. Only meaningful when `filterType` is `'rank'`.
   */
  rankBy?: BaseJaql | FormulaJaql;
  /**
   * Set by the host on the copy of a widget it renders right after its editor applied it, never
   * stored: a dashboard fits the widget's height to its filters once.
   */
  fitHeight?: boolean;
  /**
   * Whether the widget's title bar shows while the dashboard is not in edit mode.
   * Missing — a widget saved before the setting existed — reads as `true`.
   */
  showTitle?: boolean;
};

/**
 * A filter widget dimension item's own filter settings (`panels[dimension].items[i].filterWidget`):
 * the per-dimension subset of {@link FilterWidgetDtoStyle}, same names and values.
 * A field an item does not carry is read from the widget's style.
 */
export type FilterWidgetDtoItemSettings = Pick<
  FilterWidgetDtoStyle,
  | 'filterType'
  | 'allowMultiselect'
  | 'multiSelection'
  | 'customizeTimeFrames'
  | 'timeFrames'
  | 'showAsChips'
> & {
  /**
   * Rank — the JAQL of the measure this dimension ranks by. `null` is "no measure": the item
   * carries it so it does not read the style's `rankBy`, which is the first dimension's.
   */
  rankBy?: FilterWidgetDtoStyle['rankBy'] | null;
};

/**
 * The strategies for merging a widget's own filters with the filters passed in code. See
 * {@link FiltersMergeStrategy}.
 */
export enum FiltersMergeStrategyEnum {
  WIDGET_FIRST = 'widgetFirst',
  CODE_FIRST = 'codeFirst',
  CODE_ONLY = 'codeOnly',
}

/**
 * How a widget's own filters (and highlights) merge with the ones passed in code: `widgetFirst`
 * lets the widget's filter win a conflict on the same attribute, `codeFirst` lets the code's
 * filter win, and `codeOnly` drops the widget's filters.
 */
export type FiltersMergeStrategy = `${FiltersMergeStrategyEnum}`;

/**
 * The DTO style a designer sets for the whole pivot widget: font, text size, text and background
 * colors, and the fill colors of alternate rows and columns. Every field is optional; an unset
 * field keeps the theme or default look.
 */
export type PivotWidgetWholeStyle = {
  fontFamily?: string;
  /** Text size in pixels. */
  fontSize?: number;
  textColor?: string;
  backgroundColor?: string;
  alternatingRowsColor?: string;
  alternatingColumnsColor?: string;
};

/**
 * The DTO style of a pivot widget: grand totals, coloring, page size and row height, and the
 * designer styling of the whole widget (`pivotStyle.widget`).
 */
export type PivotWidgetStyle = {
  rowsGrandTotal?: boolean;
  columnsGrandTotal?: boolean;
  colors?: {
    rows?: boolean;
    columns?: boolean;
    headers?: boolean;
    members?: boolean;
    totals?: boolean;
  };
  pageSize?: number | string;
  rowHeight?: number;
  automaticHeight?: boolean;
  pivotStyle?: {
    widget?: PivotWidgetWholeStyle;
  };
};

/**
 * The DTO style of a text (rich text editor) widget: its HTML content and alignment.
 */
export type TextWidgetDtoStyle = {
  content: {
    html: string;
    vAlign: `valign-${'middle' | 'top' | 'bottom'}`;
    bgColor: string;
    textAlign: 'center';
  };
};

/**
 * One tab of a tabber widget: its title and the IDs of the widgets it shows and hides.
 */
export type TabberWidgetDtoTab = {
  displayWidgetIds: string[];
  hideWidgetIds: string[];
  title: string;
};

/**
 * The DTO of a tabber widget. Tabs may sit at the top level or in `style.tabs`.
 */
export type TabberWidgetDto = WidgetDto & { style: TabberWidgetDtoStyle } & {
  tabs?: TabberWidgetDtoTab[];
};

/**
 * The data transfer object (DTO) containing info of a tabber widget style.
 */
export type TabberWidgetDtoStyle = {
  tabs?: TabberWidgetDtoTab[];
  activeTab: string;
  descriptionColor: string;
  selectedBkgColor: string;
  selectedColor: string;
  showDescription: boolean;
  showSeparators: boolean;
  showTitle: boolean;
  tabCornerRadius: 'SMALL' | 'MEDIUM' | 'LARGE' | 'NONE';
  tabsAlignment: 'LEFT' | 'CENTER' | 'RIGHT';
  /**
   * The spacing interval between tabs.
   * Can be a predefined size ('SMALL', 'MEDIUM', 'LARGE') or a number (treated as pixels).
   *
   * @example
   * ```typescript
   * tabsInterval: 'SMALL'
   * tabsInterval: 16  // treated as 16px
   * ```
   */
  tabsInterval: 'SMALL' | 'MEDIUM' | 'LARGE' | number;
  /**
   * The size of the tabs.
   * Can be a predefined size ('SMALL', 'MEDIUM', 'LARGE') or a number (treated as pixels).
   *
   * @example
   * ```typescript
   * tabsSize: 'MEDIUM'
   * tabsSize: 14  // treated as 14px
   * ```
   */
  tabsSize: 'SMALL' | 'MEDIUM' | 'LARGE' | number;
  unselectedBkgColor: string;
  unselectedColor: string;
  useSelectedBkg: boolean;
  useUnselectedBkg: boolean;
};
