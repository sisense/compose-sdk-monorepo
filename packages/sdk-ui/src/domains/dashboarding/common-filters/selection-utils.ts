import type { Attribute, Column, Filter, MembersFilter } from '@sisense/sdk-data';
import { isDatetime, isLevelAttribute, isMembersFilter, MetadataTypes } from '@sisense/sdk-data';
import groupBy from 'lodash-es/groupBy';
import partition from 'lodash-es/partition';
import uniq from 'lodash-es/uniq';

import type {
  PivotTableDataOptions,
  SankeyChartDataOptions,
  ScattermapChartDataOptions,
} from '@/domains/visualizations/core/chart-data-options/types.js';
import {
  isMeasureColumn,
  translateColumnToAttribute,
} from '@/domains/visualizations/core/chart-data-options/utils.js';
import {
  isAreamap,
  isBoxplot,
  isCalendarHeatmap,
  isCartesian,
  isCategorical,
  isRange,
  isSankey,
  isScatter,
  isScattermap,
} from '@/domains/visualizations/core/chart-options-processor/translations/types.js';
import {
  type BuiltInWidgetKey,
  type CustomWidgetKey,
  familyOfKey,
  isBuiltInWidgetKey,
  isCustomWidgetKey,
  type WidgetKey,
} from '@/domains/widgets/widget-identity';
import { MenuSectionIds } from '@/infra/contexts/menu-provider/menu-ids';
import { haveSameAttribute } from '@/shared/utils/filters-comparator.js';
import { clearMembersFilter, isIncludeAllFilter } from '@/shared/utils/filters.js';
import type {
  AreamapDataPoint,
  AttributeDataPointEntry,
  BoxplotDataPoint,
  CalendarHeatmapChartDataOptions,
  CalendarHeatmapDataPoint,
  CartesianChartDataOptions,
  CategoricalChartDataOptions,
  ChartDataOptions,
  ChartDataPoint,
  ChartType,
  DataPoint,
  DataPointEntry,
  GenericDataOptions,
  MenuItemSection,
  PivotTableDataPoint,
  ScatterChartDataOptions,
  ScatterDataPoint,
  ScattermapDataPoint,
  StyledColumn,
} from '@/types.js';

import type { AbstractDataPointWithEntries } from './types.js';
import { createCommonFilter, getFilterByAttribute, isEqualMembersFilters } from './utils.js';

export const SELECTION_TITLE_MAXIMUM_ITEMS = 2;

type DataSelection = {
  attribute: Attribute;
  values: (string | number)[];
  displayValues: string[];
};

/**
 * Extracts entries from a data point's entries object for a specific path.
 * Normalizes single entries to arrays.
 *
 * @param entries - The entries object from a data point.
 * @param path - The path key to extract entries from.
 * @returns Array of entries.
 */
function extractEntriesFromPath(
  entries: Record<string, DataPointEntry | DataPointEntry[]>,
  path: string,
): DataPointEntry[] {
  const entriesByPath = entries[path];

  if (!entriesByPath) {
    return [];
  }

  return Array.isArray(entriesByPath) ? entriesByPath : [entriesByPath];
}

/**
 * Converts chart data points into filter selections by extracting attribute information
 * from specified entry paths and grouping by attribute expression (with granularity for datetime level attributes).
 *
 * @param points - Array of data points with entries.
 * @param selectablePaths - Array of entry path keys to extract (e.g., ['category'], ['x', 'y']).
 * @returns Array of data selections grouped by attribute.
 */
