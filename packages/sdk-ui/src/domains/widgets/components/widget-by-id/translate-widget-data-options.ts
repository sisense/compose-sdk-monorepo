import {
  createDimensionalElementFromJaql,
  getSortType,
  isDateMeasure,
  isSortDirection,
  JaqlSortDirection,
  MetadataTypes,
  normalizeName,
  Sort,
} from '@sisense/sdk-data';
import type {
  BaseJaql,
  DimensionalAttribute,
  DimensionalCalculatedMeasure,
  JaqlDataSource,
  MetadataItemJaql,
  PivotJaql,
  SortDirection,
} from '@sisense/sdk-data';
import camelCase from 'lodash-es/camelCase';
import findKey from 'lodash-es/findKey';
import isEqual from 'lodash-es/isEqual';

import type { BoxWhiskerType } from '@/domains/visualizations/core/chart-data-options/types.js';
import { getCompleteNumberFormatConfig } from '@/domains/visualizations/core/chart-options-processor/translations/number-format-config.js';
import type { WidgetDataOptions } from '@/domains/widgets/widget-model';

import type {
  AreamapChartDataOptions,
  BoxplotChartDataOptions,
  CalendarHeatmapChartDataOptions,
  PivotTableDataOptions,
  ScattermapChartDataOptions,
  TableDataOptions,
} from '../../../../domains/visualizations/core/chart-data-options/types.js';
import { TranslatableError } from '../../../../infra/translation/translatable-error.js';
import type {
  CartesianChartDataOptions,
  CategoricalChartDataOptions,
  Color,
  DataColorOptions,
  IndicatorChartDataOptions,
  KpiChartDataOptions,
  MultiColumnValueToColorMap,
  NumberFormatConfig,
  SankeyChartDataOptions,
  ScatterChartDataOptions,
  StyledColumn,
  StyledMeasureColumn,
  ValueToColorMap,
} from '../../../../types.js';
import { kpiComparisonTypeOfSubtype } from './kpi-subtypes.js';
import {
  createHandPickedValueToColorMap,
  createPanelColorFormat,
  createValueColorOptions,
  createValueToColorMap,
  createValueToColorMultiColumnsMap,
} from './translate-panel-color-format.js';
import { applyStatisticalModels, createStatisticalModels } from './translate-statistical-models.js';
import type {
  BoxplotWidgetStyle,
  CartesianWidgetType,
  CategoricalWidgetType,
  FusionWidgetType,
  KpiWidgetStyle,
  NumericMask,
  Panel,
  PanelItem,
  PivotWidgetStyle,
  TableWidgetStyle,
  WidgetStyle,
} from './types.js';
import { CurrencyPosition } from './types.js';
import {
  getEnabledPanelItems,
  getRootPanelItem,
  isPivotTableFusionWidget,
  isTableFusionWidget,
} from './utils.js';

function getNumberFormatName(mask: NumericMask) {
  if (mask.percent || mask.type === 'percent') {
    return 'Percent';
  } else if (mask.currency) {
    return 'Currency';
  } else {
    return 'Numbers';
  }
}

function getNumberFormatDecimalScale(mask: NumericMask): number | 'auto' {
  if (mask.decimals !== undefined && mask.decimals !== 'auto') {
    return typeof mask.decimals === 'string' ? Number.parseFloat(mask.decimals) : mask.decimals;
  }
  return 'auto';
}

function extractNumberFormat(item: PanelItem): NumberFormatConfig | null {
  const isNumeric =
    (item.jaql as BaseJaql).datatype === 'numeric' ||
    // count aggregation on a non-numeric field results in a numeric value
    (item.jaql as BaseJaql).agg === 'count' ||
    'context' in item.jaql;
  const numberFormat = item.format?.mask as NumericMask;

  if (isNumeric && numberFormat) {
    return {
      decimalScale: getNumberFormatDecimalScale(numberFormat),
      kilo: numberFormat.abbreviations?.k,
      million: numberFormat.abbreviations?.m,
      billion: numberFormat.abbreviations?.b,
      trillion: numberFormat.abbreviations?.t,
      thousandSeparator: numberFormat.number?.separated ?? numberFormat.separated,
      prefix: numberFormat.currency?.position === CurrencyPosition.PRE,
      symbol: numberFormat.currency?.symbol,
      name: getNumberFormatName(numberFormat),
    };
  }

  return null;
}

/**
 * Converts a number format to the mask a saved widget carries.
 *
 * Every key the format leaves out is completed first with the default a chart is drawn with (every
 * abbreviation and the thousand separator on), so the saved widget shows what was drawn. A key
 * present as `undefined` stays undefined, so a measure loaded with no abbreviations saves none.
 *
 * A mask names one kind of format. A widget reads a `number` mask before a currency one, so a
 * currency mask carries no `number`, and a mask with none of `number`, `currency` or `percent` is
 * drawn as the raw value, so a plain number always carries `number`. A currency or a percent is
 * always drawn with a thousand separator (`applyFormat` turns it off for plain numbers only), so
 * their masks carry no separator setting.
 *
 * @param config - The number format of a measure, possibly partial.
 * @returns The mask to save with the measure's panel item.
 */
function numberFormatConfigToNumericMask(config: NumberFormatConfig): NumericMask {
  const complete = getCompleteNumberFormatConfig(config);
  const common: NumericMask = {
    abbreviations: {
      k: complete.kilo,
      m: complete.million,
      b: complete.billion,
      t: complete.trillion,
    },
    decimals: complete.decimalScale,
  };

  if (complete.name === 'Currency') {
    return {
      ...common,
      currency: {
        symbol: complete.symbol,
        position: complete.prefix ? CurrencyPosition.PRE : CurrencyPosition.POST,
      },
    };
  }

  if (complete.name === 'Percent') {
    return { ...common, percent: true, type: 'percent' };
  }

  return {
    ...common,
    number: { separated: complete.thousandSeparator },
    separated: complete.thousandSeparator,
  };
}

