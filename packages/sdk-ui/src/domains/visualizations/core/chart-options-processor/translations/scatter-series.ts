import { isNumber } from '@sisense/sdk-data';

import { seriesSliceWarning } from '@/shared/utils/data-limit-warning';

import type { CompleteThemeSettingsInternal, SeriesWithAlerts } from '../../../../../types';
import { getPaletteColor } from '../../chart-data-options/coloring/utils';
import type {
  ScatterChartDataOptionsInternal,
  StyledColumn,
  StyledMeasureColumn,
} from '../../chart-data-options/types';
import { getDataOptionTitle, isMeasureColumn } from '../../chart-data-options/utils';
import { compareValues, SortDirectionValue } from '../../chart-data-processor/row-comparator';
import type { ComparableData } from '../../chart-data-processor/table-processor';
import type { DataColorOptions } from '../../chart-data/data-coloring';
import { legendColor } from '../../chart-data/data-coloring';
import { createDataColoringFunction } from '../../chart-data/data-coloring/create-data-coloring-function';
import type {
  ScatterAxisCategoriesMap,
  ScatterDataRow,
  ScatterDataTable,
} from '../../chart-data/types';
import type { SeriesType } from '../chart-options-service';
import { prepareDataLabelsOptions } from '../series-labels';
import type { MarkerSettings } from './marker-section';
import type { SeriesPointStructure } from './translations-to-highcharts';
import type { ChartDesignOptions } from './types';

const defaultSeriesColor = '#00cee6';

/** Color of one scatter series and its position among the series. */
export type ScatterSeriesColor = {
  index: number;
  color: string;
};

/**
 * Scatter series colors keyed by the value of the color-by dimension, in series order.
 */
export type ScatterSeriesColorsMap = Map<string, ScatterSeriesColor>;
/**
 * Values of one scatter data row, ready for a bubble point: the X, Y and size (`z`) coordinates
 * (a category index for a non-numeric axis), the formatted values (`masked*`) shown in labels and
 * tooltips, the color from the data, and whether the point is blurred (`selected`).
 */
export interface AxisComputedProperties {
  x: number | null;
  y: number | null;
  z: number | null;
  maskedX: string;
  maskedY: string;
  maskedBreakByPoint?: string;
  maskedBreakByColor?: string;
  maskedSize?: string;
  color?: string;
  selected?: boolean;
}

/**
 * Reads the numeric value of a scatter data cell: its raw value, or its display value when the
 * raw value is missing.
 *
 * @param cell - The data cell.
 * @returns The number, or `null` when the value is not numeric.
 */
export const handleNumberValue = (cell: ComparableData): number | null => {
  // check rawValue for both undefined and null
  const value = cell.rawValue == null ? Number(cell.displayValue) : Number(cell.rawValue);
  return Number.isNaN(value) || value === undefined ? null : value;
};

const handleSize = (size?: ComparableData): number | null => {
  if (size) {
    return handleNumberValue(size);
  }

  return 1;
};

const getComputedProperties = (
  data: ScatterDataRow,
  categoriesMap: ScatterAxisCategoriesMap,
): AxisComputedProperties => {
  const { xAxis, yAxis, breakByPoint, breakByColor, size } = data;
  const { xCategoriesMap, yCategoriesMap } = categoriesMap;
  const xCategory = xCategoriesMap.get(xAxis.displayValue);
  const yCategory = yCategoriesMap.get(yAxis.displayValue);
  const selected = xAxis.blur || yAxis.blur || breakByPoint?.blur;

  return {
    x: xCategory !== undefined ? xCategory : handleNumberValue(xAxis),
    y: yCategory !== undefined ? yCategory : handleNumberValue(yAxis),
    z: handleSize(size),
    maskedX: xAxis.displayValue,
    maskedY: yAxis.displayValue,
    maskedBreakByPoint: breakByPoint?.displayValue,
    maskedBreakByColor: breakByColor?.displayValue,
    color: breakByColor?.color,
    maskedSize: size?.displayValue,
    selected,
  };
};

/**
 * Fills colors for scatter chart data series.
 *
 * @param data - The scatter chart data table.
 * @param dataOptions - Scatter chart data options.
 * @param themeSettings - Theme settings.
 * @returns A map of sorted scatter series colors.
 */