function getSelectionsFromPoints(
  points: AbstractDataPointWithEntries[],
  selectablePaths: string[],
): DataSelection[] {
  // Early return for empty inputs
  if (!points.length || !selectablePaths.length) {
    return [];
  }

  // Extract all entries from selectable paths across all points
  const selectableEntriesArray = points.flatMap(({ entries = {} }) =>
    selectablePaths
      .flatMap((selectablePath) => extractEntriesFromPath(entries, selectablePath))
      .filter(
        (entry): entry is AttributeDataPointEntry => 'attribute' in entry && !!entry.attribute,
      ),
  );

  // Group entries by attribute expression
  const groupedEntries = groupBy(selectableEntriesArray, ({ attribute }) =>
    isLevelAttribute(attribute) && isDatetime(attribute.type)
      ? `${attribute.expression}.${attribute.granularity}`
      : attribute.expression,
  );

  // Convert grouped entries to DataSelection objects
  return Object.values(groupedEntries)
    .filter((entries): entries is AttributeDataPointEntry[] => {
      // Ensure we have entries with a valid attribute. Calculated dimensions are included —
      // they can back a members filter, so clicking such a point cross-filters like a regular field.
      return entries.length > 0 && !!entries[0].attribute;
    })
    .map((entries) => {
      // At this point, we know entries[0].attribute exists due to the filter above
      const attribute = entries[0].attribute;

      // Filter out undefined values and get unique values
      const values = uniq(
        entries
          .map(({ value }) => value)
          .filter((value): value is string | number => value !== undefined && value !== null),
      );

      const displayValues = uniq(
        entries
          .map(({ displayValue }) => displayValue)
          .filter((displayValue): displayValue is string => displayValue !== undefined),
      );

      return {
        attribute,
        values,
        displayValues,
      };
    });
}

function getCartesianChartSelections(points: DataPoint[]): DataSelection[] {
  return getSelectionsFromPoints(points, ['category']);
}

function getBoxplotChartSelections(points: Array<DataPoint | ScatterDataPoint>): DataSelection[] {
  return getSelectionsFromPoints(points, ['category']);
}

/**
 * Note: treemap selection works differently to other widgets,
 * it selects only the currently clicked level while deselects all other levels.
 */
function getTreemapChartSelections(
  points: DataPoint[],
  dataOptions: CategoricalChartDataOptions,
): DataSelection[] {
  const selections = getSelectionsFromPoints(points, ['category']);
  const pointLevelIndex = selections.length - 1;
  const pointLevelAttribute = translateColumnToAttribute(dataOptions.category[pointLevelIndex]);

  // if the target (point level) is a calculated attribute, return empty selections
  if (MetadataTypes.isCalculatedAttribute(pointLevelAttribute)) {
    return [];
  }

  return dataOptions.category
    .map((dataOption, index) => {
      const isPointLevel = pointLevelIndex === index;
      const attribute = translateColumnToAttribute(dataOption);
      const isCalculatedAttribute = MetadataTypes.isCalculatedAttribute(attribute);

      // skip calculated attributes from deselection logic
      if (isCalculatedAttribute) {
        return undefined;
      }

      if (isPointLevel) {
        return selections[index];
      }

      // deselect all other levels
      return {
        attribute,
        values: [],
        displayValues: [],
      };
    })
    .filter((selection): selection is DataSelection => selection !== undefined);
}

function getScatterChartSelections(points: ScatterDataPoint[]): DataSelection[] {
  return getSelectionsFromPoints(points, ['x', 'y', 'breakByPoint', 'breakByColor']);
}

function getScattermapChartSelections(points: ScattermapDataPoint[]): DataSelection[] {
  return getSelectionsFromPoints(points, ['geo']);
}

function getAreamapChartSelections(points: AreamapDataPoint[]): DataSelection[] {
  return getSelectionsFromPoints(points, ['geo']);
}

function getCalendarHeatmapChartSelections(points: CalendarHeatmapDataPoint[]): DataSelection[] {
  return getSelectionsFromPoints(points, ['date']);
}

function getSankeyChartSelections(points: DataPoint[]): DataSelection[] {
  return getSelectionsFromPoints(points, ['category']);
}

function getPivotTableSelections(points: PivotTableDataPoint[]): DataSelection[] {
  const selectablePoints = points.filter((point) => point.isDataCell && !point.isTotalCell);
  return getSelectionsFromPoints(
    selectablePoints.map((point) => {
      // if values available, pivot pick all entries
      if (point.entries?.values?.length) {
        return point;
      }
      // if no values available, pivot pick only row or column that was selected
      return {
        ...point,
        entries: {
          rows: point.entries.rows?.slice(-1) ?? [],
          columns: point.entries.columns?.slice(-1) ?? [],
          values: [],
        },
      };
    }),
    ['rows', 'columns', 'values'],
  );
}

/**
 * Gets selections from custom widget data points.
 * Custom widgets can have arbitrary data option keys, so we extract all
 * non-measure column keys and use them as selectable paths.
 *
 * @param points - Array of custom widget data points with entries.
 * @param dataOptions - The GenericDataOptions defining the data structure.
 * @returns Array of data selections.
 */