/** The translation key of the error a pivot `rows`, `columns` or `values` item in the wrong panel throws. */
export const UNSUPPORTED_DIMENSIONAL_ELEMENT_ERROR = 'errors.unsupportedDimensionalElement';

function sortDirectionToJaqlSort(sortType: SortDirection): JaqlSortDirection | undefined {
  switch (sortType) {
    case 'sortAsc':
      return JaqlSortDirection.ASC;
    case 'sortDesc':
      return JaqlSortDirection.DESC;
    default:
      return undefined;
  }
}

type LeveledJaql = { level?: string; dateTimeLevel?: string; datatype?: string };

/** A widget panel item's jaql, or the metadata jaql the analytics composer reads a mask with. */
type MaskedItemJaql = PanelItem['jaql'] | MetadataItemJaql;

/**
 * Returns the mask key an item's dates are stored under. A formula has no level of its own, so it
 * takes the level of its single datetime operand, the same one the date measure helpers read.
 *
 * @param jaql - The panel item's jaql.
 * @returns The level the mask is keyed by, or `undefined` when the item carries none.
 */
export const datetimeLevelKey = (jaql: MaskedItemJaql): string | undefined => {
  const direct = jaql as LeveledJaql;
  if (direct.dateTimeLevel || direct.level) {
    return direct.dateTimeLevel || direct.level;
  }
  const operands = Object.values(('context' in jaql && jaql.context) || {}) as LeveledJaql[];
  // the filter operand in `max([Date], [DateFilter])` is a filter on a date, not the date the
  // result carries
  const dates = operands.filter(
    (operand) => operand?.datatype === 'datetime' && !('filter' in operand),
  );

  return dates.length === 1 ? dates[0].dateTimeLevel || dates[0].level : undefined;
};

/**
 * Whether an item's own jaql carries `dateTimeLevel`, the level every sub-day granularity is sent
 * as. Fusion keys such an item's mask under `dateAndTime` rather than under the granularity, so
 * the writer fills that key too. A level borrowed from a formula's datetime operand does not
 * count: Fusion reads the item's own jaql.
 *
 * @param jaql - The panel item's jaql.
 * @returns Whether the item is keyed under `dateAndTime` by Fusion.
 */
export const hasOwnDatetimeLevel = (jaql: PanelItem['jaql']): boolean =>
  !!(jaql as LeveledJaql).dateTimeLevel;

const isMaskRecord = (mask: unknown): mask is Record<string, unknown> =>
  !!mask && typeof mask === 'object';

/**
 * Returns the date format a saved mask holds for an item. An item whose own jaql carries
 * `dateTimeLevel: 'minutes'` (Hours, 30 minutes, 15 minutes, Minutes) reads `dateAndTime` first,
 * because that is the key Fusion draws it with, while the `minutes` key of the same mask holds the
 * hour-of-day format (`HH:mm`). Every other item reads its level key first. The other key is the
 * fallback either way, so a mask written under one key only still resolves.
 *
 * @param jaql - The panel item's jaql.
 * @param mask - The item's saved mask (`format.mask`).
 * @returns The date format, or `undefined` when the mask holds none for the item.
 */
export const readDatetimeMaskFormat = (jaql: MaskedItemJaql, mask: unknown): string | undefined => {
  if (!isMaskRecord(mask)) return undefined;
  const keys =
    (jaql as LeveledJaql).dateTimeLevel === 'minutes'
      ? ['dateAndTime', 'minutes']
      : [datetimeLevelKey(jaql), 'dateAndTime'];
  return keys
    .map((key) => (key ? mask[key] : undefined))
    .find((format): format is string => typeof format === 'string' && format !== '');
};

const extractDatetimeFormat = (item: PanelItem) =>
  readDatetimeMaskFormat(item.jaql, item.format?.mask);

/**
 * Keeps a data bars color only when it is one data bars can draw: a string, a uniform color or
 * conditional colors. Pivot data bars draw nothing for range colors, so a range color is dropped.
 *
 * @param color - Color options built from the Fusion `format.colorSecond`.
 * @returns The data bars color, or `undefined`.
 */
function toDataBarsColor(
  color: DataColorOptions | undefined,
): StyledMeasureColumn['dataBarsColor'] {
  if (typeof color === 'object' && color.type === 'range') {
    return undefined;
  }
  return color;
}

/**
 * Creates a styled data column from a Fusion panel item.
 *
 * @param item - The Fusion panel item.
 * @param customPaletteColors - Optional custom palette colors for column coloring.
 * @returns The styled data column.
 */
