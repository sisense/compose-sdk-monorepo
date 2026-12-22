import type { Attribute, CalculatedColumn, Column } from '@sisense/sdk-data';
import { MetadataTypes } from '@sisense/sdk-data';
import type { PointClickEventObject } from '@sisense/sisense-charts';
import camelCase from 'lodash-es/camelCase';

import {
  getSelectableWidgetAttributes,
  widgetSelectionOfKey,
} from '@/domains/dashboarding/common-filters/selection-utils';
import {
  isMeasureColumn,
  translateColumnToAttribute,
} from '@/domains/visualizations/core/chart-data-options/utils';
import {
  isBoxplot,
  isCartesian,
  isCategorical,
  isRange,
  isSankey,
  isScatter,
} from '@/domains/visualizations/core/chart-options-processor/translations/types';
import { abilitiesOfAnyKey } from '@/domains/widgets/widget-identity';
import { isSameAttribute } from '@/shared/utils/filters';
import type {
  CartesianChartDataOptions,
  DrilldownSelection,
  SankeyChartDataOptions,
  ScatterDataPoint,
  StyledColumn,
} from '@/types';
import type { ChartDataOptions, ChartType, DataPoint, ScatterChartDataOptions } from '@/types';

import type { AnyColumn } from '../visualizations/core/chart-data-options/types';
import type { Hierarchy } from './hierarchy-model';

/**
 * Returns the attribute a drilldown starts from: the first selectable attribute of the chart's
 * data options.
 *
 * @param chartType - The chart type.
 * @param dataOptions - The chart data options.
 * @returns The initial drilldown dimension, or `undefined` when the chart has no selectable
 *   attribute.
 */
export function getDrilldownInitialDimension(
  chartType: ChartType,
  dataOptions: ChartDataOptions,
): Attribute | undefined {
  return getSelectableWidgetAttributes(widgetSelectionOfKey(chartType), dataOptions)[0];
}

/**
 * Checks whether a chart type accepts drilled data options: its widget abilities declare
 * `drilldown`. An unknown chart type (from untyped props) does not.
 *
 * @param chartType - The chart type.
 * @returns True when the chart type supports drilldown.
 */
function isSupportedChartForDrilldown(chartType: ChartType) {
  return abilitiesOfAnyKey(chartType).drilldown;
}

function isValidChartConfigurationForDrilldown(
  chartType: ChartType,
  dataOptions: ChartDataOptions,
) {
  // Drilldown requires the chart to have at least one "selectable" attribute (target category)
  // When multiple selectable attributes exist, the first one is used
  return getSelectableWidgetAttributes(widgetSelectionOfKey(chartType), dataOptions).length >= 1;
}

/**
 * Checks whether drilldown can be applied to a chart: its type supports drilldown and its data
 * options have at least one selectable attribute.
 *
 * @param chartType - The chart type.
 * @param dataOptions - The chart data options.
 * @returns True when drilldown is applicable to the chart.
 */
export function isDrilldownApplicableToChart(chartType: ChartType, dataOptions: ChartDataOptions) {
  return (
    isValidChartConfigurationForDrilldown(chartType, dataOptions) &&
    isSupportedChartForDrilldown(chartType)
  );
}

/**
 * Replaces the drilldown target of the chart data options with the drilldown dimension: the
 * first non-calculated category (cartesian, categorical, boxplot and range charts replace the
 * whole `category` array; sankey replaces only that stage), or the first drillable scatter data
 * option among `x`, `y`, `breakByPoint` and `breakByColor`.
 *
 * @param chartType - The chart type.
 * @param dataOptions - The chart data options.
 * @param drilldownDimension - The dimension to drill into.
 * @returns The data options with the drilldown dimension applied, or the input data options when
 *   there is no target or it already holds that dimension.
 */
export function applyDrilldownDimension(
  chartType: ChartType,
  dataOptions: ChartDataOptions,
  drilldownDimension: Attribute,
): ChartDataOptions {
  const shouldUpdateDataOption = (
    currentDataOption: Column | CalculatedColumn | StyledColumn | undefined,
  ): boolean => {
    return (
      !!currentDataOption &&
      !isSameAttribute(drilldownDimension, translateColumnToAttribute(currentDataOption))
    );
  };

  // Sankey requires ≥2 category stages. Replacing the whole `category` array
  // with a single drilled dimension would break the chart (and wipe other
  // flow stages).
  if (isSankey(chartType)) {
    const sankeyDataOptions = dataOptions as SankeyChartDataOptions;
    const targetIndex = sankeyDataOptions.category.findIndex(
      (c) => !MetadataTypes.isCalculatedAttribute(translateColumnToAttribute(c)),
    );
    if (targetIndex >= 0 && shouldUpdateDataOption(sankeyDataOptions.category[targetIndex])) {
      const nextCategory = [...sankeyDataOptions.category];
      nextCategory[targetIndex] = drilldownDimension;
      return {
        ...sankeyDataOptions,
        category: nextCategory,
      };
    }
    return dataOptions;
  }

  if (
    isCartesian(chartType) ||
    isCategorical(chartType) ||
    isBoxplot(chartType) ||
    isRange(chartType)
  ) {
    // Target the first drillable category (skipping calculated dimensions which are not drillable)
    const targetDataOption = (dataOptions as CartesianChartDataOptions).category.find(
      (c) => !MetadataTypes.isCalculatedAttribute(translateColumnToAttribute(c)),
    );
    if (shouldUpdateDataOption(targetDataOption)) {
      return {
        ...dataOptions,
        category: [drilldownDimension],
      };
    }
  } else if (isScatter(chartType)) {
    const scatterDataOptions = dataOptions as ScatterChartDataOptions;
    const scatterTargetKeys = ['x', 'y', 'breakByPoint', 'breakByColor'] as const;
    const drilldownTargetDataOptionKey = scatterTargetKeys.find((key) =>
      isScatterDataOptionDrillable(scatterDataOptions[key]),
    );

    if (drilldownTargetDataOptionKey) {
      const targetDataOption = scatterDataOptions[drilldownTargetDataOptionKey] as
        | Column
        | StyledColumn
        | undefined;
      if (shouldUpdateDataOption(targetDataOption)) {
        return {
          ...scatterDataOptions,
          [drilldownTargetDataOptionKey]: drilldownDimension,
        };
      }
    }
  }

  return dataOptions;
}

