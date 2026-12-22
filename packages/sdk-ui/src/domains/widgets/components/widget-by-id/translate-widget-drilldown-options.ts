import type { Attribute, BaseJaql, IncludeMembersFilterJaql } from '@sisense/sdk-data';
import { DateLevels, DimensionalLevelAttribute, isDatetime } from '@sisense/sdk-data';
import partition from 'lodash-es/partition';
import uniqBy from 'lodash-es/uniqBy';

import { formatDateValue } from '@/domains/query-execution/core/date-formats/apply-date-format.js';
import type { Column } from '@/domains/visualizations/core/chart-data/types.js';
import { sliceFromMatched } from '@/shared/utils/array-utils';

import type { Hierarchy, HierarchyId } from '../../../../domains/drilldown/hierarchy-model/index';
import type { DataPoint, DrilldownOptions, PivotTableDrilldownOptions } from '../../../../types.js';
import { createDataColumn, readDatetimeMaskFormat } from './translate-widget-data-options.js';
import type { FusionWidgetType, Panel, PanelItem } from './types.js';
import {
  getEnabledPanelItems,
  getRootPanelItem,
  isMeasurePanelItem,
  isPivotTableFusionWidget,
} from './utils.js';

const getAvailableDrilldowns = (item: PanelItem): Attribute[] =>
  item?.parent
    ? [...getAvailableDrilldowns(item.parent), createDataColumn(item).column as Attribute]
    : [];

/**
 * Checks if the item has a drilldown selection.
 *
 * @param item - The item to check.
 * @returns True if the item has a drilldown selection, false otherwise.
 */
const hasDrilldownSelection = (item?: PanelItem): boolean => {
  if (item?.parent && item.through && 'filter' in item.through.jaql) {
    return true;
  }
  if (item?.parent) {
    return hasDrilldownSelection(item.parent);
  }
  return false;
};

/**
 * Reads the points of a drilled selection: the members its drill filter selects, each labelled
 * with the format of the column drilled from when that column is a date.
 *
 * @param parent - The panel item drilled from.
 * @param filter - The drill filter of the drilled item.
 * @returns The selected points; none when the filter lists no members.
 */
const getDrilldownSelectionPoints = (
  parent: PanelItem,
  filter: IncludeMembersFilterJaql | undefined,
): DataPoint[] => {
  const { jaql, format: { mask } = {} } = parent;
  // the same resolution the data reader applies, so a drilled Days & Time member is labelled
  // with the format its column shows
  const dateFormat = readDatetimeMaskFormat(jaql, mask);

  return (
    filter?.members?.map(
      dateFormat
        ? (member) => ({
            categoryValue: member,
            categoryDisplayValue: formatDateValue(member, dateFormat),
          })
        : (member) => ({ categoryValue: member }),
    ) ?? []
  );
};

/* eslint complexity: ['error', 9] */
const getDrilldownSelections = (
  item?: PanelItem,
): { nextDimension: Attribute; points: DataPoint[] }[] => {
  if (item?.parent && item.through && 'filter' in item.through.jaql) {
    const nextDimension = createDataColumn(item).column as Attribute;
    const points = getDrilldownSelectionPoints(
      item.parent,
      item.through.jaql.filter as IncludeMembersFilterJaql,
    );

    return [...getDrilldownSelections(item.parent), { nextDimension, points }];
  }
  return [];
};

/**
 * Gets the panel names allowed for drilling based on the widget type.
 *
 * @param widgetType - The type of the widget.
 * @returns An array of panel names allowed for drilling.
 */
function getDrilldownAllowedPanelNames(widgetType: FusionWidgetType) {
  switch (widgetType) {
    case 'chart/line':
    case 'chart/area':
      return ['x-axis'];
    case 'chart/boxplot':
    case 'sankey':
      return ['category'];
    case 'chart/scatter':
      return ['x-axis', 'y-axis', 'point', 'Break By / Color'];
    case 'pivot':
    case 'pivot2':
      return ['rows', 'columns'];
    default:
      return ['categories'];
  }
}

const findDrillableItems = (widgetType: FusionWidgetType, panels: Panel[]): PanelItem[] => {
  const drillableItems = getDrilldownAllowedPanelNames(widgetType)
    .map((name) => getEnabledPanelItems(panels, name))
    .flat()
    .filter((item) => !isMeasurePanelItem(item));

  if (isPivotTableFusionWidget(widgetType)) {
    return drillableItems;
  }

  // Sankey has multiple flow stages; later drilled stages take precedence
  // (search from the end so an earlier stage with parent/through does not win).
  if (widgetType === 'sankey') {
    const withSelection = drillableItems.slice().reverse().find(hasDrilldownSelection);
    return withSelection ? [withSelection] : drillableItems.slice(0, 1);
  }

  // Only first drillable item is allowed for drilldown for other widgets than pivot table
  return drillableItems.slice(0, 1);
};

const DATE_CALENDAR_HIERARCHY_ID = 'calendar';
const DATE_WEEK_HIERARCHY_ID = 'calendar - weeks';