function getCustomWidgetSelections(
  points: AbstractDataPointWithEntries[],
  dataOptions: GenericDataOptions,
): DataSelection[] {
  // Get all keys from dataOptions that contain non-measure columns (attributes).
  // Values must be arrays (pivot-style options may include non-array fields such as `grandTotals`).
  const selectablePaths = Object.entries(dataOptions)
    .filter(
      ([, columns]) => Array.isArray(columns) && columns.some((column) => !isMeasureColumn(column)),
    )
    .map(([key]) => key);

  return getSelectionsFromPoints(points, selectablePaths);
}

/**
 * Checks whether a widget key belongs to a custom widget type. Props from untyped callers
 * (JavaScript, Angular, Vue) may have no key at all, for example a chart widget without a chart
 * type; such a widget gets no selection strategy.
 *
 * @param key - The widget key, possibly missing at run time.
 * @returns `true` for a `custom:` key.
 */
const isCustomKey = (key: WidgetKey): key is CustomWidgetKey =>
  typeof key === 'string' && isCustomWidgetKey(key);

/**
 * Narrows a built-in widget key to a chart type. A chart type without a manifest (for example
 * `'image'`) passes too: no selection strategy matches it, so it gets none.
 *
 * @param key - The built-in widget key.
 * @returns `true` unless the key is a non-chart built-in widget type.
 */
const isChartTypeKey = (key: BuiltInWidgetKey): key is ChartType =>
  !isBuiltInWidgetKey(key) || familyOfKey(key) === 'chart';

/**
 * Returns the selections that data points of a widget make: the per-type selection strategy.
 *
 * The strategies are chosen by widget key in this one place, a known exception to the
 * modularity principle (one per-type table, kept here and nowhere else). Every custom widget type
 * (plugins, the tabber) uses the generic strategy over its data options; a built-in type without
 * a strategy makes no selections.
 *
 * @param widgetKey - The registry key of the widget type.
 * @param dataOptions - The widget's data options.
 * @param points - The data points.
 * @returns The selections.
 */
export function getWidgetSelections(
  widgetKey: WidgetKey,
  dataOptions: ChartDataOptions | PivotTableDataOptions | GenericDataOptions,
  points: Array<ChartDataPoint | PivotTableDataPoint | AbstractDataPointWithEntries>,
): DataSelection[] {
  if (isCustomKey(widgetKey)) {
    return getCustomWidgetSelections(
      points as AbstractDataPointWithEntries[],
      dataOptions as GenericDataOptions,
    );
  } else if (widgetKey === 'pivot') {
    return getPivotTableSelections(points as PivotTableDataPoint[]);
  } else if (!isChartTypeKey(widgetKey)) {
    return [];
  } else if (widgetKey === 'treemap' || widgetKey === 'sunburst') {
    return getTreemapChartSelections(
      points as DataPoint[],
      dataOptions as CategoricalChartDataOptions,
    );
  } else if (isCartesian(widgetKey) || widgetKey === 'pie' || widgetKey === 'funnel') {
    return getCartesianChartSelections(points as DataPoint[]);
  } else if (isBoxplot(widgetKey)) {
    return getBoxplotChartSelections(points as BoxplotDataPoint[]);
  } else if (isScatter(widgetKey)) {
    return getScatterChartSelections(points as ScatterDataPoint[]);
  } else if (isScattermap(widgetKey)) {
    return getScattermapChartSelections(points as ScattermapDataPoint[]);
  } else if (isAreamap(widgetKey)) {
    return getAreamapChartSelections(points as AreamapDataPoint[]);
  } else if (isCalendarHeatmap(widgetKey)) {
    return getCalendarHeatmapChartSelections(points as CalendarHeatmapDataPoint[]);
  } else if (isSankey(widgetKey)) {
    return getSankeyChartSelections(points as DataPoint[]);
  }

  return [];
}

/**
 * Returns the attributes of a widget that can drive an interaction (cross-filtering or drilldown).
 *
 * Calculated dimensions are excluded by default, which is what drilldown needs (a calculated
 * dimension cannot be a drilldown target). Cross-filtering opts in via `includeCalculatedAttributes`
 * so a calculated-dimension-backed widget can create a filter — except on treemap/sunburst, whose
 * level-based selection cannot represent a calculated dimension, so they always exclude it (this
 * avoids registering a cross-filter affordance that cannot produce a filter).
 *
 * Chosen by widget key like {@link getWidgetSelections}: custom widget types use every
 * non-measure column, a built-in type without a strategy has none.
 *
 * @param widgetKey - The registry key of the widget type.
 * @param dataOptions - The widget's data options.
 * @param includeCalculatedAttributes - Opt in to treating calculated dimensions as selectable (for
 * cross-filtering); defaults to `false` (drilldown behavior).
 * @returns The attributes eligible for the requested interaction.
 */