export function createDataColumn(
  item: PanelItem,
  customPaletteColors?: Color[],
): StyledColumn | StyledMeasureColumn {
  const element = createDimensionalElementFromJaql(
    item.jaql,
    extractDatetimeFormat(item),
    item.panel,
  );
  const sortType = getSortType(item.jaql.sort ?? item.categoriesSorting);
  // One predicate for both the number format and the date format. Two guards drifted apart here:
  // a formula with no stamped datatype was numeric AND dated, and both masks reached the save.
  const isDateMeasureItem =
    isDateMeasure(element) ||
    ('context' in item.jaql && (item.jaql as LeveledJaql).datatype === 'datetime');
  // a measure that answers with a date carries a date mask here, not a numeric one
  const numberFormatConfig = isDateMeasureItem ? null : extractNumberFormat(item);
  const width = item.format?.width;
  // panel is needed only to support break-by columns functionality
  const panel = item.panel === 'columns' && item.panel;
  // Sunburst stores the palette index under `colorIndex` instead of `color`
  const color =
    createValueColorOptions(item.format?.color, customPaletteColors) ??
    (item.format && 'colorIndex' in item.format
      ? createValueColorOptions(
          { type: 'color', colorIndex: item.format.colorIndex },
          customPaletteColors,
        )
      : undefined);

  if (MetadataTypes.isMeasure(element)) {
    const dataBarsColor = toDataBarsColor(
      createValueColorOptions(item.format?.colorSecond, customPaletteColors),
    );
    const totalsCalculation = 'subtotalAgg' in item.jaql && item.jaql.subtotalAgg;
    // a date measure is displayed with the mask the widget saved, so it reads the same as a date
    // dimension in that widget, which takes its mask from the same place
    const dateFormat = isDateMeasureItem ? extractDatetimeFormat(item) : undefined;

    const dataOption: StyledMeasureColumn = {
      column: element,
      ...(dateFormat && { dateFormat }),
      ...(color && { color }),
      ...(dataBarsColor && { dataBarsColor }),
      ...(item.y2 && { showOnRightAxis: item.y2 }),
      ...(sortType && { sortType }),
      ...(item.singleSeriesType && { chartType: item.singleSeriesType }),
      ...(numberFormatConfig && { numberFormatConfig }),
      ...(totalsCalculation && { totalsCalculation }),
      ...(item.format?.databars && { dataBars: item.format.databars }),
      ...(width && { width }),
      ...(panel && { panel }),
    };

    return applyStatisticalModels(dataOption, item.statisticalModels);
  }

  const dataColumn: StyledColumn = {
    column: element,
    ...(item.isColored && { isColored: true }),
    ...(sortType && { sortType }),
    ...(numberFormatConfig && { numberFormatConfig }),
    ...(item.format?.subtotal && { includeSubTotals: item.format.subtotal }),
    ...(width && { width }),
    ...(color && { color }),
    ...(panel && { panel }),
    ...(item.format?.continuous && { continuous: item.format.continuous }),
  };

  return dataColumn;
}

/**
 * Checks whether a styled data column made by {@link createDataColumn} holds a measure, using the
 * same check `createDataColumn` picks its branch with.
 *
 * @param dataColumn - The styled data column.
 * @returns `true` when the column holds a measure.
 */
function isStyledMeasureColumn(
  dataColumn: StyledColumn | StyledMeasureColumn,
): dataColumn is StyledMeasureColumn {
  return MetadataTypes.isMeasure(dataColumn.column);
}

/**
 * Creates a Fusion panel item from a styled data column.
 *
 * @param column - The styled data column.
 * @returns The Fusion panel item.
 */
export function createPanelItem(column: StyledColumn | StyledMeasureColumn): PanelItem {
  const element = column.column;
  const isMeasure = MetadataTypes.isMeasure(element);
  const isAttribute = MetadataTypes.isAttribute(element);
  if (!isMeasure && !isAttribute) {
    throw new TranslatableError(UNSUPPORTED_DIMENSIONAL_ELEMENT_ERROR);
  }

  const rawJaql = isMeasure
    ? (element as DimensionalCalculatedMeasure).jaql(true)
    : (element as DimensionalAttribute).jaql(true);
  const baseItem: PanelItem = rawJaql.jaql ? rawJaql : { jaql: rawJaql };

  if (isSortDirection(column.sortType)) {
    const jaqlSort = sortDirectionToJaqlSort(column.sortType);
    if (jaqlSort) {
      const sortedJaql: PanelItem['jaql'] = { ...baseItem.jaql, sort: jaqlSort };
      baseItem.jaql = sortedJaql;
    }
  }

  // Format fragments shared by attributes and measures.
  const colorFormat = createPanelColorFormat(column.color);
  const formatPatch: NonNullable<PanelItem['format']> = {
    ...(colorFormat && { color: colorFormat }),
    ...(column.numberFormatConfig && {
      mask: numberFormatConfigToNumericMask(column.numberFormatConfig),
    }),
    ...(column.width !== undefined && { width: column.width }),
  };

  if (isMeasure) {
    const measure = column as StyledMeasureColumn;
    const dataBarsColorFormat = createPanelColorFormat(measure.dataBarsColor);

    baseItem.panel = 'measures';
    if (measure.showOnRightAxis) baseItem.y2 = measure.showOnRightAxis;
    if (measure.chartType)
      baseItem.singleSeriesType = measure.chartType as PanelItem['singleSeriesType'];
    if (measure.totalsCalculation) {
      baseItem.jaql = { ...baseItem.jaql, subtotalAgg: measure.totalsCalculation };
    }
    if (measure.dataBars) formatPatch.databars = measure.dataBars;
    if (dataBarsColorFormat) formatPatch.colorSecond = dataBarsColorFormat;

    const statisticalModels = createStatisticalModels(measure);
    if (statisticalModels) baseItem.statisticalModels = statisticalModels;
  } else {
    const attribute = column as StyledColumn & { panel?: string };

    if (attribute.isColored) baseItem.isColored = true;
    if (attribute.panel) baseItem.panel = attribute.panel;
    const geoLevel = narrowGeoLevel(attribute.geoLevel);
    if (geoLevel) baseItem.geoLevel = geoLevel;
    if (attribute.includeSubTotals !== undefined) formatPatch.subtotal = attribute.includeSubTotals;
    if (attribute.continuous !== undefined) formatPatch.continuous = attribute.continuous;
  }

  // Datetime mask uses the jaql level (or `dateTimeLevel`) as the key, matching how
  // `DimensionalLevelAttribute.jaql()` writes `format.mask[level] = <format>`. A measure needs it
  // too, or reading a widget and saving it back loses the mask the user had.
  //
  // An item whose own jaql carries `dateTimeLevel` (every sub-day granularity) is written under
  // `dateAndTime` as well, because Fusion keys such an item's mask under `dateAndTime` and not
  // under the granularity (`dateTimeLevel` present selects `dateAndTime`, otherwise the level),
  // and that key is what the widget draws with. The granularity key stays because it is where
  // `DimensionalLevelAttribute.jaql()` and every widget the SDK has already written put the
  // format, and where the reader (`readDatetimeMaskFormat`) falls back when a mask has no
  // `dateAndTime`; writing both keys is what lets Fusion render the format without making those
  // widgets unreadable. The duplicated entry is the deliberate cost.
  const levelKey = datetimeLevelKey(baseItem.jaql);
  if (column.dateFormat && levelKey) {
    const maskKeys = hasOwnDatetimeLevel(baseItem.jaql) ? [levelKey, 'dateAndTime'] : [levelKey];
    formatPatch.mask = maskKeys.reduce(
      (mask, key) => ({ ...mask, [key]: column.dateFormat }),
      formatPatch.mask,
    );
  }

  if (Object.keys(formatPatch).length > 0) {
    baseItem.format = { ...baseItem.format, ...formatPatch };
  }

  return baseItem;
}