const fillColors = (
  data: ScatterDataTable,
  dataOptions?: ScatterChartDataOptionsInternal,
  themeSettings?: CompleteThemeSettingsInternal,
): ScatterSeriesColorsMap => {
  const colorsMap = new Map<string, string | undefined>();

  data.forEach((row) => {
    if (row.breakByColor) {
      const { displayValue: text, color } = row.breakByColor;
      if (text && !colorsMap.has(text)) {
        // color preference: (1) color from data, (2) color from seriesToColorMap
        const newColor = color || dataOptions?.seriesToColorMap?.[text];

        colorsMap.set(text, newColor);
      }
    }
  });

  const sortedColorsMap = new Map<string, ScatterSeriesColor>();
  const dataType = isNumber((dataOptions?.breakByColor as StyledColumn)?.column?.type)
    ? 'number'
    : 'string';

  // Creates sorted "colors map" in order to apply default pallete colors over sorted values.
  // This ensures that series array will be generated in correct order
  Array.from(colorsMap)
    .sort(([keyA], [keyB]) => compareValues(keyA, keyB, SortDirectionValue.ASC, dataType))
    .forEach(([key, color], index) => {
      sortedColorsMap.set(key, {
        // applies default color from themeSettings
        color: color ?? getPaletteColor(themeSettings?.palette.variantColors, index),
        index,
      });
    });

  return sortedColorsMap;
};

const fillSeries = (
  colorsMap: ScatterSeriesColorsMap,
  seriesName: string,
  colorOptions?: DataColorOptions,
): SeriesType[] => {
  const seriesMarker: MarkerSettings = {
    enabled: true,
    fillOpacity: 0.7,
    lineWidth: 1,
    states: {
      select: {
        fillOpacity: 0.3,
        lineWidth: 1,
      },
    },
  };

  if (colorsMap.size) {
    return Array.from(colorsMap).map(([key, { index, color }]) => ({
      data: [],
      index,
      marker: seriesMarker,
      name: key,
      showInLegend: true,
      type: 'bubble',
      color,
    }));
  }

  return [
    {
      data: [],
      index: 0,
      marker: seriesMarker,
      name: seriesName,
      showInLegend: !!seriesName,
      type: 'bubble',
      color: legendColor(colorOptions) || defaultSeriesColor,
    },
  ];
};

const getSeriesIndex = (colors: ScatterSeriesColorsMap, maskedBreakByColor?: string): number => {
  const color = colors.get(maskedBreakByColor as string);
  return color ? color.index : 0;
};

const fillSeriesPointsWithColors = (series: SeriesType[], colorOptions: DataColorOptions) => {
  const seriesColoringFunction = createDataColoringFunction({
    getValueFromDataStructure: (seriesValue: SeriesPointStructure) =>
      parseFloat(`${seriesValue.custom?.maskedBreakByColor as string}`),
    applyColorToDataStructure: (seriesValue: SeriesPointStructure, color?: string) => ({
      ...seriesValue,
      color,
    }),
  });

  return series.map((currentSeries) => ({
    ...currentSeries,
    data: seriesColoringFunction(currentSeries.data, colorOptions),
  }));
};

const getColorOptions = (
  breakByColor: StyledColumn | StyledMeasureColumn | undefined,
): DataColorOptions | undefined => {
  if (breakByColor && isMeasureColumn(breakByColor) && breakByColor.color) {
    return breakByColor.color;
  }
  return undefined;
};

/**
 * Fills a series with points based on the provided data.
 *
 * @param series - The array of series to fill with points.
 * @param data - The scatter data table containing the points data.
 * @param categoriesMap - The mapping of categories for the scatter axes.
 * @param colorsMap - The mapping of colors for the scatter series.
 * @returns The updated series with added points.
 */