const DATE_CALENDAR_HIERARCHY_GRANULARITIES = [
  DateLevels.Years,
  DateLevels.Quarters,
  DateLevels.Months,
  DateLevels.Days,
];
const DATE_WEEK_HIERARCHY_GRANULARITIES = [DateLevels.Years, DateLevels.Weeks, DateLevels.Days];
const DATE_COMBINED_HIERARCHY_GRANULARITIES = [
  DateLevels.Years,
  DateLevels.Quarters,
  DateLevels.Months,
  DateLevels.Weeks,
  DateLevels.Days,
];

const getPredefinedDateHierarchyGranularities = (predefinedDateHierarchyIds: string[]) => {
  if (predefinedDateHierarchyIds.length === 2) {
    return DATE_COMBINED_HIERARCHY_GRANULARITIES;
  }

  if (predefinedDateHierarchyIds[0] === DATE_CALENDAR_HIERARCHY_ID) {
    return DATE_CALENDAR_HIERARCHY_GRANULARITIES;
  }

  if (predefinedDateHierarchyIds[0] === DATE_WEEK_HIERARCHY_ID) {
    return DATE_WEEK_HIERARCHY_GRANULARITIES;
  }

  return [];
};

const withPredefinedDateHierarchies = (
  hierarchyIds: HierarchyId[],
  attribute: DimensionalLevelAttribute,
): (HierarchyId | Hierarchy)[] => {
  const [predefinedDateHierarchyIds = [], otherHierarchyIds] = partition(hierarchyIds, (h) =>
    [DATE_CALENDAR_HIERARCHY_ID, DATE_WEEK_HIERARCHY_ID].includes(h),
  );
  const applicableGranularities = sliceFromMatched(
    getPredefinedDateHierarchyGranularities(predefinedDateHierarchyIds),
    attribute.granularity,
  );

  if (applicableGranularities.length) {
    const levels = applicableGranularities.map(
      (granularity) =>
        new DimensionalLevelAttribute(
          `${granularity} in ${attribute.name}`,
          attribute.expression,
          granularity,
          DimensionalLevelAttribute.getDefaultFormatForGranularity(granularity),
        ),
    );
    const predefinedHierarchy: Hierarchy = { title: 'Calendar Hierarchy', levels };
    return [predefinedHierarchy, ...otherHierarchyIds];
  }

  return otherHierarchyIds;
};

const extractDrilldownHierarchies = (
  drilledItem: PanelItem | undefined,
): (Hierarchy | HierarchyId)[] => {
  const styledColumn = drilledItem && createDataColumn(drilledItem);
  const rawHierarchies = drilledItem?.hierarchies || [];

  if (styledColumn && isDatetime((styledColumn.column as Column).type)) {
    // Set column as a name to match drilldown hierarchy levels name format
    styledColumn.column.name = (drilledItem?.jaql as BaseJaql).column;

    return withPredefinedDateHierarchies(
      rawHierarchies,
      styledColumn.column as DimensionalLevelAttribute,
    );
  }

  return rawHierarchies;
};

/**
 * Extracts the drilldown options of a widget from its panels. The drilldown paths combine the
 * dimensions available from the drilled item (plus those from the drill history when drill to
 * anywhere is on) with the item's hierarchies. Only one drillable item carries the current
 * drilldown selections.
 *
 * @param widgetType - The Fusion widget type; a pivot gets pivot-shaped options.
 * @param panels - The Fusion widget panels.
 * @param drillHistory - The `metadata.drillHistory` of the widget: items drilled through before.
 * @param enableDrillToAnywhere - Whether the widget allows drilling to any dimension
 *   (`options.drillToAnywhere`).
 * @returns The drilldown paths and selections; for a pivot, also the drilldown target, set only
 *   when there are selections.
 */
export const extractDrilldownOptions = (
  widgetType: FusionWidgetType,
  panels: Panel[],
  drillHistory: PanelItem[] = [],
  enableDrillToAnywhere?: boolean,
): DrilldownOptions | PivotTableDrilldownOptions => {
  const drillableItems = findDrillableItems(widgetType, panels);
  // Only single item from drillableItems array can have drilldown selections
  const drillableItemWithSelections = drillableItems.find(hasDrilldownSelection);
  const drilldownSelections = getDrilldownSelections(drillableItemWithSelections);
  const drilldownHierarchies = drillableItems
    .map((item) => getRootPanelItem(item))
    .map((rootItem) => extractDrilldownHierarchies(rootItem))
    .flat();
  const drilldownDimensions = uniqBy(
    [
      ...(drillableItemWithSelections ? getAvailableDrilldowns(drillableItemWithSelections) : []),
      ...(enableDrillToAnywhere ? drillHistory.map(getAvailableDrilldowns).flat() : []),
    ],
    ({ expression }) => expression,
  );

  if (isPivotTableFusionWidget(widgetType)) {
    const rootItemWithSelections =
      drillableItemWithSelections && getRootPanelItem(drillableItemWithSelections);
    const drilldownTarget =
      rootItemWithSelections && (createDataColumn(rootItemWithSelections).column as Attribute);
    return {
      drilldownPaths: [...drilldownDimensions, ...drilldownHierarchies],
      ...(drilldownTarget &&
        drilldownSelections.length && {
          drilldownTarget: drilldownTarget,
          drilldownSelections: drilldownSelections,
        }),
    };
  }

  return {
    drilldownPaths: [...drilldownDimensions, ...drilldownHierarchies],
    drilldownSelections,
  };
};
