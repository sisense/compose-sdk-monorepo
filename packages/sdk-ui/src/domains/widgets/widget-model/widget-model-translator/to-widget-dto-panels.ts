/* eslint-disable sonarjs/no-identical-functions */
import type { Attribute } from '@sisense/sdk-data';
import { normalizeName } from '@sisense/sdk-data';

import { isPivotRowsSort } from '@/domains/visualizations/components/pivot-table/sorting-utils.js';
import type {
  AreamapChartDataOptions,
  BoxplotChartDataOptions,
  CalendarHeatmapChartDataOptions,
  CartesianChartDataOptions,
  CategoricalChartDataOptions,
  IndicatorChartDataOptions,
  KpiChartDataOptions,
  KpiComparison,
  PivotTableDataOptions,
  SankeyChartDataOptions,
  ScatterChartDataOptions,
  ScattermapChartDataOptions,
  StyledColumn,
  StyledMeasureColumn,
  TableDataOptionsInternal,
} from '@/domains/visualizations/core/chart-data-options/types.js';
import {
  isDerivedResultColumn,
  normalizeAnyColumn,
  normalizeColumn,
  normalizeMeasureColumn,
} from '@/domains/visualizations/core/chart-data-options/utils.js';
import { createPanelItem } from '@/domains/widgets/components/widget-by-id/translate-widget-data-options.js';
import type {
  FilterWidgetDtoItemSettings,
  Panel,
  PanelItem,
} from '@/domains/widgets/components/widget-by-id/types.js';
import { isMeasurePanelItem } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { GenericDataOptions, PivotRowsSort } from '@/types.js';
import type {
  MultiColumnValueToColorMap,
  ScattermapStyleOptions,
  ValueToColorMap,
} from '@/types.js';

type MembersFormat = Record<
  string,
  { color: string; colored: boolean; isHandPickedColor: boolean }
>;

/**
 * Converts a flat {@link ValueToColorMap} into the Fusion panel-item `format.members` shape.
 * Every entry is marked `colored: true` and `isHandPickedColor: true` so Fusion treats the
 * mapping as user-supplied and renders the exact colors on round-trip.
 *
 * @param valueToColorMap - Map from category/series value to color string.
 * @returns Fusion members format; empty object when the map is undefined.
 */
function toMembersFormat(valueToColorMap: ValueToColorMap | undefined): MembersFormat {
  return valueToColorMap
    ? Object.entries(valueToColorMap).reduce<MembersFormat>(
        (acc, [member, color]) => ({
          ...acc,
          [member]: { color, colored: true, isHandPickedColor: true },
        }),
        {},
      )
    : {};
}

/**
 * Type guard that distinguishes a flat {@link ValueToColorMap} (value → color string) from
 * a {@link MultiColumnValueToColorMap} (column → nested map). Used to pick the right
 * members-format shape for sunburst vs. Pie/funnel..
 *
 * @param seriesToColorMap - Either a flat or multi-column color map.
 * @returns True when every value is a string, that is, a flat map.
 */
function isValueToColorMap(
  seriesToColorMap: ValueToColorMap | MultiColumnValueToColorMap,
): seriesToColorMap is ValueToColorMap {
  return Object.values(seriesToColorMap).every((value) => typeof value === 'string');
}

/**
 * Shared builder for the three panels a cartesian widget emits: a category-like panel
 * (named differently per chart type), `values`, and `break by`. When a `seriesToColorMap`
 * is present, the first break-by item carries the members format so Fusion can render
 * the per-series colors.
 *
 * @param dataOptions - Cartesian chart data options from the WidgetModel.
 * @param categoryPanelName - `x-axis` for line/area, `categories` for bar/column/polar.
 * @returns Three Fusion panels in the order expected by the DTO.
 */
function toCartesianPanels(
  dataOptions: CartesianChartDataOptions,
  categoryPanelName: 'x-axis' | 'categories',
): Panel[] {
  const categoryItems: PanelItem[] = dataOptions.category.map((column) =>
    createPanelItem(normalizeColumn(column)),
  );
  const valueItems: PanelItem[] = dataOptions.value.map((column) =>
    createPanelItem(normalizeMeasureColumn(column)),
  );
  const { seriesToColorMap } = dataOptions;
  const breakByItems: PanelItem[] = dataOptions.breakBy.map((column, index) => {
    const item = createPanelItem(normalizeColumn(column));
    if (index === 0 && seriesToColorMap) {
      return { ...item, format: { ...item.format, members: toMembersFormat(seriesToColorMap) } };
    }
    return item;
  });
  return [
    { name: categoryPanelName, items: categoryItems },
    { name: 'values', items: valueItems },
    { name: 'break by', items: breakByItems },
  ];
}

/**
 * Builds DTO panels for a line chart widget. The category panel is named `x-axis`,
 * matching the Fusion convention for line/area charts.
 *
 * @param dataOptions - Cartesian chart data options from the WidgetModel.
 * @returns Fusion panels: x-axis, values, break by.
 */
export function toLinePanels(dataOptions: CartesianChartDataOptions): Panel[] {
  return toCartesianPanels(dataOptions, 'x-axis');
}

/**
 * Builds DTO panels for an area chart widget. The category panel is named `x-axis`,
 * matching the Fusion convention for line/area charts.
 *
 * @param dataOptions - Cartesian chart data options from the WidgetModel.
 * @returns Fusion panels: x-axis, values, break by.
 */
export function toAreaPanels(dataOptions: CartesianChartDataOptions): Panel[] {
  return toCartesianPanels(dataOptions, 'x-axis');
}

/**
 * Builds DTO panels for a bar chart widget. The category panel is named `categories`.
 *
 * @param dataOptions - Cartesian chart data options from the WidgetModel.
 * @returns Fusion panels: categories, values, break by.
 */
export function toBarPanels(dataOptions: CartesianChartDataOptions): Panel[] {
  return toCartesianPanels(dataOptions, 'categories');
}

