import type { Measure } from '@sisense/sdk-data';
import {
  isDatetime as isDatetimeType,
  isNumber as isNumberType,
  MetadataTypes,
} from '@sisense/sdk-data';

import { formatDateValue } from '@/domains/query-execution/core/date-formats/index.js';
import type { SisenseChartDataPoint } from '@/domains/visualizations/components/chart/components/sisense-chart/types';
import type {
  BoxplotChartDataOptionsInternal,
  CalendarHeatmapChartDataOptionsInternal,
  CartesianChartDataOptionsInternal,
  CategoricalChartDataOptionsInternal,
  ChartDataOptionsInternal,
  RangeChartDataOptionsInternal,
  SankeyChartDataOptionsInternal,
  ScatterChartDataOptionsInternal,
} from '@/domains/visualizations/core/chart-data-options/types';
import { getDataOptionGranularity } from '@/domains/visualizations/core/chart-data-options/utils';
import { formatDatetimeString } from '@/shared/formatters/format-datetime-string';
import type {
  BoxplotDataPoint,
  CalendarHeatmapDataPoint,
  DataOptionLocation,
  DataPoint,
  DataPointEntry,
  HighchartsPoint,
  ScatterDataPoint,
  StyledColumn,
  StyledMeasureColumn,
} from '@/types';

import { getDefaultDateFormat } from './translations/axis-section.js';
import {
  applyFormatPlainText,
  getCompleteNumberFormatConfig,
} from './translations/number-format-config.js';

type FormatterFn = (value: number | string | Date) => string;

// todo: move all formatters related logic into a single place
/**
 * Creates a function that formats a value of a data option as display text. Numbers use the
 * data option's number format, dates its date format (or the default for its granularity), and
 * anything else is converted to a string.
 *
 * @param dataOption - The data option whose values are formatted.
 * @returns A formatter that returns an empty string for `undefined`.
 */
export function createFormatter(dataOption: StyledColumn | StyledMeasureColumn) {
  const type = 'type' in dataOption.column ? dataOption.column.type : 'numeric';
  let formatter: FormatterFn = (value) => `${value}`;

  if (isNumberType(type)) {
    const numberFormatConfig = getCompleteNumberFormatConfig(
      dataOption && 'numberFormatConfig' in dataOption ? dataOption.numberFormatConfig : undefined,
    );
    formatter = (value) => applyFormatPlainText(numberFormatConfig, parseFloat(`${value}`));
  }

  if (isDatetimeType(type)) {
    const dateFormat =
      (dataOption as StyledColumn).dateFormat ||
      getDefaultDateFormat(getDataOptionGranularity(dataOption as StyledColumn));
    // todo: connect "app?.settings.locale" and "app?.settings.dateConfig" configurations
    const dateFormatter = (date: Date, format: string) => formatDateValue(date, format);
    // Highcharts can hand a datetime category over as a timestamp.
    formatter = (value) =>
      formatDatetimeString(
        typeof value === 'string' ? value : new Date(value).toISOString(),
        dateFormatter,
        dateFormat,
      );
  }

  return (value?: number | string | Date) => {
    return value === undefined ? '' : formatter(value);
  };
}

/**
 * Builds the metadata part of a data point entry: the data option, its location when given, and
 * its column as `attribute` when the column is an attribute.
 *
 * @param dataOption - The data option the entry is for.
 * @param dataOptionLocation - Where the data option sits in the chart's data options. Optional.
 * @returns The metadata fields to spread into a data point entry.
 */
export function getDataPointMetadata(
  dataOption: StyledColumn | StyledMeasureColumn,
  dataOptionLocation?: DataOptionLocation,
) {
  return {
    dataOption,
    ...(dataOptionLocation && { dataOptionLocation }),
    ...(MetadataTypes.isAttribute(dataOption.column) && {
      attribute: dataOption.column,
    }),
    ...(MetadataTypes.isMeasure(dataOption.column) && {
      measure: dataOption.column as Measure,
    }),
  };
}

/**
 * Builds a data point entry, or `undefined` when the point has no value for the data option.
 *
 * @param dataOption - The data option the entry is for.
 * @param value - The raw value of the point for the data option. Optional.
 * @param getDisplayValue - Turns the value into the entry's display value.
 * @returns The entry, or `undefined` when there is no value.
 */
