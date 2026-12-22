import type { CompleteThemeSettingsInternal } from '../../../../../../types';
import { getPaletteColor } from '../../../chart-data-options/coloring/utils';
import type { CategoricalChartDataOptionsInternal } from '../../../chart-data-options/types';
import type { CategoricalChartData } from '../../../chart-data/types';
import type { SeriesPointStructure } from '../translations-to-highcharts';
import { getColorSetting } from '../translations-to-highcharts';

/** A treemap data item; every item built here carries its custom values. */
type TreemapDataItem = SeriesPointStructure & {
  custom: NonNullable<SeriesPointStructure['custom']>;
};

/**
 * Builds the Highcharts points of a treemap series: one parent point per member of every category
 * level except the last, then one leaf point per data row, linked by `id` / `parent` ids made of
 * the raw member values joined with `_`.
 *
 * Points of the first colored category get a color: the one set for the member in the data
 * options, else a palette color.
 *
 * @param chartData - The categorical chart data; only the first series is read.
 * @param dataOptions - The categorical data options, for the coloring.
 * @param themeSettings - The theme, whose palette supplies member colors. Optional.
 * @returns The parent points followed by the leaf points, or an empty array when there is no
 *   series.
 */
export function prepareTreemapDataItems(
  chartData: CategoricalChartData,
  dataOptions: CategoricalChartDataOptionsInternal,
  themeSettings?: CompleteThemeSettingsInternal,
): SeriesPointStructure[] {
  if (!chartData.series[0]) {
    return [];
  }

  const parentDataItems = createTreemapParents(chartData);
  const childDataItems = chartData.series[0].data.map((item) => {
    return {
      value: item.value,
      name: item.xDisplayValue?.slice(-1).toString(),
      parent: item.xValue?.slice(0, -1).join('_'),
      custom: {
        ...item,
        level: chartData.xAxisCount,
        levelsCount: chartData.xAxisCount,
      },
    };
  });

  return handleTreemapSeriesColor(
    [...parentDataItems, ...childDataItems],
    dataOptions,
    themeSettings,
  );
}

function createTreemapParents(chartData: CategoricalChartData): TreemapDataItem[] {
  const map: { [key: string]: TreemapDataItem } = {};
  chartData.xValues.forEach((value) => {
    const { rawValues } = value;
    if (!rawValues) {
      throw new Error('Treemap category value has no raw values');
    }
    rawValues.slice(0, -1).forEach((_, index: number) => {
      const id = rawValues.slice(0, index + 1).join('_');
      map[id] = {
        id,
        name: value.xValues[index],
        parent: rawValues.slice(0, index).join('_'),
        custom: {
          xValues: value.xValues.slice(0, index + 1),
          rawValues: rawValues.slice(0, index + 1),
          level: index + 1,
          levelsCount: chartData.xAxisCount,
        },
      };
    });
  });

  return Object.values(map);
}

function handleTreemapSeriesColor(
  series: TreemapDataItem[],
  dataOptions: CategoricalChartDataOptionsInternal,
  themeSettings?: CompleteThemeSettingsInternal,
) {
  const coloringLevel = dataOptions.breakBy.map((item) => item.isColored).indexOf(true) + 1;
  const coloringSeriesIndexMap = new Map();

  return series.map((item) => {
    if (item.custom.level === coloringLevel) {
      if (!coloringSeriesIndexMap.has(item.name)) {
        coloringSeriesIndexMap.set(item.name, coloringSeriesIndexMap.size);
      }

      return {
        ...item,
        color:
          getColorSetting(dataOptions, item.name as string) ??
          getPaletteColor(
            themeSettings?.palette.variantColors,
            coloringSeriesIndexMap.get(item.name) as number,
          ),
      };
    }
    return item;
  });
}
