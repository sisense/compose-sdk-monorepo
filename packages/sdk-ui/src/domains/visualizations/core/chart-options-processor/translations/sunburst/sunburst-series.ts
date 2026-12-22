import { getDataOptionTitle } from '@/domains/visualizations/core/chart-data-options/utils';
import { getExplicitColorSteps, scaleBrightness } from '@/shared/utils/color';

import type {
  CompleteThemeSettingsInternal,
  UniformDataColorOptions,
  ValueToColorMap,
} from '../../../../../../types';
import { getPaletteColor } from '../../../chart-data-options/coloring/utils';
import type { CategoricalChartDataOptionsInternal } from '../../../chart-data-options/types';
import type { CategoricalChartData } from '../../../chart-data/types';
import type { SeriesPointStructure } from '../translations-to-highcharts';
import { prepareTreemapDataItems } from '../treemap/treemap-series';

export const SUNBURST_ROOT_PARENT_ID = 'SUNBURST_ROOT_PARENT_ID';

/**
 * Builds the Highcharts points of the sunburst series: a center point with the measure title,
 * then one point per category member, sorted by value within each parent and colored per ring.
 *
 * A member's color comes from the category's `seriesToColorMap` entry when it has one; otherwise
 * the ring's color (the category color or the palette color) is spread over light-to-dark shades,
 * with larger members getting darker shades.
 *
 * @param chartData - The categorical chart data.
 * @param dataOptions - The categorical data options.
 * @param themeSettings - The theme, whose palette supplies the ring colors. Optional.
 * @returns The points. With no categories, only the center point carrying the total `value`, or
 *   an empty array when that total is not a number.
 */
export function prepareSunburstDataItems(
  chartData: CategoricalChartData,
  dataOptions: CategoricalChartDataOptionsInternal,
  themeSettings?: CompleteThemeSettingsInternal,
) {
  const rootDataItem = {
    id: SUNBURST_ROOT_PARENT_ID,
    name: getDataOptionTitle(dataOptions.y[0]),
    custom: { level: 0, levelsCount: chartData.xAxisCount },
  };

  // When chart has no categories, attaching a value to a root to prevent Highcharts id label
  if (dataOptions.breakBy.length === 0) {
    const rootValue = chartData.series[0]?.data[0]?.value;

    return typeof rootValue === 'number' && !Number.isNaN(rootValue)
      ? [{ ...rootDataItem, value: rootValue }]
      : [];
  }

  // prepareTreemapDataItems used here because treemap and sunburst
  // have similar data items structure, just sunburst need few more changes after
  const dataItems = prepareTreemapDataItems(chartData, dataOptions, themeSettings).map((item) => {
    if (item.parent === '') {
      return {
        ...item,
        parent: SUNBURST_ROOT_PARENT_ID,
      };
    }
    return item;
  });

  const sortedDataItems = sortSunburstDataItems(dataItems);
  const coloredAndSortedDataItems = handleSunburstSeriesColor(
    sortedDataItems,
    dataOptions,
    themeSettings,
  );

  return [rootDataItem, ...coloredAndSortedDataItems];
}

/**
 * Returns the custom values of a sunburst data item, which every item built from the treemap
 * data items carries.
 *
 * @param item - The sunburst data item.
 * @returns The item's custom values.
 */
function getItemCustom(item: SeriesPointStructure): NonNullable<SeriesPointStructure['custom']> {
  if (!item.custom) {
    throw new Error('Sunburst data item has no custom values');
  }
  return item.custom;
}

/**
 * Returns the zero-based ring index of a sunburst data item, or `undefined` when the item has no
 * level.
 *
 * @param item - The sunburst data item.
 * @returns The ring index.
 */
function getItemRingIndex(item: SeriesPointStructure): number | undefined {
  const { level } = getItemCustom(item);
  return level === undefined ? undefined : level - 1;
}