/**
 * Returns true when a scatter data-option is eligible as a drilldown target.
 *
 * @param dataOption - The scatter data option.
 * @returns True when the data option is set, is not a measure and is not a calculated attribute.
 */
function isScatterDataOptionDrillable(dataOption: AnyColumn | undefined): boolean {
  return (
    !!dataOption &&
    !isMeasureColumn(dataOption) &&
    !MetadataTypes.isCalculatedAttribute(translateColumnToAttribute(dataOption))
  );
}

/**
 * Normalizes the selected data points for drilldown: a scatter point is turned into a data point
 * whose category value is the value of the scatter drilldown target; other points are returned as
 * they are.
 *
 * @param points - The selected data points.
 * @param nativeEvent - The native event of the selection.
 * @param dataOptions - The chart data options.
 * @returns The data points to use as drilldown selection points.
 */
export function prepareDrilldownSelectionPoints(
  points: (DataPoint | ScatterDataPoint)[],
  nativeEvent: MouseEvent,
  dataOptions: ChartDataOptions,
) {
  return points.map((point) => {
    const scatterTargetDataOptionsKeys = ['x', 'y', 'breakByPoint', 'breakByColor'];
    const isScatterPoint = [...scatterTargetDataOptionsKeys, 'size'].some(
      (propName) => propName in point,
    );
    const drilldownTargetDataOptionsKey = scatterTargetDataOptionsKeys.find((key) =>
      isScatterDataOptionDrillable(
        (dataOptions as ScatterChartDataOptions)[
          key as 'x' | 'y' | 'breakByPoint' | 'breakByColor'
        ],
      ),
    );
    if (isScatterPoint) {
      const event = nativeEvent as PointClickEventObject;
      const isMultiSelectionEvent = event.type === 'mouseup';
      // todo: add multi-selection support after extending 'points'
      if (isMultiSelectionEvent) {
        console.warn('No drilldown support for multi-selection in scatter chart');
      }
      // Without a drillable scatter data option there is no target value to read
      const value =
        drilldownTargetDataOptionsKey &&
        (isMultiSelectionEvent
          ? (point as Record<string, unknown>)[drilldownTargetDataOptionsKey]
          : (event.point.options.custom as Record<string, unknown>)[
              camelCase(`{masked ${drilldownTargetDataOptionsKey}`)
            ]);
      return {
        categoryValue: value,
        categoryDisplayValue: value,
      } as DataPoint;
    }

    return point as DataPoint;
  });
}

/**
 * Collects the available drilldown paths based on the provided paths and currently selected attributes.
 * @param drilldownPaths - The available drilldown paths (attributes or hierarchies).
 * @param selectedAttributes - The currently selected attributes in the drilldown chain.
 * @returns Filtered drilldown paths that are still available for selection.
 */
export function getAvailableDrilldownPaths(
  drilldownPaths: (Attribute | Hierarchy)[],
  selectedAttributes: Attribute[],
): (Attribute | Hierarchy)[] {
  return drilldownPaths.filter((drilldownPath) => {
    const isAttribute = MetadataTypes.isAttribute(drilldownPath);

    if (isAttribute) {
      const dimension = drilldownPath;
      return selectedAttributes.every(
        (selectedAttribute) => !isSameAttribute(selectedAttribute, dimension),
      );
    }

    const hierarchy = drilldownPath;
    return selectedAttributes.every(
      (attribute, index) =>
        hierarchy.levels[index] && isSameAttribute(attribute, hierarchy.levels[index]),
    );
  });
}

/**
 * Collects the currently selected attributes in the drilldown chain.
 * @param initialDimension - The initial dimension.
 * @param drilldownSelections - The drilldown selections.
 * @returns The currently selected attributes in the drilldown chain.
 */
export function getSelectedDrilldownAttributes(
  initialDimension: Attribute | Column | StyledColumn,
  drilldownSelections: DrilldownSelection[],
): Attribute[] {
  return [
    translateColumnToAttribute(initialDimension),
    ...drilldownSelections.map(({ nextDimension }) => nextDimension),
  ];
}