export function getSelectableWidgetAttributes(
  widgetKey: WidgetKey,
  dataOptions: ChartDataOptions | PivotTableDataOptions | GenericDataOptions,
  includeCalculatedAttributes = false,
) {
  let targetDataOptions: (Column | StyledColumn)[] = [];

  if (isCustomKey(widgetKey)) {
    targetDataOptions = getAllSelectableColumnsForCustomWidget(dataOptions as GenericDataOptions);
  } else if (widgetKey === 'pivot') {
    targetDataOptions = [
      ...((dataOptions as PivotTableDataOptions).rows || []),
      ...((dataOptions as PivotTableDataOptions).columns || []),
    ];
  } else if (!isChartTypeKey(widgetKey)) {
    targetDataOptions = [];
  } else if (
    isCartesian(widgetKey) ||
    isCategorical(widgetKey) ||
    isBoxplot(widgetKey) ||
    isRange(widgetKey)
  ) {
    targetDataOptions = [...(dataOptions as CartesianChartDataOptions).category];
  } else if (isScatter(widgetKey)) {
    targetDataOptions = [
      (dataOptions as ScatterChartDataOptions).x,
      (dataOptions as ScatterChartDataOptions).y,
      (dataOptions as ScatterChartDataOptions).breakByPoint,
      (dataOptions as ScatterChartDataOptions).breakByColor,
    ].filter((a): a is Column | StyledColumn => !!(a && !isMeasureColumn(a)));
  } else if (isScattermap(widgetKey) || isAreamap(widgetKey)) {
    targetDataOptions = [...(dataOptions as ScattermapChartDataOptions).geo];
  } else if (isCalendarHeatmap(widgetKey)) {
    targetDataOptions = [(dataOptions as CalendarHeatmapChartDataOptions).date];
  } else if (isSankey(widgetKey)) {
    targetDataOptions = [...(dataOptions as SankeyChartDataOptions).category];
  }

  // Treemap/sunburst selection is level-based and cannot represent a calculated dimension, so a CD
  // is never selectable there even when opted in — otherwise the widget would register a
  // cross-filter affordance that can never produce a filter (see getTreemapChartSelections).
  const canSelectCalculatedAttributes =
    includeCalculatedAttributes && widgetKey !== 'treemap' && widgetKey !== 'sunburst';

  return targetDataOptions
    .map(translateColumnToAttribute)
    .filter(
      (attribute) =>
        canSelectCalculatedAttributes || !MetadataTypes.isCalculatedAttribute(attribute),
    );
}

/**
 * Returns all selectable columns for a custom widget.
 *
 * @param dataOptions - The data options for the custom widget.
 * @returns All selectable columns for the custom widget.
 */
function getAllSelectableColumnsForCustomWidget(
  dataOptions: GenericDataOptions,
): (Column | StyledColumn)[] {
  return Object.values(dataOptions).flatMap((columns) =>
    Array.isArray(columns)
      ? columns.filter((column): column is StyledColumn => !isMeasureColumn(column))
      : [],
  );
}

/**
 * Applies unselection rules to a given filter based on the existing filters.
 * If the filter matches or partially matches the existing filter, it will apply
 * unselection logic and return a modified filter. Otherwise, it returns `null`.
 */
function applyUnselectionRulesToFilter(
  selectionFilter: Filter,
  existingFilters: Filter[],
  allowPartialUnselection: boolean,
): Filter | null {
  const existingFilter = getFilterByAttribute(existingFilters, selectionFilter.attribute);

  if (!existingFilter || isIncludeAllFilter(existingFilter)) {
    return null;
  }

  if (isEqualMembersFilters(selectionFilter, existingFilter)) {
    return clearMembersFilter(selectionFilter);
  }

  if (isMembersFilter(existingFilter) && allowPartialUnselection) {
    const [intersectedMembers, differentMembers] = partition(existingFilter.members, (member) =>
      (selectionFilter as MembersFilter).members.includes(member),
    );

    const shouldUnselect =
      intersectedMembers.length === (selectionFilter as MembersFilter).members.length &&
      differentMembers.length;

    if (shouldUnselect) {
      return createCommonFilter(selectionFilter.attribute, differentMembers, [existingFilter]);
    }
  }

  return null;
}