function handleSunburstSeriesColor(
  series: SeriesPointStructure[],
  dataOptions: CategoricalChartDataOptionsInternal,
  themeSettings?: CompleteThemeSettingsInternal,
) {
  const MAX_BRIGHTNESS_PERCENT = 0.3;
  const seriesColorMapByLevels = prepareColorMapByLevels(dataOptions);

  const levelsMembersTotals = dataOptions.breakBy.map(() => new Map<string | undefined, number>());
  series.forEach((item) => {
    const ringIndex = getItemRingIndex(item);
    const relatedMap = ringIndex === undefined ? undefined : levelsMembersTotals[ringIndex];
    if (relatedMap) {
      const prevTotal = relatedMap.get(item.name) ?? 0;
      const itemValue = item.value ?? (item.custom?.subtotalValue as number) ?? 0;
      relatedMap.set(item.name, prevTotal + itemValue);
    }
  });

  const levelsWithSortedMembers = levelsMembersTotals.map((levelTotals) => {
    return Array.from(levelTotals.entries())
      .sort(([, valueA], [, valueB]) => valueA - valueB)
      .map(([key]) => key);
  });

  const levelsMembersColorMaps = levelsWithSortedMembers.map((levelSortedMembers, index) => {
    const map = new Map<string | undefined, string>();
    const paletteColor = getPaletteColor(themeSettings?.palette.variantColors, index);
    const color =
      (dataOptions.breakBy[index]?.color as UniformDataColorOptions)?.color || paletteColor;
    const colorSteps = getExplicitColorSteps(
      scaleBrightness(color, MAX_BRIGHTNESS_PERCENT),
      scaleBrightness(color, -MAX_BRIGHTNESS_PERCENT),
      levelSortedMembers.length,
    );

    levelSortedMembers.forEach((member, index) => {
      map.set(member, colorSteps[index]);
    });

    return map;
  });

  return series.map((item) => {
    const colorBySeriesName =
      seriesColorMapByLevels[(item.custom?.level || '') as number]?.[item?.name || ''];
    const ringIndex = getItemRingIndex(item);
    const colorFromColorMap =
      ringIndex === undefined ? undefined : levelsMembersColorMaps[ringIndex]?.get(item.name);

    return {
      ...item,
      color: colorBySeriesName || colorFromColorMap,
    };
  });
}

function prepareColorMapByLevels(dataOptions: CategoricalChartDataOptionsInternal) {
  return dataOptions.breakBy.reduce<Record<number, ValueToColorMap>>((map, { column }, index) => {
    if (dataOptions?.seriesToColorMap?.[column.name]) {
      map[index + 1] = dataOptions.seriesToColorMap[column.name] as ValueToColorMap;
    }
    return map;
  }, {});
}

function sortSunburstDataItems(items: SeriesPointStructure[]): SeriesPointStructure[] {
  const byParentMap = new Map<string, SeriesPointStructure[]>();
  const parentsTotalMap = new Map<string | undefined, number>();

  items.forEach((item) => {
    if (item.parent) {
      const siblings = byParentMap.get(item.parent);
      if (siblings) {
        siblings.push(item);
      } else {
        byParentMap.set(item.parent, [item]);
      }
    }
  });

  Array.from(byParentMap.values())
    .sort((itemA, itemB) => {
      return (itemB[0]?.custom?.level ?? 0) - (itemA[0]?.custom?.level ?? 0);
    })
    .forEach((items) => {
      items.forEach((item) => {
        const value = item.value ?? parentsTotalMap.get(item.id) ?? 0;
        const currentTotal = parentsTotalMap.get(item.parent) || 0;
        parentsTotalMap.set(item.parent, currentTotal + value);

        if (item.id) {
          getItemCustom(item).subtotalValue = parentsTotalMap.get(item.id);
        }
      });
    });

  const result: SeriesPointStructure[] = [];
  byParentMap.forEach((children) => {
    children.sort((itemA, itemB) => {
      const valueA = itemA.value ?? parentsTotalMap.get(itemA.id) ?? 0;
      const valueB = itemB.value ?? parentsTotalMap.get(itemB.id) ?? 0;
      return valueA - valueB;
    });
    result.push(...children);
  });

  return result;
}