function toDataPointEntry<V extends string | number>(
  dataOption: StyledColumn | StyledMeasureColumn,
  value: V | undefined,
  getDisplayValue: (value: V) => string | undefined,
): DataPointEntry | undefined {
  if (value === undefined) {
    return undefined;
  }
  return {
    ...getDataPointMetadata(dataOption),
    value,
    displayValue: getDisplayValue(value),
  };
}

const isDataPointEntry = (entry: DataPointEntry | undefined): entry is DataPointEntry =>
  entry !== undefined;

const getBaseCartesianDataPoint = (point: HighchartsPoint): DataPoint => ({
  value: point.custom?.rawValue,
  categoryValue: point.custom?.xValue?.[0],
  seriesValue: point.series?.options?.custom?.rawValue?.[0],
  categoryDisplayValue: point.name ?? point.category,
});

const getCartesianDataPoint = (
  point: HighchartsPoint,
  dataOptions: CartesianChartDataOptionsInternal,
): DataPoint => {
  const categoryEntries: DataPointEntry[] = dataOptions.x
    .map((item, index) =>
      toDataPointEntry(item, point.custom?.xValue?.[index], createFormatter(item)),
    )
    .filter(isDataPointEntry);

  const hasMultipleValues = dataOptions.y.length >= 2;
  const valueEntries: DataPointEntry[] = dataOptions.y
    .filter((item, index) => !hasMultipleValues || point.series.index === index)
    .flatMap((item) => {
      const value = point.custom.rawValue;
      return {
        ...getDataPointMetadata(item),
        value,
        displayValue: createFormatter(item)(value),
      };
    });

  const breakByEntries: DataPointEntry[] = dataOptions.breakBy
    .map((item) =>
      toDataPointEntry(item, point.series?.options.custom?.rawValue?.[0], createFormatter(item)),
    )
    .filter(isDataPointEntry);

  const entries = {
    category: categoryEntries,
    value: valueEntries,
    breakBy: breakByEntries,
  };

  return {
    ...getBaseCartesianDataPoint(point),
    entries,
  };
};

const getRangeDataPoint = (
  point: HighchartsPoint,
  dataOptions: RangeChartDataOptionsInternal,
): DataPoint => {
  const categoryEntries: DataPointEntry[] = dataOptions.x
    .map((item, index) =>
      toDataPointEntry(item, point.custom?.xValue?.[index], createFormatter(item)),
    )
    .filter(isDataPointEntry);

  const hasMultipleValues = dataOptions.rangeValues.length >= 2;
  const valueEntries: DataPointEntry[] = dataOptions.rangeValues
    .filter((item, index) => !hasMultipleValues || point.series.index === index)
    .flatMap((item) => {
      return item
        .map((boundItem, boundIndex) => {
          const isLowerBound = boundIndex === 0;
          const value = isLowerBound ? point.options?.low : point.options?.high;
          return toDataPointEntry(boundItem, value, createFormatter(boundItem));
        })
        .filter(isDataPointEntry);
    });

  const breakByEntries: DataPointEntry[] = dataOptions.breakBy
    .map((item) =>
      toDataPointEntry(item, point.series?.options.custom?.rawValue?.[0], createFormatter(item)),
    )
    .filter(isDataPointEntry);

  const entries = {
    category: categoryEntries,
    value: valueEntries,
    breakBy: breakByEntries,
  };

  return {
    ...getBaseCartesianDataPoint(point),
    entries,
  };
};

const getScatterDataPoint = (
  point: HighchartsPoint,
  dataOptions: ScatterChartDataOptionsInternal,
): ScatterDataPoint => {
  const entries: NonNullable<ScatterDataPoint['entries']> = {};

  if (dataOptions.x) {
    const entry = toDataPointEntry(
      dataOptions.x,
      point.custom.maskedX,
      // todo: add formatter after fixing scatter option to contain raw value.
      (value) => value,
    );
    if (entry) {
      entries.x = entry;
    }
  }

  if (dataOptions.y) {
    const entry = toDataPointEntry(dataOptions.y, point.custom.maskedY, (value) => value);
    if (entry) {
      entries.y = entry;
    }
  }

  if (dataOptions.breakByPoint) {
    const entry = toDataPointEntry(
      dataOptions.breakByPoint,
      point.custom?.maskedBreakByPoint,
      (value) => value,
    );
    if (entry) {
      entries.breakByPoint = entry;
    }
  }

  if (dataOptions.breakByColor) {
    const entry = toDataPointEntry(
      dataOptions.breakByColor,
      point.custom?.maskedBreakByColor,
      (value) => value,
    );
    if (entry) {
      entries.breakByColor = entry;
    }
  }

  if (dataOptions.size) {
    const entry = toDataPointEntry(dataOptions.size, point.custom.maskedSize, (value) => value);
    if (entry) {
      entries.size = entry;
    }
  }

  return {
    x: point.x,
    y: point.y,
    size: point.z,
    breakByPoint: point.custom?.maskedBreakByPoint,
    breakByColor: point.custom?.maskedBreakByColor,
    entries,
  };
};