/**
 * Builds DTO panels for a column chart widget. The category panel is named `categories`.
 *
 * @param dataOptions - Cartesian chart data options from the WidgetModel.
 * @returns Fusion panels: categories, values, break by.
 */
export function toColumnPanels(dataOptions: CartesianChartDataOptions): Panel[] {
  return toCartesianPanels(dataOptions, 'categories');
}

/**
 * Builds DTO panels for a polar chart widget. The category panel is named `categories`.
 *
 * @param dataOptions - Cartesian chart data options from the WidgetModel.
 * @returns Fusion panels: categories, values, break by.
 */
export function toPolarPanels(dataOptions: CartesianChartDataOptions): Panel[] {
  return toCartesianPanels(dataOptions, 'categories');
}

/**
 * Builds the single `columns` panel for a table widget.
 *
 * Passes each styled column through {@link normalizeAnyColumn} and {@link createPanelItem}
 * so presentation fields (`sortType`, width, number format, color) become Fusion
 * `jaql.sort` / `format.*`, matching cartesian and pivot panel builders. Skips derived
 * result columns (for example forecast bounds) and preserves display order.
 *
 * @param dataOptions - Internal table data options from the WidgetModel.
 * @returns Single-element array with the `columns` panel.
 */
export function toTablePanels(dataOptions: TableDataOptionsInternal): Panel[] {
  const items: PanelItem[] = dataOptions.columns
    .filter((column) => !isDerivedResultColumn(column))
    .map((column) => createPanelItem(normalizeAnyColumn(column)));
  return [{ name: 'columns', items }];
}

/**
 * Builds DTO panels for an indicator widget. Emits `value`, `min`, `max`, and `secondary`
 * panels in that order; a panel is emitted even when its backing list is empty so that
 * the DTO panel order is stable across widgets.
 *
 * @param dataOptions - Indicator chart data options from the WidgetModel.
 * @returns Fusion panels: value, min, max, secondary.
 */
export function toIndicatorPanels(dataOptions: IndicatorChartDataOptions): Panel[] {
  return (['value', 'min', 'max', 'secondary'] as const).map((panelName) => ({
    name: panelName,
    items: (dataOptions[panelName] ?? []).map((column) =>
      createPanelItem(normalizeMeasureColumn(column)),
    ),
  }));
}

/**
 * Builds the category panel items for pie/funnel charts. When a flat `seriesToColorMap`
 * is present, its entries are attached to each category item as `format.members` so
 * Fusion restores the per-slice colors.
 *
 * @param dataOptions - Categorical chart data options from the WidgetModel.
 * @returns Panel items for the `categories` panel.
 */
function toFlatMembersCategoryItems(dataOptions: CategoricalChartDataOptions): PanelItem[] {
  const { seriesToColorMap } = dataOptions;
  return dataOptions.category.map((column) => {
    const item = createPanelItem(normalizeColumn(column));
    if (!seriesToColorMap) return item;
    const members = toMembersFormat(
      isValueToColorMap(seriesToColorMap) ? seriesToColorMap : undefined,
    );
    return { ...item, format: { ...item.format, members } };
  });
}

/**
 * Builds plain category panel items (no `format.members` attached). Used by treemap,
 * which carries its per-value colors on a dedicated `color` panel rather than on the
 * category items themselves.
 *
 * @param dataOptions - Categorical chart data options from the WidgetModel.
 * @returns Panel items for the `categories` panel.
 */
function toPlainCategoryItems(dataOptions: CategoricalChartDataOptions): PanelItem[] {
  return dataOptions.category.map((column) => createPanelItem(normalizeColumn(column)));
}

/**
 * Builds the category panel items for a sunburst chart. Sunburst uses a
 * {@link MultiColumnValueToColorMap} keyed by normalized column title, so each category
 * item receives the nested entry matching its own title.
 *
 * @param dataOptions - Categorical chart data options from the WidgetModel.
 * @returns Panel items for the `categories` panel, each with per-column members format.
 */
function toSunburstCategoryItems(dataOptions: CategoricalChartDataOptions): PanelItem[] {
  const { seriesToColorMap } = dataOptions;
  return dataOptions.category.map((column) => {
    const item = createPanelItem(normalizeColumn(column));
    if (!seriesToColorMap) return item;
    const sunburstKey = typeof item.jaql.title === 'string' ? normalizeName(item.jaql.title) : '';
    const members = toMembersFormat(
      !isValueToColorMap(seriesToColorMap) && sunburstKey
        ? seriesToColorMap[sunburstKey]
        : undefined,
    );
    return { ...item, format: { ...item.format, members } };
  });
}

/**
 * Builds the measure-side panel items for a categorical chart (pie/funnel/sunburst/treemap).
 * Uses {@link normalizeAnyColumn} so either measure-like or attribute-like values are
 * accepted — categorical widgets historically allow both in the `value` slot.
 *
 * @param dataOptions - Categorical chart data options from the WidgetModel.
 * @returns Panel items to place in the `values` or `size` panel.
 */
function toCategoricalValueItems(dataOptions: CategoricalChartDataOptions): PanelItem[] {
  return dataOptions.value.map((column) => createPanelItem(normalizeAnyColumn(column)));
}

/**
 * Builds the treemap-specific `color` panel. The colored column is the first category
 * flagged `isColored: true`; when no such column exists, an empty `color` panel is
 * emitted so the DTO shape stays consistent.
 *
 * @param dataOptions - Categorical chart data options from the WidgetModel.
 * @returns The `color` panel (possibly empty).
 */
function toTreemapColorPanel(dataOptions: CategoricalChartDataOptions): Panel {
  const colorCategory = dataOptions.category.find((column) => (column as StyledColumn).isColored);
  if (!colorCategory) {
    return { name: 'color', items: [] };
  }

  const colorPanelItem = createPanelItem(normalizeAnyColumn(colorCategory));
  const membersFormat = toMembersFormat(
    dataOptions.seriesToColorMap && isValueToColorMap(dataOptions.seriesToColorMap)
      ? dataOptions.seriesToColorMap
      : undefined,
  );

  colorPanelItem.format = { ...colorPanelItem.format, members: membersFormat };

  return { name: 'color', items: [colorPanelItem] };
}