function narrowGeoLevel(level: unknown): 'country' | 'state' | 'city' | undefined {
  return level === 'country' || level === 'state' || level === 'city' ? level : undefined;
}

/**
 * Creates generic data options from Fusion widget panels: one entry per panel except `filters`,
 * keyed by the camel-cased panel name, holding the columns of its enabled items.
 *
 * @param panels - The Fusion widget panels.
 * @param variantColors - The palette used to color the columns.
 * @returns The data options, keyed by camel-cased panel name.
 * @sisenseInternal
 */
export const createDataOptionsFromPanels = (panels: Panel[], variantColors: Color[]) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- types a published return value; typing it is a breaking change
  const dataOptions: { [key: string]: any[] } = {};
  panels.forEach((panel) => {
    if (panel.name !== 'filters') {
      dataOptions[camelCase(panel.name)] = createColumnsFromPanelItems(
        panels,
        panel.name,
        variantColors,
      );
    }
  });
  return dataOptions;
};

/**
 * Creates Fusion panels from widget data options.
 *
 * @param dataOptions - Widget data options keyed by panel name.
 * @returns The Fusion panels.
 */
export const createPanelsFromDataOptions = <Item>(dataOptions: {
  readonly [key: string]: readonly Item[];
}) => {
  return Object.entries(dataOptions).map(([panelName, items]) => {
    return {
      name: panelName,
      items: items.map((item) => ({ jaql: item })),
    };
  });
};

type PanelItemCallback<ProcessResult> = (
  item: PanelItem,
  index: number,
  items: PanelItem[],
) => ProcessResult;

function processPanelItems<ProcessResult>(
  panels: Panel[],
  panelName: string,
  callback: PanelItemCallback<ProcessResult>,
) {
  return getEnabledPanelItems(panels, panelName).map(getRootPanelItem).map(callback);
}

/**
 * Creates styled data columns from the items of a named Fusion panel.
 *
 * @param panels - The Fusion widget panels.
 * @param panelName - The name of the panel to read items from.
 * @param customPaletteColors - Optional custom palette colors for column coloring.
 * @returns The styled data columns.
 */
export function createColumnsFromPanelItems<ColumnType = StyledColumn | StyledMeasureColumn>(
  panels: Panel[],
  panelName: string,
  customPaletteColors?: Color[],
) {
  return processPanelItems(
    panels,
    panelName,
    (item) => createDataColumn(item, customPaletteColors) as ColumnType,
  );
}

function extractCartesianChartDataOptions(
  panels: Panel[],
  widgetType: CartesianWidgetType,
  paletteColors?: Color[],
): CartesianChartDataOptions {
  const widgetTypesWithXAxis: FusionWidgetType[] = ['chart/line', 'chart/area'];
  const categoriesPanelName = widgetTypesWithXAxis.includes(widgetType) ? 'x-axis' : 'categories';
  const category = createColumnsFromPanelItems<StyledColumn>(
    panels,
    categoriesPanelName,
    paletteColors,
  );
  const value = createColumnsFromPanelItems<StyledMeasureColumn>(panels, 'values', paletteColors);
  const breakBy = createColumnsFromPanelItems<StyledColumn>(panels, 'break by', paletteColors);
  const membersFormat = getEnabledPanelItems(panels, 'break by')[0]?.format?.members;
  const seriesToColorMap = membersFormat && createValueToColorMap(membersFormat);

  return {
    category,
    value,
    breakBy,
    ...(seriesToColorMap && { seriesToColorMap }),
  };
}

function extractCategoricalChartDataOptions(
  widgetType: FusionWidgetType,
  panels: Panel[],
  customPaletteColors?: Color[],
): CategoricalChartDataOptions {
  const category = createColumnsFromPanelItems<StyledColumn>(
    panels,
    'categories',
    customPaletteColors,
  );
  const value = createColumnsFromPanelItems<StyledMeasureColumn>(
    panels,
    'values',
    customPaletteColors,
  );
  const size = createColumnsFromPanelItems<StyledMeasureColumn>(
    panels,
    'size',
    customPaletteColors,
  );
  let membersFormat, seriesToColorMap;
  if (widgetType === 'sunburst') {
    seriesToColorMap = createValueToColorMultiColumnsMap(
      getEnabledPanelItems(panels, 'categories'),
    );
  } else {
    membersFormat = getEnabledPanelItems(panels, 'categories')[0]?.format?.members;

    if (getEnabledPanelItems(panels, 'color').length) {
      membersFormat = getEnabledPanelItems(panels, 'color')[0]?.format?.members;
    }

    seriesToColorMap = membersFormat && createValueToColorMap(membersFormat);
  }

  return {
    category,
    value: [...value, ...size],
    ...(seriesToColorMap && { seriesToColorMap }),
  };
}