const fillSeriesWithPoints = (
  series: SeriesType[],
  data: ScatterDataTable,
  categoriesMap: ScatterAxisCategoriesMap,
  colorsMap: ScatterSeriesColorsMap,
) => {
  for (const row of data) {
    const {
      x,
      y,
      z,
      maskedX,
      maskedY,
      maskedBreakByPoint,
      maskedSize,
      color,
      maskedBreakByColor,
      selected,
    }: AxisComputedProperties = getComputedProperties(row, categoriesMap);

    if (x !== null && y !== null) {
      const currentSeries = series[getSeriesIndex(colorsMap, maskedBreakByColor)];

      const bubble: SeriesPointStructure = {
        color: color || currentSeries.color || defaultSeriesColor,
        x,
        y,
        z,
        custom: {
          maskedX,
          maskedY,
          maskedBreakByPoint,
          maskedBreakByColor,
          maskedSize,
        },
        selected,
      };

      currentSeries.data.push(bubble);
    }
  }

  return series;
};

/**
 * Retrieves the name of a single series based on the provided scatter data options.
 *
 * @param dataOptions - Data options object.
 * @returns - The name of the single series, or an empty string if no series name is found.
 */
const getSingleSeriesName = (dataOptions?: ScatterChartDataOptionsInternal) => {
  const breakByColor = dataOptions?.breakByColor;
  const breakByPoint = dataOptions?.breakByPoint;
  return (
    (breakByColor && getDataOptionTitle(breakByColor)) ||
    (breakByPoint && getDataOptionTitle(breakByPoint)) ||
    ''
  );
};

const fill = (
  data: ScatterDataTable,
  categoriesMap: ScatterAxisCategoriesMap,
  dataOptions?: ScatterChartDataOptionsInternal,
  themeSettings?: CompleteThemeSettingsInternal,
): SeriesType[] => {
  const breakByColor = dataOptions?.breakByColor;
  const seriesName = getSingleSeriesName(dataOptions);
  const colorOptions = getColorOptions(breakByColor);

  const colorsMap =
    breakByColor && !isMeasureColumn(breakByColor)
      ? fillColors(data, dataOptions, themeSettings)
      : new Map();

  let series = fillSeries(colorsMap, seriesName, colorOptions);

  series = fillSeriesWithPoints(series, data, categoriesMap, colorsMap);

  if (colorOptions) {
    series = fillSeriesPointsWithColors(series, colorOptions);
  }

  return series;
};

/**
 * Limits the series quantity by the specified maximum amount (capacity).
 *
 * @param series - The array of series to be limited.
 * @param seriesCapacity - The maximum number of series allowed. If not provided, the original array will be returned.
 * @returns The limited series array based on the specified capacity.
 */
const limitSeriesByCapacity = (series: SeriesType[], seriesCapacity?: number) => {
  if (!seriesCapacity) return series;
  return series.slice(0, seriesCapacity);
};

/**
 * Builds the Highcharts bubble series of a scatter chart from its data table. Rows are split into
 * one series per value of a color-by dimension, in sorted order; with no such dimension all rows
 * form one series. Rows with no X or Y value are skipped.
 *
 * @param data - The scatter data table.
 * @param categoriesMap - The category index of each value of a non-numeric X or Y dimension.
 * @param dataOptions - The scatter data options; the color-by option drives series and colors.
 * @param designOptions - The design options; their series labels set the data labels.
 * @param themeSettings - The theme; its palette colors series that have no color setting.
 * @param seriesCapacity - The largest number of series kept; no limit when not set.
 * @returns The series, plus a warning when series were dropped to stay within the capacity.
 */
export const buildScatterSeries = (
  data: ScatterDataTable,
  categoriesMap: ScatterAxisCategoriesMap,
  dataOptions?: ScatterChartDataOptionsInternal,
  designOptions?: ChartDesignOptions,
  themeSettings?: CompleteThemeSettingsInternal,
  seriesCapacity?: number,
): SeriesWithAlerts<SeriesType[]> => {
  const alerts: SeriesWithAlerts<SeriesType[]>['alerts'] = [];
  const series = fill(data, categoriesMap, dataOptions, themeSettings).map((seriesItem) => ({
    ...seriesItem,
    dataLabels: prepareDataLabelsOptions(designOptions?.seriesLabels),
  }));

  if (seriesCapacity && series.length > seriesCapacity) {
    alerts.push(seriesSliceWarning(series.length, seriesCapacity));

    return {
      series: limitSeriesByCapacity(series, seriesCapacity),
      alerts,
    };
  }

  return { series, alerts };
};