/**
 * Builds DTO panels for a pie chart widget. Category items carry `format.members` when
 * a flat `seriesToColorMap` is present so per-slice colors round-trip.
 *
 * @param dataOptions - Categorical chart data options from the WidgetModel.
 * @returns Fusion panels: categories, values.
 */
export function toPiePanels(dataOptions: CategoricalChartDataOptions): Panel[] {
  return [
    { name: 'categories', items: toFlatMembersCategoryItems(dataOptions) },
    { name: 'values', items: toCategoricalValueItems(dataOptions) },
  ];
}

/**
 * Builds DTO panels for a funnel chart widget. Category items carry `format.members` when
 * a flat `seriesToColorMap` is present so per-step colors round-trip.
 *
 * @param dataOptions - Categorical chart data options from the WidgetModel.
 * @returns Fusion panels: categories, values.
 */
export function toFunnelPanels(dataOptions: CategoricalChartDataOptions): Panel[] {
  return [
    { name: 'categories', items: toFlatMembersCategoryItems(dataOptions) },
    { name: 'values', items: toCategoricalValueItems(dataOptions) },
  ];
}

/**
 * Builds DTO panels for a sunburst chart widget. Each category item carries the nested
 * `format.members` entry matching its column title so per-level colors round-trip.
 *
 * @param dataOptions - Categorical chart data options from the WidgetModel.
 * @returns Fusion panels: categories, values.
 */
export function toSunburstPanels(dataOptions: CategoricalChartDataOptions): Panel[] {
  return [
    { name: 'categories', items: toSunburstCategoryItems(dataOptions) },
    { name: 'values', items: toCategoricalValueItems(dataOptions) },
  ];
}

/**
 * Builds DTO panels for a treemap chart widget. The measures panel is renamed to `size`
 * and an extra `color` panel is emitted (see {@link toTreemapColorPanel}) so Fusion can
 * restore the per-value color assignments.
 *
 * @param dataOptions - Categorical chart data options from the WidgetModel.
 * @returns Fusion panels: categories, size, color.
 */
export function toTreemapPanels(dataOptions: CategoricalChartDataOptions): Panel[] {
  return [
    { name: 'categories', items: toPlainCategoryItems(dataOptions) },
    { name: 'size', items: toCategoricalValueItems(dataOptions) },
    toTreemapColorPanel(dataOptions),
  ];
}

/**
 * Builds DTO panels for a scatter chart widget. All panels declared by the Fusion
 * scatter manifest are always emitted (in this exact order: x-axis, y-axis, point,
 * Break By / Color, size), even when no column is configured — Fusion's renderer
 * accesses panels by name and throws "the panel '<name>' was not found" when a
 * declared panel is missing. Slots without a column are emitted with `items: []`.
 *
 * Slot names are remapped to Fusion's conventions: `x`→`x-axis`, `y`→`y-axis`,
 * `breakByPoint`→`point`, `breakByColor`→`Break By / Color`, `size`→`size`.
 *
 * When a flat `seriesToColorMap` is present and `breakByColor` has a column, its
 * entries are attached to the `Break By / Color` item as `format.members` so
 * Fusion restores the per-series colors on round-trip.
 *
 * @param dataOptions - Scatter chart data options from the WidgetModel.
 * @returns Fusion panels in fixed order; every declared panel is always present.
 */
export function toScatterPanels(dataOptions: ScatterChartDataOptions): Panel[] {
  const { seriesToColorMap } = dataOptions;
  const xItem = dataOptions.x ? createPanelItem(normalizeAnyColumn(dataOptions.x)) : undefined;
  const yItem = dataOptions.y ? createPanelItem(normalizeAnyColumn(dataOptions.y)) : undefined;
  const sizeItem = dataOptions.size
    ? createPanelItem(normalizeAnyColumn(dataOptions.size))
    : undefined;

  // Fusion's `point` panel requires both axes populated AND at least one axis to be
  // a measure. When the invariant is not met, emit the panel with empty items even if the WidgetModel
  // has `breakByPoint` set — matching the configuration Fusion's own wizard would produce.
  const canRenderBreakByPoint =
    !!xItem && !!yItem && (isMeasurePanelItem(xItem) || isMeasurePanelItem(yItem));
  const breakByPointItem =
    dataOptions.breakByPoint && canRenderBreakByPoint
      ? createPanelItem(normalizeAnyColumn(dataOptions.breakByPoint))
      : undefined;

  const breakByColorBaseItem = dataOptions.breakByColor
    ? createPanelItem(normalizeAnyColumn(dataOptions.breakByColor))
    : undefined;
  const breakByColorItem = breakByColorBaseItem
    ? seriesToColorMap
      ? {
          ...breakByColorBaseItem,
          format: { ...breakByColorBaseItem.format, members: toMembersFormat(seriesToColorMap) },
        }
      : breakByColorBaseItem
    : undefined;

  return [
    { name: 'x-axis', items: xItem ? [xItem] : [] },
    { name: 'y-axis', items: yItem ? [yItem] : [] },
    { name: 'point', items: breakByPointItem ? [breakByPointItem] : [] },
    { name: 'Break By / Color', items: breakByColorItem ? [breakByColorItem] : [] },
    { name: 'size', items: sizeItem ? [sizeItem] : [] },
  ];
}

const PIVOT_ROWS_PANEL = 'rows';
const PIVOT_COLUMNS_PANEL = 'columns';
const PIVOT_VALUES_PANEL = 'values';

/** The panels Fusion numbers `field` over, in the order it numbers them. */
const PIVOT_NUMBERED_PANELS = [PIVOT_ROWS_PANEL, PIVOT_COLUMNS_PANEL, PIVOT_VALUES_PANEL] as const;