/**
 * Builds Sankey `seriesToColorMap` from hand-picked category member colors.
 *
 * When every category stage has the same hand-picked map, returns a flat
 * {@link ValueToColorMap}. Otherwise returns a {@link MultiColumnValueToColorMap}
 * keyed by `normalizeName(item.jaql.title)` per stage.
 *
 * @param panels - Fusion widget panels.
 * @returns Flat or multi-column hand-picked color map, or `undefined` when none.
 */
function extractSankeySeriesToColorMap(panels: Panel[]) {
  const categoryItems = getEnabledPanelItems(panels, 'category');
  const itemsWithHandPicked = categoryItems
    .map((item) => ({
      item,
      colorMap: item.format?.members ? createHandPickedValueToColorMap(item.format.members) : {},
    }))
    .filter(({ colorMap }) => Object.keys(colorMap).length > 0);

  if (!itemsWithHandPicked.length) {
    return undefined;
  }

  const colorMaps = itemsWithHandPicked.map(({ colorMap }) => colorMap);
  const [firstColorMap] = colorMaps;
  const hasUniformMembersAcrossStages =
    itemsWithHandPicked.length === categoryItems.length &&
    colorMaps.every((map) => isEqual(map, firstColorMap));

  if (hasUniformMembersAcrossStages) {
    return firstColorMap;
  }

  return itemsWithHandPicked.reduce<MultiColumnValueToColorMap>((map, { item, colorMap }) => {
    if (typeof item.jaql.title === 'string') {
      map[normalizeName(item.jaql.title)] = colorMap;
    }
    return map;
  }, {});
}

/**
 * Translates Fusion Sankey panels into {@link SankeyChartDataOptions}.
 *
 * @param panels - Fusion widget panels.
 * @param paletteColors - Optional palette colors for column styling.
 * @returns Sankey chart data options including optional hand-picked series colors.
 */
function extractSankeyChartDataOptions(
  panels: Panel[],
  paletteColors?: Color[],
): SankeyChartDataOptions {
  const category = createColumnsFromPanelItems<StyledColumn>(panels, 'category', paletteColors);
  const [value] = createColumnsFromPanelItems<StyledMeasureColumn>(panels, 'value', paletteColors);
  const seriesToColorMap = extractSankeySeriesToColorMap(panels);

  return {
    category,
    value,
    ...(seriesToColorMap && { seriesToColorMap }),
  };
}

/**
 * Extracts the `comparison` data option for a kpi widget, based on its subtype (read through the
 * subtype ↔ comparison type table, {@link kpiComparisonTypeOfSubtype}):
 * - `kpi/goal` reads a `target` panel (measure) → `{ type: 'target', target }`
 * - `kpi/trend` reads a `comparisonValue` panel (measure) → `{ type: 'delta', value }`
 * - `kpi/value` reads the same `comparisonValue` panel → `{ type: 'value', value }`, shown
 *   beside the headline with no delta maths
 * - `kpi/previous-period` reads no panel — the baseline is the category bucket preceding the
 *   last one, so the comparison is fully determined by the subtype
 * - `kpi/standard` (or no subtype) has no comparison.
 *
 * A `'previous-period'` comparison needs {@link KpiChartDataOptions.category} to have a
 * baseline to read. It is still returned when the `category` panel is empty: the data layer
 * resolves it to no comparison rather than erroring, so the card degrades to a plain value
 * instead of failing to render.
 *
 * @param panels - Fusion widget panels (`target` for kpi/goal, `comparisonValue` for kpi/trend).
 * @param widgetSubtype - The kpi Fusion subtype (`kpi/standard`, `kpi/goal`, `kpi/trend`, or
 * `kpi/previous-period`).
 * @param paletteColors - Optional custom palette colors for column coloring.
 * @returns The comparison data option, or `undefined` when the subtype has none.
 */
function extractKpiComparison(
  panels: Panel[],
  widgetSubtype: string | undefined,
  paletteColors?: Color[],
): KpiChartDataOptions['comparison'] {
  const type = kpiComparisonTypeOfSubtype(widgetSubtype);
  if (type === 'target') {
    const [target] = createColumnsFromPanelItems<StyledMeasureColumn>(
      panels,
      'target',
      paletteColors,
    );
    return target && { type, target };
  }
  if (type === 'delta' || type === 'value') {
    const [comparisonValue] = createColumnsFromPanelItems<StyledMeasureColumn>(
      panels,
      'comparisonValue',
      paletteColors,
    );
    // Same panel, different reading: `kpi/trend` runs delta maths against the measure,
    // `kpi/value` shows it as-is beside the headline. Sharing the panel means switching
    // between the two in the Design tab keeps the measure the user already picked.
    return comparisonValue && { type, value: comparisonValue };
  }
  if (type === 'previous-period') {
    return { type };
  }
  return undefined;
}