type FiltersWithSelectionFlag = {
  filters: Filter[];
  isSelection: boolean;
};

/**
 * Applies unselection rules to a set of filters based on existing filters and selection options.
 * This function maps over the selected filters, applying the unselection logic when appropriate.
 */
function applyUnselectionRulesToFilters(
  selectionFilters: Filter[],
  existingFilters: Filter[],
  allowPartialUnselection: boolean,
): FiltersWithSelectionFlag {
  const enabledExistingFilters = existingFilters.filter((f) => !f.config.disabled);
  const unselectionFilters = selectionFilters
    .map((selectionFilter) =>
      applyUnselectionRulesToFilter(
        selectionFilter,
        enabledExistingFilters,
        allowPartialUnselection,
      ),
    )
    .filter((filter): filter is Filter => !!filter);
  const isSelection = selectionFilters.length !== unselectionFilters.length;

  return {
    filters: isSelection ? selectionFilters : unselectionFilters,
    isSelection,
  };
}

/**
 * Creates a set of common filters based on the current selections, considering existing filters and
 * the common filters unselection rules.
 */
export function createCommonFiltersOverSelections(
  selections: DataSelection[],
  existingCommonFilters: Filter[],
  allowPartialUnselection = false,
): FiltersWithSelectionFlag {
  const selectionFilters = selections.map(({ attribute, values }) =>
    createCommonFilter(attribute, values, existingCommonFilters),
  );
  const selectionFiltersWithoutLockedFilters = removeLockedFilters(
    existingCommonFilters,
    selectionFilters,
  );
  return applyUnselectionRulesToFilters(
    selectionFiltersWithoutLockedFilters,
    existingCommonFilters,
    allowPartialUnselection,
  );
}

/**
 * Removes filters, that are present in `existingFilters` and are locked, from `filtersToRemoveFrom`.
 */
function removeLockedFilters(existingFilters: Filter[], filtersToRemoveFrom: Filter[]): Filter[] {
  const lockedExistingFilters = existingFilters.filter((filter) => filter.config.locked);

  if (!lockedExistingFilters.length) {
    return filtersToRemoveFrom;
  }
  return filtersToRemoveFrom.filter(
    (filter) =>
      !lockedExistingFilters.some((lockedFilter) => haveSameAttribute(lockedFilter, filter)),
  );
}

function getWidgetSelectionsTitle(
  widgetKey: WidgetKey,
  dataOptions: ChartDataOptions | PivotTableDataOptions,
  points: Array<ChartDataPoint>,
) {
  const selections = getWidgetSelections(widgetKey, dataOptions, points)
    // Note: leave selections that only contain values to display
    .filter(({ displayValues }) => displayValues.length);

  if (selections.length === 0) return '';

  const [selection] = selections;
  const isSinglePoint = points.length === 1;
  const hasExcessValues = selection.displayValues.length > SELECTION_TITLE_MAXIMUM_ITEMS;

  // For multiple selections
  if (selections.length > 1) {
    if (isSinglePoint) {
      return selections.map((s) => s.displayValues[0]).join(', ');
    }
    return hasExcessValues ? '' : selection.displayValues.join(', ');
  }

  // For single selection
  return hasExcessValues ? selection.attribute.title : selection.displayValues.join(', ');
}

export function getWidgetSelectionsTitleMenuItem(
  widgetKey: WidgetKey,
  dataOptions: ChartDataOptions | PivotTableDataOptions,
  points: Array<ChartDataPoint>,
): MenuItemSection | null {
  const sectionTitle = getWidgetSelectionsTitle(widgetKey, dataOptions, points);
  if (!sectionTitle) {
    return null;
  }
  return {
    id: MenuSectionIds.CROSSFILTERING_CHART_POINTS_SELECTION,
    sectionTitle,
  };
}

export function getSelectMenuItem(title: string, selectHandler: () => void): MenuItemSection {
  return {
    items: [
      {
        caption: title,
        onClick: selectHandler,
      },
    ],
  };
}