const getFunnelDataPoint = (
  point: HighchartsPoint,
  dataOptions: CategoricalChartDataOptionsInternal,
): DataPoint => {
  const categoryEntries: DataPointEntry[] = dataOptions.breakBy
    .map((item, index) =>
      toDataPointEntry(item, point.custom?.xValue?.[index], createFormatter(item)),
    )
    .filter(isDataPointEntry);

  const valueEntries: DataPointEntry[] = dataOptions.y.map((item) => {
    const value = point.custom?.rawValue;
    return {
      ...getDataPointMetadata(item),
      value,
      displayValue: createFormatter(item)(value),
    };
  });

  const entries = {
    category: categoryEntries,
    value: valueEntries,
  };

  return {
    value: point.options.custom.number1,
    categoryValue: point.options.name,
    categoryDisplayValue: point.name,
    entries,
  };
};

const getPieDataPoint = (
  point: HighchartsPoint,
  dataOptions: CategoricalChartDataOptionsInternal,
): DataPoint => {
  const categoryEntries: DataPointEntry[] = dataOptions.breakBy
    .map((item, index) =>
      toDataPointEntry(item, point.custom?.xValue?.[index], createFormatter(item)),
    )
    .filter(isDataPointEntry);

  const hasMultipleValues = dataOptions.y.length >= 2;
  const valueEntries: DataPointEntry[] = dataOptions.y
    .filter((item, index) => !hasMultipleValues || point.series.index === index)
    .map((item) => {
      const value = point.custom?.rawValue;
      return {
        ...getDataPointMetadata(item),
        value,
        displayValue: createFormatter(item)(value),
      };
    });

  const entries = {
    category: categoryEntries,
    value: valueEntries,
  };

  return {
    ...getBaseCartesianDataPoint(point),
    entries,
  };
};

const getTreemapDataPoint = (
  point: HighchartsPoint,
  dataOptions: CategoricalChartDataOptionsInternal,
): DataPoint => {
  const pointLevel = point.options.custom.level;
  const isParent = pointLevel !== point.options.custom.levelsCount;

  const categoryEntries: DataPointEntry[] = dataOptions.breakBy
    .slice(0, pointLevel)
    .map((item, index) => {
      const value = isParent ? point.custom?.rawValues?.[index] : point.custom?.xValue?.[index];
      // todo: add formatter after fixing formatting on chart UI level. Currently it aligned.
      return toDataPointEntry(item, value, String);
    })
    .filter(isDataPointEntry);

  const hasMultipleValues = dataOptions.y.length >= 2;
  const valueEntries: DataPointEntry[] = dataOptions.y
    .filter((item, index) => !hasMultipleValues || point.series.index === index)
    .map((item) => {
      const value = isParent ? point.value : point.custom?.rawValue;
      return toDataPointEntry(item, value, createFormatter(item));
    })
    .filter(isDataPointEntry);

  const entries = {
    category: categoryEntries,
    value: valueEntries,
  };

  return {
    ...getBaseCartesianDataPoint(point),
    entries,
  };
};