/**
 * Extracts data options for the `'kpi'` Fusion widget type: headline value, optional
 * trend category, and a comparison shaped by the widget's subtype (`kpi/standard`,
 * `kpi/goal`, `kpi/trend`, or `kpi/previous-period`) — see {@link extractKpiComparison}.
 *
 * The `value` item's `format.nullzero` ("Display Missing Values as Zeros") becomes the value's
 * `treatNullDataAsZeros`, which draws the sparkline's missing buckets as zero.
 *
 * `valueMode` is read from the DTO style rather than from a panel: it has no panel of its own,
 * the same way boxplot's `boxType` / `outliersEnabled` are lifted out of `BoxplotWidgetStyle`
 * — see {@link KpiWidgetStyle.valueMode}. It is omitted when unset so the chart's own `'last'`
 * default applies, rather than being baked in here.
 *
 * @param panels - Fusion widget panels (`value`, optional `category`).
 * @param widgetSubtype - The kpi Fusion subtype, used to select the comparison shape.
 * @param widgetStyle - Fusion DTO style for the widget, read for `valueMode`.
 * @param paletteColors - Optional custom palette colors for column coloring.
 * @returns KPI chart data options.
 */
function extractKpiChartDataOptions(
  panels: Panel[],
  widgetSubtype: string | undefined,
  widgetStyle: KpiWidgetStyle,
  paletteColors?: Color[],
): KpiChartDataOptions {
  const [value] = createColumnsFromPanelItems<StyledMeasureColumn>(panels, 'value', paletteColors);
  const [category] = createColumnsFromPanelItems<StyledColumn>(panels, 'category', paletteColors);
  const comparison = extractKpiComparison(panels, widgetSubtype, paletteColors);
  const nullAsZero = getEnabledPanelItems(panels, 'value')[0]?.format?.nullzero;

  return {
    value: nullAsZero === undefined ? value : { ...value, treatNullDataAsZeros: nullAsZero },
    ...(category && { category }),
    ...(comparison && { comparison }),
    ...(widgetStyle.valueMode && { valueMode: widgetStyle.valueMode }),
  };
}

function extractScatterChartDataOptions(
  panels: Panel[],
  paletteColors?: Color[],
): ScatterChartDataOptions {
  const [x] = createColumnsFromPanelItems(panels, 'x-axis', paletteColors);
  const [y] = createColumnsFromPanelItems(panels, 'y-axis', paletteColors);
  const [breakByPoint] = createColumnsFromPanelItems<StyledColumn>(panels, 'point', paletteColors);
  const [breakByColor] = createColumnsFromPanelItems(panels, 'Break By / Color', paletteColors);
  const [size] = createColumnsFromPanelItems<StyledMeasureColumn>(panels, 'size', paletteColors);
  const membersFormat = getEnabledPanelItems(panels, 'Break By / Color')[0]?.format?.members;
  const seriesToColorMap = membersFormat && createValueToColorMap(membersFormat);

  return {
    x,
    y,
    breakByPoint,
    breakByColor,
    size,
    ...(seriesToColorMap && { seriesToColorMap }),
  };
}

function extractIndicatorChartDataOptions(
  panels: Panel[],
  paletteColors?: Color[],
): IndicatorChartDataOptions {
  const value = createColumnsFromPanelItems<StyledMeasureColumn>(panels, 'value', paletteColors);
  const secondary = createColumnsFromPanelItems<StyledMeasureColumn>(
    panels,
    'secondary',
    paletteColors,
  );
  const min = createColumnsFromPanelItems<StyledMeasureColumn>(panels, 'min', paletteColors);
  const max = createColumnsFromPanelItems<StyledMeasureColumn>(panels, 'max', paletteColors);

  return {
    value,
    secondary,
    min,
    max,
  };
}

/**
 * Parses column pixel widths from `style.tableState.colResize`.
 *
 * Returns `[]` when `colResize.columns` is missing or its length does not match
 * enabled column panel items. Invalid, non-positive, or non-numeric entries are
 * `undefined`, so callers can fall back to `column.width` for those entries.
 *
 * @param panels - JAQL panels with column definitions.
 * @param style - Table widget style.
 * @returns Parsed widths in display order, or `[]` on count mismatch.
 */
function extractTableColumnWidths(
  panels: Panel[],
  style: TableWidgetStyle,
): (number | undefined)[] {
  const columnCount = getEnabledPanelItems(panels, 'columns').length;
  const rawWidths = style.tableState?.colResize?.columns;
  if (!rawWidths || rawWidths.length !== columnCount) return [];

  return rawWidths.map((rawWidth) => {
    const parsed = Math.round(parseFloat(rawWidth));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
  });
}

function extractTableChartDataOptions(
  panels: Panel[],
  style: TableWidgetStyle,
  paletteColors?: Color[],
): TableDataOptions {
  const columns = createColumnsFromPanelItems(panels, 'columns', paletteColors);
  const widths = extractTableColumnWidths(panels, style);

  return {
    columns: columns.map((column, index) => {
      const width = widths[index] ?? column.width;
      return width === undefined ? column : { ...column, width };
    }),
  };
}

/**
 * Checks that a pivot `rows` or `columns` item is a dimension.
 *
 * @param dataColumn - The styled data column made from a `rows` or `columns` panel item.
 * @returns The data column, as a dimension column.
 * @throws TranslatableError `errors.unsupportedDimensionalElement` when the item is a measure.
 */
function toPivotDimensionColumn(dataColumn: StyledColumn | StyledMeasureColumn): StyledColumn {
  if (isStyledMeasureColumn(dataColumn)) {
    throw new TranslatableError(UNSUPPORTED_DIMENSIONAL_ELEMENT_ERROR);
  }
  return dataColumn;
}

/**
 * Checks that a pivot `values` item is a measure.
 *
 * @param dataColumn - The styled data column made from a `values` panel item.
 * @returns The data column, as a measure column.
 * @throws TranslatableError `errors.unsupportedDimensionalElement` when the item is not a measure.
 */
function toPivotMeasureColumn(dataColumn: StyledColumn | StyledMeasureColumn): StyledMeasureColumn {
  if (!isStyledMeasureColumn(dataColumn)) {
    throw new TranslatableError(UNSUPPORTED_DIMENSIONAL_ELEMENT_ERROR);
  }
  return dataColumn;
}

