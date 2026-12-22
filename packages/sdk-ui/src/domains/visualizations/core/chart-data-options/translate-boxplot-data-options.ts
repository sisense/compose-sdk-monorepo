import type { Attribute, CalculatedMeasureColumn, Column, MeasureColumn } from '@sisense/sdk-data';
import { analyticsFactory, isSortDirection } from '@sisense/sdk-data';

import type {
  BoxplotChartCustomDataOptions,
  BoxplotChartDataOptions,
  BoxplotChartDataOptionsInternal,
  BoxWhiskerType,
  StyledColumn,
  StyledMeasureColumn,
} from './types.js';
import {
  getDataOptionTitle,
  normalizeColumn,
  normalizeMeasureColumn,
  splitColumn,
} from './utils.js';

const boxWhiskerValues = (target: Attribute, type: BoxWhiskerType) => {
  switch (type) {
    case 'iqr':
      return analyticsFactory.boxWhiskerIqrValues(target);
    case 'extremums':
      return analyticsFactory.boxWhiskerExtremumsValues(target);
    case 'standardDeviation':
      return analyticsFactory.boxWhiskerStdDevValues(target);
  }
};

const boxWhiskerOutliers = (target: Attribute, type: BoxWhiskerType): Attribute | undefined => {
  switch (type) {
    case 'iqr':
      return analyticsFactory.boxWhiskerIqrOutliers(target);
    case 'standardDeviation':
      return analyticsFactory.boxWhiskerStdDevOutliers(target);
  }
  return undefined;
};

/**
 * Builds the six box-and-whisker measures (box min, median, box max, whisker min, whisker max,
 * outlier count) and, when enabled, the outliers attribute for a target column. The target's style is
 * copied onto each of them.
 *
 * @param targetValue - The column whose distribution the box plot shows.
 * @param boxType - How whiskers and outliers are computed (`'iqr'` or `'standardDeviation'`).
 * @param outliersEnabled - Whether to build the outliers attribute.
 * @returns The six measures, and the outliers attribute or `undefined`.
 */
export const generateBoxplotValues = (
  targetValue: Column | StyledColumn,
  boxType: BoxWhiskerType,
  outliersEnabled: boolean,
) => {
  const { column: targetColumn, style: valueStyle } = splitColumn(targetValue);
  const measures = boxWhiskerValues(targetColumn as Attribute, boxType);
  let values: (MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn)[] = measures;
  let outliers: Column | StyledColumn | undefined;

  if (valueStyle) {
    // A measure sorts only by a sort direction; a pivot rows sort of the target doesn't apply to it.
    const { sortType, ...measureStyle } = valueStyle;
    values = measures.map(
      (value): StyledMeasureColumn => ({
        column: value,
        ...measureStyle,
        ...(isSortDirection(sortType) && { sortType }),
      }),
    );
  }

  if (outliersEnabled) {
    outliers = boxWhiskerOutliers(targetColumn as Attribute, boxType);

    if (outliers && valueStyle) {
      outliers = {
        column: outliers,
        ...valueStyle,
      };
    }
  }

  return {
    values,
    outliers,
  };
};

const isBoxplotCustomDataOptions = (
  dataOptions: BoxplotChartDataOptions | BoxplotChartCustomDataOptions,
): dataOptions is BoxplotChartCustomDataOptions => dataOptions.value.length > 1;

const emptyBoxplotChartDataOptionsInternal = (): BoxplotChartDataOptionsInternal => ({
  valueTitle: '',
});

/**
 * Translates box-plot data options to the internal shape. With one value, the six measures and the
 * outliers are generated from it; with more than one, they are taken as given, in order (box min,
 * median, box max, whisker min, whisker max, outlier count).
 *
 * @param boxplotDataOptions - Box-plot data options, generated or custom.
 * @returns Internal options, or only an empty `valueTitle` when there is no value.
 */
export const translateBoxplotDataOptions = (
  boxplotDataOptions: BoxplotChartDataOptions | BoxplotChartCustomDataOptions,
): BoxplotChartDataOptionsInternal => {
  const { category } = boxplotDataOptions;

  if (boxplotDataOptions.value.length === 0) {
    return emptyBoxplotChartDataOptionsInternal();
  }

  let values: (MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn)[];
  let outliers: Column | StyledColumn | undefined;
  let valueTitle: string;

  if (isBoxplotCustomDataOptions(boxplotDataOptions)) {
    values = boxplotDataOptions.value as (
      | MeasureColumn
      | CalculatedMeasureColumn
      | StyledMeasureColumn
    )[];
    valueTitle = boxplotDataOptions.valueTitle;
    outliers = boxplotDataOptions.outliers?.[0];
  } else {
    const { outliersEnabled, boxType } = boxplotDataOptions;
    const targetValue = normalizeColumn(boxplotDataOptions.value[0]);
    const { values: generatedValues, outliers: generatedOutliers } = generateBoxplotValues(
      targetValue,
      boxType,
      !!outliersEnabled,
    );
    values = generatedValues;
    outliers = generatedOutliers;
    valueTitle = getDataOptionTitle(targetValue);
  }

  const [boxMin, boxMedian, boxMax, whiskerMin, whiskerMax, outliersCount] = values;

  return {
    category: category[0] && normalizeColumn(category[0]),
    boxMin: boxMin && normalizeMeasureColumn(boxMin),
    boxMedian: boxMedian && normalizeMeasureColumn(boxMedian),
    boxMax: boxMax && normalizeMeasureColumn(boxMax),
    whiskerMin: whiskerMin && normalizeMeasureColumn(whiskerMin),
    whiskerMax: whiskerMax && normalizeMeasureColumn(whiskerMax),
    outliersCount: outliersCount && normalizeMeasureColumn(outliersCount),
    outliers: outliers && normalizeColumn(outliers),
    valueTitle,
  };
};