/**
 * Builds DTO panels for a pivot table widget: `rows`, `columns`, and `values` (in that
 * order). Rows and columns are treated as attributes; values as measures. Grand totals
 * live on the style in the DTO and are written separately by
 * {@link toPivotTableWidgetStyle}.
 *
 * @param dataOptions - Pivot table data options from the WidgetModel.
 * @returns Fusion panels: rows, columns, values.
 */
export function toPivotTablePanels(dataOptions: PivotTableDataOptions): Panel[] {
  const rowItems: PanelItem[] = (dataOptions.rows ?? []).map((column) =>
    createPanelItem(normalizeColumn(column)),
  );
  const columnItems: PanelItem[] = (dataOptions.columns ?? []).map((column) =>
    createPanelItem(normalizeColumn(column)),
  );
  const valueItems: PanelItem[] = (dataOptions.values ?? []).map((column) =>
    createPanelItem(normalizeMeasureColumn(column)),
  );

  // `field` must carry Fusion's numbering before the sort is written: `sortDetails.field`
  // is a reference into that numbering.
  const panels = withPivotFieldNumbering([
    { name: PIVOT_ROWS_PANEL, items: rowItems },
    { name: PIVOT_COLUMNS_PANEL, items: columnItems },
    { name: PIVOT_VALUES_PANEL, items: valueItems },
  ]);

  return applyPivotRowsSorting(panels, dataOptions.rows ?? []);
}

/** `jaql.sortDetails` as Fusion writes it on a pivot panel item. */
type PivotSortDetails = {
  dir: 'asc' | 'desc';
  field: number;
  initialized: true;
  sortingLastDimension?: true;
  measurePath?: Record<number, string>;
};

type PivotItemJaql = PanelItem['jaql'] & { sort?: unknown; sortDetails?: PivotSortDetails };

const pivotItemJaql = (item: PanelItem): PivotItemJaql => item.jaql as PivotItemJaql;

/**
 * Puts `sortDetails` (and the `jaql.sort` token that goes with it) on an item's JAQL.
 *
 * @param item - The item whose JAQL to extend.
 * @param sortDetails - The sort details to write.
 * @returns The item's JAQL carrying the sort.
 */
function withSortDetails(item: PanelItem, sortDetails: PivotSortDetails): PanelItem['jaql'] {
  const jaql = { ...item.jaql, sort: sortDetails.dir, sortDetails };
  return jaql as PanelItem['jaql'];
}

/**
 * Fusion's `field.id` for a panel item, as `PivotUtilsFactory.buildIdByPanelItem` builds it.
 * Fusion rebuilds `field` only for an item that has none, so an item written without this id
 * keeps whatever the SDK put there.
 *
 * A formula item keeps the formula as the SDK writes it — `RANK([7E289-78A])`, with the
 * context keys — where Fusion writes the titled form, `RANK([Total Cost])`. The id is only a
 * label Fusion does not read back, so the difference is cosmetic.
 *
 * @param item - The panel item.
 * @returns The id Fusion would give the item.
 */
function pivotFieldId(item: PanelItem): string {
  const jaql = item.jaql as { dim?: string; agg?: string; level?: string; formula?: string };
  if (jaql.agg && jaql.level) return `${jaql.dim}_${jaql.agg}_${jaql.level}`;
  if (jaql.level) return `${jaql.dim}_${jaql.level}`;
  if (jaql.agg) return `${jaql.dim}_${jaql.agg}`;
  return jaql.formula ?? jaql.dim ?? '';
}

/**
 * Re-points a sort reference at the new numbering: `sortDetails.field` names the item that
 * drives the sort, and every `measurePath` key names a column item.
 *
 * @param sortDetails - The sort details as written.
 * @param newIndexByOld - New `field.index` by old `field.index`.
 * @returns The sort details under the new numbering.
 */
function withRemappedSortReference(
  sortDetails: PivotSortDetails,
  newIndexByOld: ReadonlyMap<number, number>,
): PivotSortDetails {
  const remap = (index: number): number => newIndexByOld.get(index) ?? index;
  const { measurePath } = sortDetails;
  return {
    ...sortDetails,
    field: remap(sortDetails.field),
    ...(measurePath && {
      measurePath: Object.entries(measurePath).reduce<Record<number, string>>(
        (path, [key, member]) => ({ ...path, [remap(Number(key))]: member }),
        {},
      ),
    }),
  };
}

/**
 * Numbers `field` over a pivot's items across its panels — rows, then columns, then values,
 * disabled items counted — which is the numbering Fusion rebuilds on every load
 * (`PivotUtilsFactory.indexMetadataItems`) and the one `jaql.sortDetails.field` refers to.
 *
 * Fusion does not re-point a sort at its own renumbering: a stale `sortDetails.field` makes
 * `PivotQueryService.removeSortingIfNeeded` drop `jaql.sort` and `jaql.sortDetails`, and the
 * pivot opens unsorted. So any sort reference already written is remapped here, and the pass
 * runs again once the saved panels are merged back in, because a restored disabled item
 * shifts every item after it.
 *
 * Only an item that arrives with a `field` has its sort re-pointed: the saved-panels overlay
 * restores a disabled item without one, so its `sortDetails.field` still counts in Fusion's
 * own numbering and reading it against this numbering would point it at another item. The
 * old-to-new map is keyed from those same items, so no item writes a key it could not also
 * read, and two items cannot claim one key: a pass numbers what it owns densely, and a
 * restored item carries no `field` to key by.
 *
 * A panel this pivot does not have, and any panel Fusion does not number (`filters`), is
 * passed through untouched. Idempotent: numbering an already numbered pivot changes nothing.
 *
 * @param panels - The pivot's panels.
 * @returns The panels with `field` numbered and every sort reference re-pointed.
 */