const getBoxplotDataPoint = (
  point: HighchartsPoint,
  dataOptions: BoxplotChartDataOptionsInternal,
): BoxplotDataPoint => {
  const isOutlierPoint = point.series.type === 'scatter';
  const entries: NonNullable<BoxplotDataPoint['entries']> = {
    category: [],
    value: [],
    outliers: [],
  };

  if (isOutlierPoint) {
    const value = point.options.y;
    const { outliers } = dataOptions;
    if (!outliers) {
      throw new Error('Boxplot outlier point has no outliers data option');
    }
    entries.value = [toDataPointEntry(outliers, value, createFormatter(outliers))].filter(
      isDataPointEntry,
    );
  } else {
    const toValueEntry = (
      option: StyledMeasureColumn | undefined,
      raw: number | undefined,
    ): DataPointEntry | undefined =>
      option ? toDataPointEntry(option, raw, createFormatter(option)) : undefined;

    entries.value = [
      toValueEntry(dataOptions.boxMin, point.options.q1),
      toValueEntry(dataOptions.boxMedian, point.options.median),
      toValueEntry(dataOptions.boxMax, point.options.q3),
      toValueEntry(dataOptions.whiskerMin, point.options.low),
      toValueEntry(dataOptions.whiskerMax, point.options.high),
    ].filter(isDataPointEntry);
  }

  if (dataOptions.category) {
    const value = point.custom.xValue?.[0];
    entries.category = [
      toDataPointEntry(dataOptions.category, value, createFormatter(dataOptions.category)),
    ].filter(isDataPointEntry);
  }

  return {
    boxMin: point.options.q1,
    boxMedian: point.options.median,
    boxMax: point.options.q3,
    whiskerMin: point.options.low,
    whiskerMax: point.options.high,
    outlier: point.options.y,
    categoryValue: point.category,
    categoryDisplayValue: point.category,
    entries,
  };
};

const getCalendarHeatmapDataPoint = (
  point: HighchartsPoint,
  dataOptions: CalendarHeatmapChartDataOptionsInternal,
): CalendarHeatmapDataPoint => {
  // The calendar heatmap series builder sets `date` and `dateString` on every point.
  const date = new Date(point.options.date ?? NaN);
  const dateString = point.options.dateString ?? '';
  const value = point.options.value;

  const dateEntry: DataPointEntry = {
    ...getDataPointMetadata(dataOptions.date),
    value: dateString,
    displayValue: createFormatter(dataOptions.date)(date),
  };

  const hasValue = typeof value === 'number';
  const valueEntry: DataPointEntry | undefined =
    dataOptions.value && hasValue
      ? {
          ...getDataPointMetadata(dataOptions.value),
          value: typeof value === 'number' ? value : 0,
          displayValue: createFormatter(dataOptions.value)(value),
        }
      : undefined;

  return {
    entries: {
      date: dateEntry,
      value: valueEntry,
    },
  };
};

/** Highcharts Sankey point fields not present on the base HighchartsPoint type. */
type SankeyHighchartsPoint = HighchartsPoint & {
  isNode?: boolean;
  /** 0-based stage index within the diagram. */
  column?: number;
  id?: string;
  sum?: number;
  weight?: number;
  options?: { custom?: { rawValue?: unknown } };
  fromNode?: {
    name?: string;
    id?: string;
    column?: number;
    options?: { custom?: { rawValue?: unknown } };
  };
  toNode?: {
    name?: string;
    id?: string;
    column?: number;
    options?: { custom?: { rawValue?: unknown } };
  };
};

/**
 * Returns a DataPoint for a Sankey chart click event.
 *
 * A Highcharts Sankey point is either a node (isNode=true, with .id/.name/.sum)
 * or a link (isNode=false/undefined, with .fromNode/.toNode/.weight).
 * We map the clicked node name to a category entry so callers can build filters.
 *
 * @param point - The clicked Highcharts Sankey point, a node or a link.
 * @param dataOptions - The internal Sankey data options.
 * @returns For a node, a data point with the node's total as the value, a category entry for its
 *   stage and a value entry. For a link, a data point with its weight as the value and entries for
 *   both ends and the value.
 */
