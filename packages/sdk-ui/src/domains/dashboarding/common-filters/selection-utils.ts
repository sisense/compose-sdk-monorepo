import type { Attribute, Column, Filter, MembersFilter } from '@sisense/sdk-data';
import { isDatetime, isLevelAttribute, isMembersFilter, MetadataTypes } from '@sisense/sdk-data';
import groupBy from 'lodash-es/groupBy';
import partition from 'lodash-es/partition';
import uniq from 'lodash-es/uniq';

import type { PivotTableDataOptions } from '@/domains/visualizations/core/chart-data-options/types.js';
import {
  isMeasureColumn,
  translateColumnToAttribute,
} from '@/domains/visualizations/core/chart-data-options/utils.js';
import {
  type WidgetMetadataLookup,
  widgetMetadataOfAnyKey,
} from '@/domains/widgets/widget-identity';
import type { DataPanelConfig, WidgetMetadata } from '@/domains/widgets/widget-metadata/types';
import { MenuSectionIds } from '@/infra/contexts/menu-provider/menu-ids';
import { haveSameAttribute } from '@/shared/utils/filters-comparator.js';
import { clearMembersFilter, isIncludeAllFilter } from '@/shared/utils/filters.js';
import type {
  AttributeDataPointEntry,
  ChartDataOptions,
  ChartDataPoint,
  DataPointEntry,
  GenericDataOptions,
  MenuItemSection,
  PivotTableDataPoint,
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

/** Data options of any widget type: a chart's, a pivot table's, or a custom widget's. */
type AnyDataOptions = ChartDataOptions | PivotTableDataOptions | GenericDataOptions;

/** A data point of any widget type: a chart point, a pivot cell, or a custom widget's point. */
type AnyDataPoint = ChartDataPoint | PivotTableDataPoint | AbstractDataPointWithEntries;

/** How a clicked point's entries in the selection slots become selections. */
type SelectionMode = NonNullable<DataPanelConfig['selectionMode']>;

/**
 * The resolved selection configuration of a widget type: what a clicked point of it selects.
 *
 * Resolved from the widget type's metadata, never from its key: every rule below is stated over
 * this configuration, the data options and the points, so built-in types and plugins follow one
 * rule.
 */
export type WidgetSelection = {
  /**
   * The slots whose items drive selection, in the order they are read, or `undefined` when the
   * widget type declares none: every data options key holding a non-measure column drives
   * selection then.
   */
  readonly slots?: readonly string[];
  /** How the entries of the selection slots become selections. */
  readonly mode: SelectionMode;
};

/** A widget type with no metadata (an unregistered plugin, an unknown type) selects nothing. */
const NO_SELECTION: WidgetSelection = { slots: [], mode: 'items' };

/**
 * Reads the selection configuration a widget type declares in its data panel configuration.
 *
 * @param metadata - The metadata of the widget type, or `undefined` when it is unknown.
 * @returns The resolved selection configuration.
 */
export function widgetSelectionOfMetadata(metadata: WidgetMetadata | undefined): WidgetSelection {
  if (!metadata) {
    return NO_SELECTION;
  }
  const config = metadata.dataPanel?.config;
  return { slots: config?.selection, mode: config?.selectionMode ?? 'items' };
}

/**
 * Resolves the selection configuration of a widget type through the one metadata lookup: a
 * built-in key from its manifest, a `custom:` key from the registry.
 *
 * @param key - The widget key, chart type or widget type, possibly unknown or missing.
 * @param registry - The registry holding the plugin and legacy custom widget definitions.
 * @returns The resolved selection configuration.
 */
export function widgetSelectionOfKey(
  key: string | undefined,
  registry?: WidgetMetadataLookup,
): WidgetSelection {
  return widgetSelectionOfMetadata(widgetMetadataOfAnyKey(key, registry));
}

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
  selectablePaths: readonly string[],
): DataSelection[] {
  // Early return for empty inputs
  if (!points.length || !selectablePaths.length) {
    return [];
  }

  // Extract all entries from selectable paths across all points
  const selectableEntriesArray = points.flatMap(({ entries = {} }) =>
    selectablePaths
      .flatMap((selectablePath) => extractEntriesFromPath(entries, selectablePath))
      // A selection slot contributes only its non-measure items: a measure entry carries a
      // `measure` and no `attribute`, so it never selects.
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

/**
 * Whether a data point can select at all, whatever its widget type: a point outside a data grid
 * (`isDataCell: false`), a total cell (`isTotalCell: true`) and a point standing for a whole card
 * rather than one of its data points (`origin: 'card'`, a KPI card clicked outside its sparkline)
 * contribute nothing. A point builder that sets none of these is always selectable.
 *
 * @param point - The data point.
 * @returns `true` when the point can contribute selections.
 */
function isSelectablePoint(point: AnyDataPoint): boolean {
  const isOutsideGrid = 'isDataCell' in point && !point.isDataCell;
  const isTotal = 'isTotalCell' in point && !!point.isTotalCell;
  const isWholeCard = 'origin' in point && point.origin === 'card';
  return !isOutsideGrid && !isTotal && !isWholeCard;
}

/**
 * Whether a value held by a data options key is a column: a measure column is one, a setting
 * (for example the pivot table's `grandTotals`) is not.
 *
 * @param value - The value held by a data options key, or one item of it.
 * @returns `true` when the value can be read as a column.
 */
function isColumnLike(value: unknown): value is Column | StyledColumn {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  // A styled column wraps its column, and `isMeasureColumn` unwraps it before reading
  // `'aggregation' in column` — a read that throws on a non-object. A setting shaped like
  // `{ column: null }` is an object, so the unwrapped value is checked too.
  const column: unknown = 'column' in value ? value.column : value;
  return typeof column === 'object' && column !== null;
}

/**
 * The non-measure columns a data options key holds, in order. A key holding a single column
 * (scatter's `x`, the calendar heatmap's `date`) gives a one-column list.
 *
 * @param dataOptions - The widget's data options.
 * @param key - The data options key.
 * @returns The non-measure columns of the key.
 */
function selectableColumnsOfKey(
  dataOptions: AnyDataOptions,
  key: string,
): (Column | StyledColumn)[] {
  const value: unknown = (dataOptions as Record<string, unknown>)[key];
  const items = Array.isArray(value) ? (value as unknown[]) : [value];
  return items.filter(
    (item): item is Column | StyledColumn => isColumnLike(item) && !isMeasureColumn(item),
  );
}

/**
 * The slots that drive selection: the declared ones, or — for a widget type that declares none —
 * every data options key holding a non-measure column, in data options order. A key holds its
 * columns in a list, or holds one column alone, as the key of a `cardinality: 'single'` slot does;
 * a key holding a setting rather than a column (the pivot table's `grandTotals`) holds none, so it
 * never drives selection.
 *
 * @param selection - The widget type's selection configuration.
 * @param dataOptions - The widget's data options.
 * @returns The slot names to read from a point's entries, in order.
 */
function selectionSlotsOf(
  selection: WidgetSelection,
  dataOptions: AnyDataOptions,
): readonly string[] {
  if (selection.slots) {
    return selection.slots;
  }
  return Object.keys(dataOptions).filter(
    (key) => selectableColumnsOfKey(dataOptions, key).length > 0,
  );
}

/**
 * Selections of a widget type whose selection slot holds the levels of one hierarchy (treemap,
 * sunburst): the clicked level selects and every other level is cleared (include-all). A
 * calculated dimension cannot back a level selection: at the clicked level the point selects
 * nothing, at another level it is skipped.
 *
 * @param points - The selectable data points.
 * @param dataOptions - The widget's data options.
 * @param slots - The selection slots.
 * @returns The selections.
 */
function getHierarchyLevelSelections(
  points: AnyDataPoint[],
  dataOptions: AnyDataOptions,
  slots: readonly string[],
): DataSelection[] {
  const selections = getSelectionsFromPoints(points, slots);
  const levels = slots.flatMap((slot) => selectableColumnsOfKey(dataOptions, slot));
  const clickedLevelIndex = selections.length - 1;
  const clickedLevel = levels[clickedLevelIndex];

  // A point with no entry in a selection slot contributes nothing.
  if (!clickedLevel) {
    return [];
  }

  // If the clicked level is a calculated attribute, return empty selections.
  if (MetadataTypes.isCalculatedAttribute(translateColumnToAttribute(clickedLevel))) {
    return [];
  }

  return levels
    .map((level, index) => {
      const attribute = translateColumnToAttribute(level);

      // Skip calculated attributes from the deselection logic.
      if (MetadataTypes.isCalculatedAttribute(attribute)) {
        return undefined;
      }

      if (index === clickedLevelIndex) {
        return selections[index];
      }

      // Deselect all other levels.
      return { attribute, values: [], displayValues: [] };
    })
    .filter((selection): selection is DataSelection => selection !== undefined);
}

/**
 * Whether any entry of a point carries a measure.
 *
 * @param point - The data point to inspect.
 * @returns `true` when at least one of the point's entries has a measure, otherwise `false`.
 */
function hasMeasureEntry(point: AnyDataPoint): boolean {
  const entries: Record<string, DataPointEntry | DataPointEntry[]> =
    ('entries' in point && point.entries) || {};
  return Object.values(entries)
    .flat()
    .some((entry) => !!entry && 'measure' in entry && !!entry.measure);
}

/**
 * Selections of a widget type whose points are identified by a path (the pivot table): a point
 * carrying a measure entry is identified by every entry of its selection slots, a point carrying
 * none (a header cell inside the grid, which carries the path from the root) by the deepest entry
 * of each selection slot. A click whose identifying entries include a calculated dimension selects
 * nothing at all, the rule Fusion's pivot click handler means to apply.
 *
 * @param points - The selectable data points.
 * @param slots - The selection slots.
 * @returns The selections.
 */
function getIdentifyingPathSelections(
  points: AnyDataPoint[],
  slots: readonly string[],
): DataSelection[] {
  const identifyingPoints = points.map((point) => {
    if (hasMeasureEntry(point)) {
      return point;
    }
    const entries: Record<string, DataPointEntry | DataPointEntry[]> =
      ('entries' in point && point.entries) || {};
    return {
      ...point,
      entries: Object.fromEntries(
        slots.map((slot) => [slot, extractEntriesFromPath(entries, slot).slice(-1)]),
      ),
    };
  });
  const selections = getSelectionsFromPoints(identifyingPoints, slots);
  return selections.some(({ attribute }) => MetadataTypes.isCalculatedAttribute(attribute))
    ? []
    : selections;
}

/**
 * Returns the selections that data points of a widget make, from the selection configuration its
 * type declares: one rule for built-in types and plugins alike.
 *
 * The slots the configuration names are read from each point's entries, in their order, and only
 * their non-measure items select. A point that is not selectable at all (a total cell, a point
 * outside a data grid) and a point with no entry in a selection slot contribute nothing. The
 * declared mode decides how the entries become selections; a mode this version does not know is
 * read as `'items'`.
 *
 * @param selection - The selection configuration of the widget type.
 * @param dataOptions - The widget's data options.
 * @param points - The data points.
 * @returns The selections.
 */
export function getWidgetSelections(
  selection: WidgetSelection,
  dataOptions: AnyDataOptions,
  points: AnyDataPoint[],
): DataSelection[] {
  const selectablePoints = points.filter(isSelectablePoint);
  const slots = selectionSlotsOf(selection, dataOptions);

  switch (selection.mode) {
    case 'hierarchyLevel':
      return getHierarchyLevelSelections(selectablePoints, dataOptions, slots);
    case 'identifyingPath':
      return getIdentifyingPathSelections(selectablePoints, slots);
    case 'items':
    default:
      return getSelectionsFromPoints(selectablePoints, slots);
  }
}

/**
 * Returns the attributes of a widget that can drive an interaction (cross-filtering or drilldown):
 * the non-measure items of its selection slots, in slot order.
 *
 * Calculated dimensions are excluded by default, which is what drilldown needs (a calculated
 * dimension cannot be a drilldown target). Cross-filtering opts in via `includeCalculatedAttributes`
 * so a calculated-dimension-backed widget can create a filter — except with `'hierarchyLevel'`
 * selection (treemap, sunburst), whose level-based selection cannot represent a calculated
 * dimension, so it always excludes it (this avoids registering a cross-filter affordance that
 * cannot produce a filter).
 *
 * @param selection - The selection configuration of the widget type.
 * @param dataOptions - The widget's data options.
 * @param includeCalculatedAttributes - Opt in to treating calculated dimensions as selectable (for
 * cross-filtering); defaults to `false` (drilldown behavior).
 * @returns The attributes eligible for the requested interaction.
 */
export function getSelectableWidgetAttributes(
  selection: WidgetSelection,
  dataOptions: AnyDataOptions,
  includeCalculatedAttributes = false,
): Attribute[] {
  const canSelectCalculatedAttributes =
    includeCalculatedAttributes && selection.mode !== 'hierarchyLevel';

  return selectionSlotsOf(selection, dataOptions)
    .flatMap((slot) => selectableColumnsOfKey(dataOptions, slot))
    .map(translateColumnToAttribute)
    .filter(
      (attribute) =>
        canSelectCalculatedAttributes || !MetadataTypes.isCalculatedAttribute(attribute),
    );
}

/**
 * Applies unselection rules to a given filter based on the existing filters.
 * If the filter matches or partially matches the existing filter, it will apply
 * unselection logic and return a modified filter. Otherwise, it returns `null`.
 *
 * @param selectionFilter - The filter the new selection creates.
 * @param existingFilters - The existing (enabled) common filters.
 * @param allowPartialUnselection - Whether selecting a subset of an existing members filter's
 *   members removes just those members.
 * @returns A cleared filter when the selection equals the existing filter, a filter with the
 *   remaining members on a partial unselection, otherwise `null`.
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
 *
 * @param selectionFilters - The filters the new selections create.
 * @param existingFilters - The existing common filters; disabled ones are ignored.
 * @param allowPartialUnselection - Whether selecting a subset of an existing members filter's
 *   members removes just those members.
 * @returns The unselection filters with `isSelection: false` when every selection filter unselects,
 *   otherwise the selection filters unchanged with `isSelection: true`.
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
 *
 * @param selections - The selections made on the widget.
 * @param existingCommonFilters - The existing common filters; locked ones are never replaced.
 * @param allowPartialUnselection - Whether selecting a subset of an existing members filter's
 *   members removes just those members. Defaults to `false`.
 * @returns The filters to apply, and whether they are a selection (`true`) or an unselection.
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
 *
 * @param existingFilters - The existing filters whose locked ones are matched by attribute.
 * @param filtersToRemoveFrom - The filters to drop locked attributes from.
 * @returns `filtersToRemoveFrom` without the filters on the attribute of a locked existing filter.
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
  selection: WidgetSelection,
  dataOptions: ChartDataOptions | PivotTableDataOptions,
  points: Array<ChartDataPoint>,
) {
  const selections = getWidgetSelections(selection, dataOptions, points)
    // Note: leave selections that only contain values to display
    .filter(({ displayValues }) => displayValues.length);

  if (selections.length === 0) return '';

  const [firstSelection] = selections;
  const isSinglePoint = points.length === 1;
  const hasExcessValues = firstSelection.displayValues.length > SELECTION_TITLE_MAXIMUM_ITEMS;

  // For multiple selections
  if (selections.length > 1) {
    if (isSinglePoint) {
      return selections.map((s) => s.displayValues[0]).join(', ');
    }
    return hasExcessValues ? '' : firstSelection.displayValues.join(', ');
  }

  // For single selection
  return hasExcessValues ? firstSelection.attribute.title : firstSelection.displayValues.join(', ');
}

/**
 * Builds the context menu section that titles the selected data points of a widget.
 *
 * @param selection - The selection configuration of the widget type.
 * @param dataOptions - The widget's data options.
 * @param points - The selected data points.
 * @returns A section whose title lists the selected values, or `null` when there is nothing to
 *   show.
 */
export function getWidgetSelectionsTitleMenuItem(
  selection: WidgetSelection,
  dataOptions: ChartDataOptions | PivotTableDataOptions,
  points: Array<ChartDataPoint>,
): MenuItemSection | null {
  const sectionTitle = getWidgetSelectionsTitle(selection, dataOptions, points);
  if (!sectionTitle) {
    return null;
  }
  return {
    id: MenuSectionIds.CROSSFILTERING_CHART_POINTS_SELECTION,
    sectionTitle,
  };
}

/**
 * Builds a context menu section with a single item that applies a selection.
 *
 * @param title - The caption of the item.
 * @param selectHandler - Called when the item is clicked.
 * @returns The menu section.
 */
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