export function withPivotFieldNumbering(panels: Panel[]): Panel[] {
  const ordered = PIVOT_NUMBERED_PANELS.flatMap((name) =>
    panels.filter((panel) => panel.name === name).flatMap((panel) => panel.items),
  );
  const newIndexByOld = new Map(
    ordered.flatMap((item, index) => (item.field ? [[item.field.index, index] as const] : [])),
  );
  const renumbered = new Map(
    ordered.map((item, index) => {
      const { sortDetails } = pivotItemJaql(item);
      return [
        item,
        {
          ...item,
          ...(sortDetails &&
            item.field && {
              jaql: withSortDetails(item, withRemappedSortReference(sortDetails, newIndexByOld)),
            }),
          field: { id: item.field?.id ?? pivotFieldId(item), index },
        },
      ] as const;
    }),
  );
  return panels.map((panel) => ({
    ...panel,
    items: panel.items.map((item) => renumbered.get(item) ?? item),
  }));
}

/**
 * Maps a CSDK `SortDirection` to the `jaql` sort token. `sortNone` returns undefined
 * so no sort is written — matching how `createPanelItem` treats it.
 *
 * @param direction - The pivot row sort direction.
 * @returns The `jaql` sort token, or undefined when nothing is to be written.
 */
function toJaqlSortDir(direction: PivotRowsSort['direction']): 'asc' | 'desc' | undefined {
  if (direction === 'sortAsc') return 'asc';
  if (direction === 'sortDesc') return 'desc';
  return undefined;
}

/**
 * Reconstructs `sortDetails.measurePath` from `columnsMembersPath`: each member value is
 * keyed by the `field.index` of the column at the same position, the same key
 * `preparePivotRowJaqlSortOptions` (sdk-query-client) and Fusion itself write. Forward
 * translation keeps only the values (via `Object.values`), so the keys are rebuilt here.
 *
 * `emitEmpty` asks for `{}` when there is no column member: the backend reads the presence
 * of `measurePath` as "this is a by-measure sort", which a non-last row of a multi-row pivot
 * needs and every other case must not have (see `preparePivotRowJaqlSortOptions`).
 *
 * @param columnsMembersPath - The column member values the sort is anchored at.
 * @param columnItems - The pivot's column items, numbered.
 * @param emitEmpty - Whether an absent path must be written as `{}`.
 * @returns The measure path, or undefined when none is to be written.
 */
function buildMeasurePath(
  columnsMembersPath: (string | number)[] | undefined,
  columnItems: PanelItem[],
  emitEmpty: boolean,
): Record<number, string> | undefined {
  const measurePath = (columnsMembersPath ?? []).reduce<Record<number, string>>(
    (path, member, index) => {
      const field = columnItems[index]?.field;
      return field ? { ...path, [field.index]: String(member) } : path;
    },
    {},
  );
  if (Object.keys(measurePath).length > 0) return measurePath;
  return emitEmpty ? {} : undefined;
}

/**
 * Writes a sort onto the item that carries it, in the shape Fusion reads back.
 *
 * Fusion drops a `sortDetails` whose item has no `jaql.sort`, and rebuilds one whose
 * `jaql.sort` is not its own `dir` (`PivotDataService`), so both are written, and `sort` is
 * the direction token Fusion writes — never the sort object.
 *
 * @param item - The item that carries the sort.
 * @param sortDetails - The sort to write.
 * @returns The item with the sort written.
 */
const withSort = (item: PanelItem, sortDetails: PivotSortDetails): PanelItem => ({
  ...item,
  jaql: withSortDetails(item, sortDetails),
});

/** One row's sort, with the numbered items its `sortDetails` can refer to. */
type PivotRowSortContext = {
  sortType: PivotRowsSort;
  rowItem: PanelItem;
  isLastRow: boolean;
  hasManyRows: boolean;
  columnItems: PanelItem[];
  valueItems: PanelItem[];
};

/**
 * Builds the `sortDetails` for one sorted row, or `undefined` when the row carries no
 * `PivotRowsSort` this translation writes.
 *
 * `field` names the item that drives the sort — the row itself for a sort by the row, the
 * target value item for a sort by a value — through the numbering
 * {@link withPivotFieldNumbering} gave it.
 *
 * @param context - The row's sort and the numbered items it can refer to.
 * @returns The sort details to write, or undefined when there is no sort to write.
 */
function buildPivotRowSortDetails(context: PivotRowSortContext): PivotSortDetails | undefined {
  const { sortType, rowItem, isLastRow, hasManyRows, columnItems, valueItems } = context;
  const dir = toJaqlSortDir(sortType.direction);
  if (!dir) return undefined;
  const valuesIndex = sortType.by?.valuesIndex;
  const target = valuesIndex === undefined ? rowItem : valueItems[valuesIndex];
  if (!target?.field) return undefined;
  const measurePath =
    valuesIndex === undefined
      ? undefined
      : buildMeasurePath(sortType.by?.columnsMembersPath, columnItems, hasManyRows && !isLastRow);
  return {
    dir,
    field: target.field.index,
    initialized: true,
    ...(isLastRow && { sortingLastDimension: true as const }),
    ...(measurePath && { measurePath }),
  };
}

/**
 * Writes pivot row sorting back to the DTO shape, as Fusion writes it.
 *
 * A sort by a value on the **last** row lives on the target value item; every other sort —
 * a sort by a value on an earlier row, and a sort by the row itself — lives on the row. That
 * is the split Fusion saves and the SDK's own pivot JAQL makes
 * (`normalizeLastRowSorting`, sdk-query-client), and the one `extractPivotTableChartDataOptions`
 * reads back. Simple `SortDirection` strings are already handled inside `createPanelItem`.
 *
 * @param panels - The pivot's panels, already numbered.
 * @param rows - The row data options the sorts come from.
 * @returns The panels with every row sort written.
 */