const getSankeyDataPoint = (
  point: HighchartsPoint,
  dataOptions: SankeyChartDataOptionsInternal,
): DataPoint => {
  const p = point as SankeyHighchartsPoint;
  const isNode = Boolean(p.isNode);

  if (isNode) {
    // p.name is the human-readable display label set from SankeyNode.name.
    // p.id carries the column-prefixed unique ID (e.g. "2__Unspecified"); don't expose that.
    const nodeName: string = p.name ?? p.id ?? '';
    // Highcharts sets `point.column` to the 0-based stage index of the node in the diagram.
    // Use it to select exactly the matching category column so callers get a precise attribute.
    const columnIndex: number = typeof p.column === 'number' ? p.column : 0;
    const matchingCategory = dataOptions.category[columnIndex] ?? dataOptions.category[0];
    // Use the raw value stored in node custom data when available (e.g. date timestamps).
    const rawValue: string | number =
      typeof p.options?.custom?.rawValue === 'string' ||
      typeof p.options?.custom?.rawValue === 'number'
        ? p.options.custom.rawValue
        : nodeName;
    const categoryEntries: DataPointEntry[] = [
      {
        ...getDataPointMetadata(matchingCategory),
        value: rawValue,
        displayValue: nodeName,
      },
    ];
    const normalizedSum = p.sum ?? 0;
    const valueEntry: DataPointEntry = {
      ...getDataPointMetadata(dataOptions.value),
      value: normalizedSum,
      displayValue: createFormatter(dataOptions.value)(normalizedSum),
    };
    return {
      value: normalizedSum,
      categoryValue: rawValue,
      categoryDisplayValue: nodeName,
      entries: {
        category: categoryEntries,
        value: [valueEntry],
      },
    };
  }

  // Link point
  const fromName: string = p.fromNode?.name ?? p.fromNode?.id ?? '';
  const toName: string = p.toNode?.name ?? p.toNode?.id ?? '';
  const weight: number = p.weight ?? 0;
  const fromColumn: number = typeof p.fromNode?.column === 'number' ? p.fromNode.column : 0;
  const toColumn: number = typeof p.toNode?.column === 'number' ? p.toNode.column : fromColumn + 1;
  const fromCategory = dataOptions.category[fromColumn] ?? dataOptions.category[0];
  const toCategory =
    dataOptions.category[toColumn] ?? dataOptions.category[dataOptions.category.length - 1];
  const fromRaw: string | number =
    typeof p.fromNode?.options?.custom?.rawValue === 'string' ||
    typeof p.fromNode?.options?.custom?.rawValue === 'number'
      ? p.fromNode.options.custom.rawValue
      : fromName;
  const toRaw: string | number =
    typeof p.toNode?.options?.custom?.rawValue === 'string' ||
    typeof p.toNode?.options?.custom?.rawValue === 'number'
      ? p.toNode.options.custom.rawValue
      : toName;
  return {
    value: weight,
    categoryValue: fromName,
    categoryDisplayValue: `${fromName} → ${toName}`,
    entries: {
      category: [
        { ...getDataPointMetadata(fromCategory), value: fromRaw, displayValue: fromName },
        { ...getDataPointMetadata(toCategory), value: toRaw, displayValue: toName },
      ],
      value: [
        {
          ...getDataPointMetadata(dataOptions.value),
          value: weight,
          displayValue: createFormatter(dataOptions.value)(weight),
        },
      ],
    },
  };
};

/**
 * Builds the SDK data point of a Highcharts point, for data point event handlers. The Highcharts
 * chart type picks the builder; types without their own builder use the cartesian one.
 *
 * @param point - The Highcharts point.
 * @param dataOptions - The chart's internal data options.
 * @returns The data point, with entries for its categories, values and break-by values.
 */
export function getDataPoint(
  point: HighchartsPoint,
  dataOptions: ChartDataOptionsInternal,
): SisenseChartDataPoint {
  switch (point.series.chart.options.chart.type) {
    case 'bubble':
    case 'scatter':
      return getScatterDataPoint(point, dataOptions as ScatterChartDataOptionsInternal);
    case 'funnel':
      return getFunnelDataPoint(point, dataOptions as CategoricalChartDataOptionsInternal);
    case 'pie':
      return getPieDataPoint(point, dataOptions as CategoricalChartDataOptionsInternal);
    case 'treemap':
    case 'sunburst':
      return getTreemapDataPoint(point, dataOptions as CategoricalChartDataOptionsInternal);
    case 'boxplot':
      return getBoxplotDataPoint(point, dataOptions as BoxplotChartDataOptionsInternal);
    case 'arearange':
      return getRangeDataPoint(point, dataOptions as RangeChartDataOptionsInternal);
    case 'heatmap':
      return getCalendarHeatmapDataPoint(
        point,
        dataOptions as CalendarHeatmapChartDataOptionsInternal,
      );
    case 'sankey':
      return getSankeyDataPoint(point, dataOptions as SankeyChartDataOptionsInternal);
    default:
      return getCartesianDataPoint(point, dataOptions as CartesianChartDataOptionsInternal);
  }
}