/**
 * Translate JAQL of rows, columns, and values of a pivot table into columns of a regular table.
 * Essentially, columns are treated as rows.
 *
 * @param panels - JAQL panels.
 * @param paletteColors - Palette colors.
 * @returns - Table data options.
 */

function extractPivotTableChartDataOptions(
  panels: Panel[],
  style: PivotWidgetStyle,
  paletteColors?: Color[],
): PivotTableDataOptions {
  let valuesSortDetails: PivotJaql['sortDetails'];
  const valuesFieldIndexesMapping: Record<number, number> = {};

  // process columns
  const columns = processPanelItems(panels, 'columns', (item) =>
    toPivotDimensionColumn(createDataColumn(item, paletteColors)),
  );

  // process values
  const values = processPanelItems(panels, 'values', (item, index) => {
    const { field, jaql } = item;
    const { sortDetails } = jaql as PivotJaql;

    if (sortDetails) {
      // save measure sorting for later translation into sorting for the last row
      valuesSortDetails = sortDetails;
    }

    if (field) {
      // collect mapping of existing "field.index" to new index in "values" array
      valuesFieldIndexesMapping[field.index] = index;
    }

    // remove color formatting if color not set, because otherwise it will be colored with palette color
    if (item.format?.color?.type === 'color' && !item.format?.color?.color) {
      delete item.format.color;
    }

    const dataColumn = toPivotMeasureColumn(createDataColumn(item, paletteColors));

    // By default, we provide defaultColor from palette for conditional coloring, but it's not needed in the case of pivot table
    if (typeof dataColumn.color !== 'string' && dataColumn.color?.type === 'conditional') {
      delete dataColumn.color.defaultColor;
    }

    return dataColumn;
  });

  // process rows
  const rows = processPanelItems(panels, 'rows', (item, index, items) => {
    const isLastRow = index === items.length - 1;
    let { sortDetails } = item?.jaql as PivotJaql;

    const row = toPivotDimensionColumn(createDataColumn(item, paletteColors));
    // remove attribute inner sorting
    if (row.column && MetadataTypes.isAttribute(row.column)) {
      row.column = row.column.sort(Sort.None);
    }

    if (isLastRow && valuesSortDetails) {
      sortDetails = valuesSortDetails;
    }

    const isSortedByMeasure = sortDetails?.field !== item.field?.index;

    if (sortDetails) {
      row.sortType = {
        direction: getSortType(sortDetails.dir),
        ...(isSortedByMeasure && {
          by: {
            valuesIndex: valuesFieldIndexesMapping[sortDetails.field],
            columnsMembersPath: Object.values(sortDetails.measurePath || {}),
          },
        }),
      };
    }

    return row;
  });

  const pivotDataOptions: PivotTableDataOptions = {
    rows,
    columns,
    values,
    grandTotals: {
      rows: style.rowsGrandTotal,
      columns: style.columnsGrandTotal,
    },
  };

  return pivotDataOptions;
}

/**
 * Extracts the box type of a boxplot widget from its style.
 *
 * A style with no whisker option selected reads as the interquartile range, the box type a new
 * boxplot widget starts with and the default its manifest declares. The box type is required: a
 * boxplot computes its box metrics per box type, so it has no data options without one. Writing
 * the style back defaults to the same box type.
 *
 * @param style - The boxplot widget style.
 * @returns The box type of the boxplot.
 */
export function extractBoxplotBoxType(style: BoxplotWidgetStyle): BoxWhiskerType {
  const widgetBoxTypesMapping = {
    'whisker/iqr': 'iqr',
    'whisker/extremums': 'extremums',
    'whisker/deviation': 'standardDeviation',
  } as const;
  const widgetBoxType = findKey(style.whisker, (selected) => selected) as
    | keyof BoxplotWidgetStyle['whisker']
    | undefined;
  return widgetBoxType ? widgetBoxTypesMapping[widgetBoxType] : 'iqr';
}

function extractBoxplotChartDataOptions(
  panels: Panel[],
  style: BoxplotWidgetStyle,
  paletteColors?: Color[],
): BoxplotChartDataOptions {
  const category = createColumnsFromPanelItems(panels, 'category', paletteColors) as [StyledColumn];
  const value = createColumnsFromPanelItems(panels, 'value', paletteColors) as [StyledColumn];
  const boxType = extractBoxplotBoxType(style);
  const outliersEnabled = style.outliers.enabled;

  return {
    category,
    value,
    boxType,
    outliersEnabled,
  };
}

function createGeoColumnsFromPanelItems(panels: Panel[], customPaletteColors?: Color[]) {
  return getEnabledPanelItems(panels, 'geo')
    .map(getRootPanelItem)
    .map((item) => {
      const column = createDataColumn(item, customPaletteColors) as StyledColumn;
      return 'geoLevel' in item ? { ...column, geoLevel: item.geoLevel } : column;
    });
}

function extractScattermapChartDataOptions(
  panels: Panel[],
  paletteColors?: Color[],
): ScattermapChartDataOptions {
  const geo = createGeoColumnsFromPanelItems(panels, paletteColors);
  const size = createColumnsFromPanelItems(panels, 'size', paletteColors)[0] as StyledMeasureColumn;
  const colorBy = createColumnsFromPanelItems(
    panels,
    'color',
    paletteColors,
  )[0] as StyledMeasureColumn;
  const details = createColumnsFromPanelItems(panels, 'details', paletteColors)[0];

  return {
    geo,
    size,
    colorBy,
    details,
  };
}