function applyPivotRowsSorting(
  panels: Panel[],
  rows: NonNullable<PivotTableDataOptions['rows']>,
): Panel[] {
  const itemsOf = (name: string): PanelItem[] =>
    panels.find((panel) => panel.name === name)?.items ?? [];
  const rowItems = itemsOf(PIVOT_ROWS_PANEL);
  const columnItems = itemsOf(PIVOT_COLUMNS_PANEL);
  const valueItems = itemsOf(PIVOT_VALUES_PANEL);

  const sorted = rows.reduce<ReadonlyMap<PanelItem, PanelItem>>((written, row, rowIndex) => {
    const sortType = (row as { sortType?: unknown }).sortType;
    const rowItem = rowItems[rowIndex];
    if (!isPivotRowsSort(sortType) || !rowItem) return written;
    const isLastRow = rowIndex === rowItems.length - 1;
    const sortDetails = buildPivotRowSortDetails({
      sortType,
      rowItem,
      isLastRow,
      hasManyRows: rowItems.length > 1,
      columnItems,
      valueItems,
    });
    if (!sortDetails) return written;
    const carrier =
      isLastRow && sortType.by?.valuesIndex !== undefined
        ? valueItems[sortType.by.valuesIndex]
        : rowItem;
    return new Map(written).set(carrier, withSort(written.get(carrier) ?? carrier, sortDetails));
  }, new Map());

  return panels.map((panel) => ({
    ...panel,
    items: panel.items.map((item) => sorted.get(item) ?? item),
  }));
}

/**
 * Builds DTO panels for a scattermap chart widget. All panels declared by the
 * Fusion scattermap manifest are always emitted (in this exact order: `geo`,
 * `color`, `size`, `details`), even when a slot has no column — Fusion's
 * renderer accesses panels by name and throws "the panel '<name>' was not found"
 * when a declared panel is missing. Slots without a column are emitted with
 * `items: []`.
 *
 * Each geo item carries its `geoLevel` when the styled column supplies one so
 * the country/state/city level round-trips. `color` holds a single measure
 * (range-colored in Fusion), `size` holds a single measure, `details` holds a
 * single attribute or measure.
 *
 * The size panel item additionally carries `format.size = { min, max }` when
 * marker-size options are provided. Fusion reads `items[0].format.size.min/max` at widget load and overwrites
 * `style.markers.size.min/max`, so this item-level format is the source of truth
 * for rendered marker sizes — emitting the style alone is not enough.
 *
 * @param dataOptions - Scattermap chart data options from the WidgetModel.
 * @param markerSize - Optional marker-size options from WidgetModel.styleOptions.markers.size.
 * @returns Fusion panels in fixed order; every declared panel is always present.
 */
export function toScattermapPanels(
  dataOptions: ScattermapChartDataOptions,
  markerSize?: NonNullable<ScattermapStyleOptions['markers']>['size'],
): Panel[] {
  const geoItems: PanelItem[] = (dataOptions.geo ?? []).map((column) =>
    createPanelItem(normalizeColumn(column)),
  );
  const colorItems: PanelItem[] = dataOptions.colorBy
    ? [createPanelItem(normalizeMeasureColumn(dataOptions.colorBy))]
    : [];
  const sizeBaseItem = dataOptions.size
    ? createPanelItem(normalizeMeasureColumn(dataOptions.size))
    : undefined;

  const min = markerSize?.minSize;
  const max = markerSize?.maxSize;
  let sizeItem = sizeBaseItem;
  if (sizeBaseItem && (min !== undefined || max !== undefined)) {
    sizeItem = {
      ...sizeBaseItem,
      format: {
        ...sizeBaseItem.format,
        size: {
          ...(min !== undefined && { min }),
          ...(max !== undefined && { max }),
        },
      },
    };
  }
  const sizeItems: PanelItem[] = sizeItem ? [sizeItem] : [];
  const detailsItems: PanelItem[] = dataOptions.details
    ? [createPanelItem(normalizeAnyColumn(dataOptions.details))]
    : [];
  return [
    { name: 'geo', items: geoItems },
    { name: 'color', items: colorItems },
    { name: 'size', items: sizeItems },
    { name: 'details', items: detailsItems },
  ];
}

/**
 * Builds DTO panels for an areamap chart widget. All panels declared by the
 * Fusion areamap manifest are always emitted (in this exact order: `geo`,
 * `color`), even when a slot has no column — Fusion's renderer accesses panels
 * by name and throws "the panel '<name>' was not found" when a declared panel
 * is missing. Slots without a column are emitted with `items: []`.
 *
 * The geo slot is a single attribute (country/state). The color slot is a
 * single measure; Fusion's manifest range-colors it at render time.
 *
 * @param dataOptions - Areamap chart data options from the WidgetModel.
 * @returns Fusion panels in fixed order; every declared panel is always present.
 */
export function toAreamapPanels(dataOptions: AreamapChartDataOptions): Panel[] {
  const [geoColumn] = dataOptions.geo ?? [];
  const [colorColumn] = dataOptions.color ?? [];
  const geoItems: PanelItem[] = geoColumn ? [createPanelItem(normalizeColumn(geoColumn))] : [];
  const colorItems: PanelItem[] = colorColumn
    ? [createPanelItem(normalizeMeasureColumn(colorColumn))]
    : [];
  return [
    { name: 'geo', items: geoItems },
    { name: 'color', items: colorItems },
  ];
}

/**
 * Builds DTO panels for a boxplot chart widget. Emits `category` (0 or 1 attribute)
 * and `value` (the single target numeric attribute, treated as an attribute — not a
 * measure — to match the inverse read in `extractBoxplotChartDataOptions`). The
 * derived box/whisker measures live on `style.whisker` rather than on panels, so
 * they are written by {@link toBoxplotWidgetStyle} instead.
 *
 * @param dataOptions - Boxplot chart data options from the WidgetModel.
 * @returns Fusion panels in fixed order: category, value.
 */
export function toBoxplotPanels(dataOptions: BoxplotChartDataOptions): Panel[] {
  const [categoryColumn] = dataOptions.category ?? [];
  const [valueColumn] = dataOptions.value ?? [];
  const categoryItems: PanelItem[] = categoryColumn
    ? [createPanelItem(normalizeColumn(categoryColumn))]
    : [];
  const valueItems: PanelItem[] = valueColumn
    ? [createPanelItem(normalizeColumn(valueColumn))]
    : [];
  return [
    { name: 'category', items: categoryItems },
    { name: 'value', items: valueItems },
  ];
}

/**
 * Builds the category panel items for a sankey chart.
 *
 * Color maps:
 * - flat {@link ValueToColorMap} — same members on every stage (runtime resolves node
 *   colors by display name across stages);
 * - {@link MultiColumnValueToColorMap} — nested entry keyed by normalized column title
 *   on the matching stage only.
 *
 * @param dataOptions - Sankey chart data options from the WidgetModel.
 * @returns Panel items for the `category` panel, each with per-column members format.
 */
function toSankeyCategoryItems(dataOptions: SankeyChartDataOptions): PanelItem[] {
  const { seriesToColorMap } = dataOptions;
  return dataOptions.category.map((column) => {
    const item = createPanelItem(normalizeColumn(column));
    if (!seriesToColorMap) return item;
    const sankeyKey = typeof item.jaql.title === 'string' ? normalizeName(item.jaql.title) : '';
    const valueToColorMap = isValueToColorMap(seriesToColorMap)
      ? seriesToColorMap
      : sankeyKey
      ? seriesToColorMap[sankeyKey]
      : undefined;
    return { ...item, format: { ...item.format, members: toMembersFormat(valueToColorMap) } };
  });
}

/**
 * Builds DTO panels for a sankey chart widget. The Fusion sankey manifest declares
 * `category` (2+ attributes) and `value` (single measure) panels — both are always
 * emitted, matching the inverse read in {@link extractSankeyChartDataOptions}.
 *
 * @param dataOptions - Sankey chart data options from the WidgetModel.
 * @returns Fusion panels in fixed order: category, value.
 */
export function toSankeyPanels(dataOptions: SankeyChartDataOptions): Panel[] {
  const valueItems: PanelItem[] = dataOptions.value
    ? [createPanelItem(normalizeMeasureColumn(dataOptions.value))]
    : [];
  return [
    { name: 'category', items: toSankeyCategoryItems(dataOptions) },
    { name: 'value', items: valueItems },
  ];
}

/**
 * Whether a `'target'` comparison can be written to a Fusion `target` panel.
 *
 * A measure column always can. A number can only when it is finite: `NaN` and `Infinity`
 * have no valid constant-formula form, and writing `{ formula: 'NaN' }` would produce a panel
 * the query engine rejects — worse than the old behaviour of dropping it. Callers that place
 * the panel and callers that pick the `kpi/goal` subtype must agree, so both ask this rather
 * than re-deriving the rule.
 *
 * @param comparison - The kpi comparison from the widget model's data options.
 * @returns True when a `target` panel should be emitted.
 */
export function isSerializableKpiTarget(
  comparison: KpiChartDataOptions['comparison'],
): comparison is Extract<KpiComparison, { type: 'target' }> {
  return (
    comparison?.type === 'target' &&
    (typeof comparison.target !== 'number' || Number.isFinite(comparison.target))
  );
}

/**
 * Builds the `target` panel item for a `'target'` comparison's fixed number.
 *
 * Fusion has no literal-number panel item, so the number is written as a constant formula —
 * the shape Fusion's own Target panel seeds for a fixed goal, and the one indicator uses for a
 * gauge's min/max. It reads back as a measure column rather than a number, so the round-trip
 * preserves behaviour but not the exact type. That is the deliberate trade: the alternative
 * was dropping the panel, which also cost the widget its `kpi/goal` subtype and so lost the
 * goal comparison entirely rather than just its authored form.
 *
 * @param target - Fixed target value from `comparison.target`.
 * @returns Fusion panel item holding the value as a constant formula.
 */
function toFixedTargetPanelItem(target: number): PanelItem {
  const formula = `${target}`;
  return { jaql: { formula, title: formula } };
}

/**
 * Builds the items of a kpi widget's `target` and `comparisonValue` panels from
 * `dataOptions.comparison.type`:
 * - `'target'` → the `target` panel, from either a measure column or a fixed number
 *   (see {@link toFixedTargetPanelItem})
 * - `'delta'` → the `comparisonValue` panel
 * - `'value'` → the same `comparisonValue` panel; `kpi/value` distinguishes it from `'delta'`
 * - `'previous-period'` → neither; the `kpi/previous-period` subtype carries it on its own,
 *   with the baseline read from the `category` panel's preceding bucket.
 *
 * @param comparison - The kpi comparison from the widget model's data options.
 * @returns The items of the `target` and `comparisonValue` panels, empty when unused.
 */
function toKpiComparisonItems(comparison: KpiChartDataOptions['comparison']): {
  readonly target: PanelItem[];
  readonly comparisonValue: PanelItem[];
} {
  if (isSerializableKpiTarget(comparison)) {
    return {
      target: [
        typeof comparison.target === 'number'
          ? toFixedTargetPanelItem(comparison.target)
          : createPanelItem(normalizeMeasureColumn(comparison.target)),
      ],
      comparisonValue: [],
    };
  }
  if (comparison?.type === 'delta' || comparison?.type === 'value') {
    // Both variants carry a single measure and share the panel; the subtype is what says
    // whether it is read as a delta baseline or shown as-is.
    return {
      target: [],
      comparisonValue: [createPanelItem(normalizeMeasureColumn(comparison.value))],
    };
  }
  return { target: [], comparisonValue: [] };
}

/**
 * Writes a measure's `treatNullDataAsZeros` onto its panel item as `format.nullzero`, the
 * "Display Missing Values as Zeros" flag of the Fusion item menu. An unset flag writes nothing.
 *
 * @param item - The measure's panel item.
 * @param measure - The styled measure the item was built from.
 * @returns The item, with `format.nullzero` when the measure sets the flag.
 */