function extractAreamapChartDataOptions(
  panels: Panel[],
  paletteColors?: Color[],
): AreamapChartDataOptions {
  const geo: [StyledColumn] = [
    createColumnsFromPanelItems<StyledColumn>(panels, 'geo', paletteColors)[0],
  ];
  const color = createColumnsFromPanelItems<StyledMeasureColumn>(panels, 'color', paletteColors)[0];

  return {
    geo,
    ...(color && { color: [color] }),
  };
}

/**
 * Extract data options for calendar heatmap from WidgetDto.
 *
 * @param panels - Panels.
 * @param paletteColors - Palette colors.
 * @returns Calendar heatmap chart data options.
 */
function extractCaledarHeatmapChartDataOptions(
  panels: Panel[],
  paletteColors?: Color[],
): CalendarHeatmapChartDataOptions {
  return {
    date: createColumnsFromPanelItems<StyledColumn>(panels, 'date', paletteColors)[0],
    value: createColumnsFromPanelItems<StyledMeasureColumn>(panels, 'color', paletteColors)[0],
  };
}

/**
 * Recursive helper function for attachDataSourceToPanels. Sets the data source on the item's JAQL
 * when it is a dimension (`dim`), then on its `parent` and `through` items.
 *
 * @param item - The panel item to update. It is not mutated.
 * @param dataSource - The data source to attach.
 * @returns A copy of the item with the data source attached.
 */
function attachDataSourceToPanelItem(item: PanelItem, dataSource: JaqlDataSource): PanelItem {
  const updatedItem =
    'dim' in item.jaql
      ? {
          ...item,
          jaql: {
            ...item.jaql,
            datasource: dataSource,
          },
        }
      : item;

  const updatedParent = item.parent
    ? attachDataSourceToPanelItem(item.parent, dataSource)
    : undefined;

  const updatedThrough = item.through
    ? attachDataSourceToPanelItem(item.through, dataSource)
    : undefined;

  return {
    ...updatedItem,
    parent: updatedParent,
    through: updatedThrough,
  };
}

/**
 * Attach a data source to all dimensions in the panels.
 * This is to support multi-source dashboards.
 *
 * @param panels - The Fusion widget panels. They are not mutated.
 * @param dataSource - The data source to attach to every dimension item.
 * @returns Copies of the panels whose dimension items carry the data source.
 */
export function attachDataSourceToPanels(panels: Panel[], dataSource: JaqlDataSource): Panel[] {
  return panels.map((panel) => {
    return {
      ...panel,
      items: panel.items.map((item) => attachDataSourceToPanelItem(item, dataSource)),
    };
  });
}

/**
 * Extracts widget data options from Fusion widget panels and style.
 *
 * @param fusionWidgetType - The Fusion widget type.
 * @param panels - The Fusion widget panels.
 * @param style - The Fusion widget style.
 * @param customPaletteColors - Optional custom palette colors for column coloring.
 * @param widgetSubtype - Optional widget subtype.
 * @returns The widget data options.
 */
export function extractDataOptions(
  fusionWidgetType: FusionWidgetType,
  panels: Panel[],
  style: WidgetStyle,
  customPaletteColors?: Color[],
  widgetSubtype?: string,
): WidgetDataOptions {
  if (isCartesianWidget(fusionWidgetType)) {
    return extractCartesianChartDataOptions(panels, fusionWidgetType, customPaletteColors);
  }
  if (isCategoricalWidget(fusionWidgetType)) {
    return extractCategoricalChartDataOptions(fusionWidgetType, panels, customPaletteColors);
  }
  if (fusionWidgetType === 'chart/scatter') {
    return extractScatterChartDataOptions(panels, customPaletteColors);
  }
  if (fusionWidgetType === 'indicator') {
    return extractIndicatorChartDataOptions(panels, customPaletteColors);
  }
  if (fusionWidgetType === 'sankey') {
    return extractSankeyChartDataOptions(panels, customPaletteColors);
  }
  if (fusionWidgetType === 'kpi') {
    return extractKpiChartDataOptions(
      panels,
      widgetSubtype,
      style as KpiWidgetStyle,
      customPaletteColors,
    );
  }
  if (isTableFusionWidget(fusionWidgetType)) {
    return extractTableChartDataOptions(panels, style as TableWidgetStyle, customPaletteColors);
  }
  if (isPivotTableFusionWidget(fusionWidgetType)) {
    return extractPivotTableChartDataOptions(
      panels,
      style as PivotWidgetStyle,
      customPaletteColors,
    );
  }
  if (fusionWidgetType === 'chart/boxplot') {
    return extractBoxplotChartDataOptions(panels, style as BoxplotWidgetStyle, customPaletteColors);
  }
  if (fusionWidgetType === 'map/scatter') {
    return extractScattermapChartDataOptions(panels, customPaletteColors);
  }
  if (fusionWidgetType === 'map/area') {
    return extractAreamapChartDataOptions(panels, customPaletteColors);
  }
  if (fusionWidgetType === 'heatmap') {
    return extractCaledarHeatmapChartDataOptions(panels, customPaletteColors);
  }
  if (
    fusionWidgetType === 'richtexteditor' ||
    fusionWidgetType === 'filter' ||
    fusionWidgetType === 'dashboardnarrative'
  ) {
    return {};
  }
  throw new TranslatableError('errors.unsupportedWidgetType', { widgetType: fusionWidgetType });
}

function isCartesianWidget(widgetType: FusionWidgetType): widgetType is CartesianWidgetType {
  return ['chart/line', 'chart/area', 'chart/bar', 'chart/column', 'chart/polar'].includes(
    widgetType,
  );
}

function isCategoricalWidget(widgetType: FusionWidgetType): widgetType is CategoricalWidgetType {
  return ['chart/pie', 'chart/funnel', 'treemap', 'sunburst'].includes(widgetType);
}