function withNullAsZeroFormat(item: PanelItem, measure: StyledMeasureColumn): PanelItem {
  if (measure.treatNullDataAsZeros === undefined) return item;
  return { ...item, format: { ...item.format, nullzero: measure.treatNullDataAsZeros } };
}

/**
 * Builds DTO panels for a kpi widget. All four panels of the Fusion `kpi` manifest are always
 * emitted, in the manifest's order — `value`, `category`, `target`, `comparisonValue` — with
 * `items: []` for an unused one. Fusion saves only `{ name, items }` per panel and backfills
 * each panel's `type` and `title` from the manifest by position, and it never recreates a
 * missing manifest panel. A shorter list would mislabel the panels after it and leave the
 * editor with no slot to fill in (for example, no `category` panel to add a sparkline to).
 *
 * The comparison panels' content follows {@link toKpiComparisonItems}. The `filters` panel is
 * appended by the caller, as for every other widget type.
 *
 * Inverse of {@link extractKpiChartDataOptions} / {@link extractKpiComparison}, which read an
 * empty panel as an unset slot.
 *
 * @param dataOptions - Kpi chart data options from the WidgetModel.
 * @returns Fusion panels in manifest order: value, category, target, comparisonValue.
 */
export function toKpiPanels(dataOptions: KpiChartDataOptions): Panel[] {
  const categoryItems: PanelItem[] = dataOptions.category
    ? [createPanelItem(normalizeColumn(dataOptions.category))]
    : [];
  const { target, comparisonValue } = toKpiComparisonItems(dataOptions.comparison);
  const value = normalizeMeasureColumn(dataOptions.value);
  return [
    { name: 'value', items: [withNullAsZeroFormat(createPanelItem(value), value)] },
    { name: 'category', items: categoryItems },
    { name: 'target', items: target },
    { name: 'comparisonValue', items: comparisonValue },
  ];
}

/**
 * Builds DTO panels for a calendar-heatmap widget. The Fusion `heatmap` manifest declares
 * `date` (single attribute) and `color` (single measure) panels — both are always emitted,
 * matching the inverse read in {@link extractCaledarHeatmapChartDataOptions}: an empty
 * `items: []` array is written when a slot has no column so Fusion's renderer can locate
 * each declared panel by name.
 *
 * Note: the DTO panel name for the measure slot is `color`, not `value` — the SDK's
 * {@link CalendarHeatmapChartDataOptions.value} is read from / written to the panel named
 * `color`.
 *
 * @param dataOptions - Calendar heatmap chart data options from the WidgetModel.
 * @returns Fusion panels: date, color.
 */
export function toCalendarHeatmapPanels(dataOptions: CalendarHeatmapChartDataOptions): Panel[] {
  const dateItems: PanelItem[] = dataOptions.date
    ? [createPanelItem(normalizeColumn(dataOptions.date))]
    : [];
  const colorItems: PanelItem[] = dataOptions.value
    ? [createPanelItem(normalizeMeasureColumn(dataOptions.value))]
    : [];
  return [
    { name: 'date', items: dateItems },
    { name: 'color', items: colorItems },
  ];
}

/**
 * Builds DTO panels for a plugin / custom widget. Each array-valued key in
 * {@link GenericDataOptions} becomes one panel, in key order; every Column is normalised then
 * converted to a JAQL panel item via the same helper chart widgets use, so the DTO round-trips
 * through `fromWidgetDto` without further translation. The `filters` key is reserved by the DTO
 * schema and emitted separately from `widgetModel.filters`, so it is skipped here, and so is a key
 * holding anything but a list (a setting, or a value a caller passed unwrapped): such a key is no
 * panel on either side of the round-trip. The check is on the value, not on the slot's declared
 * cardinality — the add path hands this writer a list for every declared slot whatever its
 * cardinality, so a declared `'single'` or `'optional-tuple'` slot is written as a panel too,
 * empty when it holds no column.
 *
 * The keys are whatever the widget model holds: a widget loaded from a dashboard holds one list
 * key per saved panel, under `camelCase(panel.name)` (`createDataOptionsFromPanels`), and a widget
 * created in the SDK is completed with its type's declared slots on the add path
 * (`withDeclaredSlots`) before it reaches this writer — when it carries no saved panels snapshot
 * and its registered type declares slots; otherwise it reaches this writer with the caller's keys.
 *
 * @param dataOptions - Generic data options keyed by the plugin's input names.
 * @returns One Fusion panel per array-valued data options key other than `filters`, in key order.
 */
export function toCustomWidgetPanels(dataOptions: GenericDataOptions | undefined): Panel[] {
  if (!dataOptions) return [];
  const panels: Panel[] = [];
  for (const [panelName, columns] of Object.entries(dataOptions)) {
    if (panelName === 'filters' || !Array.isArray(columns)) continue;
    panels.push({
      name: panelName,
      items: columns.map((column) => createPanelItem(normalizeAnyColumn(column))),
    });
  }
  return panels;
}

/**
 * Builds the panels of a filter widget DTO: the `dimension` panel holding the widget's
 * dimensions, in order — the panel the read side takes them from. Each item carries its own
 * filter settings under `filterWidget` when given. An unconfigured widget (no
 * attribute expression yet) gets an empty `dimension` panel.
 *
 * @param dimensions - The widget's dimensions: each attribute, and its item's own settings.
 * @returns The filter widget panels, without the trailing `filters` panel.
 */
export function toFilterWidgetPanels(
  dimensions: ReadonlyArray<{ attribute: Attribute; settings?: FilterWidgetDtoItemSettings }>,
): Panel[] {
  return [
    {
      name: 'dimension',
      items: dimensions
        .filter(({ attribute }) => attribute.expression)
        .map(({ attribute, settings }) => ({
          ...createPanelItem({ column: attribute }),
          ...(settings ? { filterWidget: settings } : {}),
        })),
    },
  ];
}
