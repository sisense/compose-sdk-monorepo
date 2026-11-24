import type {
  WidgetsPanelCell,
  WidgetsPanelLayout,
  WidgetsPanelRow,
} from '@/domains/dashboarding/dashboard-model';
import { getWidgetCellLocation } from '@/domains/dashboarding/hooks/duplicate-widget/duplicate-widget-utils.js';
import { withWidgetAppendedToPanelLayout } from '@/domains/dashboarding/utils.js';

/** One way to place the widget; undefined when the layout lacks what it is anchored to. */
type Placement = (layout: WidgetsPanelLayout) => WidgetsPanelLayout | undefined;

const insertAt = <T>(items: readonly T[], index: number, item: T): T[] => [
  ...items.slice(0, index),
  item,
  ...items.slice(index),
];

const withColumnRows =
  (columnIndex: number, update: (rows: readonly WidgetsPanelRow[]) => WidgetsPanelRow[]) =>
  (layout: WidgetsPanelLayout): WidgetsPanelLayout => ({
    ...layout,
    columns: layout.columns.map((column, index) =>
      index === columnIndex ? { ...column, rows: update(column.rows) } : column,
    ),
  });

/**
 * Places the cell beside a neighbour in the neighbour's row, splitting the neighbour's width in
 * half between them, as duplicating a widget does.
 *
 * @param neighbourId - The neighbour's widget id.
 * @param cell - The cell to place.
 * @param isAfter - Whether the cell goes after the neighbour (else before it).
 * @returns The placement.
 */
const besideCell =
  (neighbourId: string, cell: WidgetsPanelCell, isAfter: boolean): Placement =>
  (layout) => {
    const location = getWidgetCellLocation(layout, neighbourId);
    if (!location) return undefined;
    const { columnIndex, rowIndex, cellIndex } = location;
    return withColumnRows(columnIndex, (rows) =>
      rows.map((row, index) => {
        if (index !== rowIndex) return row;
        const width = row.cells[cellIndex].widthPercentage / 2;
        const cells = row.cells.map((c, i) =>
          i === cellIndex ? { ...c, widthPercentage: width } : c,
        );
        return {
          ...row,
          cells: insertAt(cells, isAfter ? cellIndex + 1 : cellIndex, {
            ...cell,
            widthPercentage: width,
          }),
        };
      }),
    )(layout);
  };

/**
 * Places the row after (or before) the row that holds the first anchor found in the layout.
 *
 * @param anchorIds - The widget ids of the neighbouring row, in order.
 * @param row - The row to place.
 * @param isAfter - Whether the row goes after the anchor's row (else before it).
 * @returns The placement.
 */
const besideRow =
  (anchorIds: readonly string[], row: WidgetsPanelRow, isAfter: boolean): Placement =>
  (layout) => {
    const location = anchorIds
      .map((id) => getWidgetCellLocation(layout, id))
      .find((found) => found !== undefined);
    if (!location) return undefined;
    const { columnIndex, rowIndex } = location;
    return withColumnRows(columnIndex, (rows) =>
      insertAt(rows, isAfter ? rowIndex + 1 : rowIndex, row),
    )(layout);
  };

/**
 * Places the row at the end of the column with the given index, when the layout has one.
 *
 * @param columnIndex - The column index.
 * @param row - The row to place.
 * @returns The placement.
 */
const atEndOfColumn =
  (columnIndex: number, row: WidgetsPanelRow): Placement =>
  (layout) =>
    layout.columns[columnIndex]
      ? withColumnRows(columnIndex, (rows) => [...rows, row])(layout)
      : undefined;

/**
 * The ways to reproduce the widget's place in the intended layout, best first: beside the cell
 * next to it in its row, or, when it has a row of its own, after the row above it, before the row
 * below it, or at the end of its column.
 *
 * @param intended - The layout that holds the widget where it was meant to go.
 * @param widgetId - The widget id.
 * @returns The placements; none when the intended layout lacks the widget.
 */
const placementsOf = (intended: WidgetsPanelLayout, widgetId: string): readonly Placement[] => {
  const location = getWidgetCellLocation(intended, widgetId);
  if (!location) return [];
  const { columnIndex, rowIndex, cellIndex } = location;
  const { rows } = intended.columns[columnIndex];
  const row = rows[rowIndex];
  const cell = row.cells[cellIndex];
  if (row.cells.length > 1) {
    const previous = row.cells[cellIndex - 1];
    const next = row.cells[cellIndex + 1];
    return [
      ...(previous ? [besideCell(previous.widgetId, cell, true)] : []),
      ...(next ? [besideCell(next.widgetId, cell, false)] : []),
    ];
  }
  const idsOf = (neighbour: WidgetsPanelRow | undefined) =>
    neighbour?.cells.map(({ widgetId: id }) => id) ?? [];
  return [
    besideRow(idsOf(rows[rowIndex - 1]), row, true),
    besideRow(idsOf(rows[rowIndex + 1]), row, false),
    atEndOfColumn(columnIndex, row),
  ];
};

/**
 * Contextful transformer that places a widget into a layout where an intended layout had it,
 * relative to its neighbours there, so a layout that changed in the meantime keeps the widget's
 * intended place (beside the widget it duplicates, at the top, …). The layout is returned as is
 * when it already has a cell for the widget; with no intended place that the layout can
 * reproduce, the widget gets a full-width row at the end of the first column.
 *
 * @param intended - The layout that holds the widget where it was meant to go, if any.
 * @param widgetId - The widget id.
 * @returns A transformer over a widgets-panel layout.
 */
export const withWidgetPlacedAsIn =
  (intended: WidgetsPanelLayout | undefined, widgetId: string) =>
  (layout: WidgetsPanelLayout): WidgetsPanelLayout => {
    if (getWidgetCellLocation(layout, widgetId)) return layout;
    const placed = (intended ? placementsOf(intended, widgetId) : []).reduce<
      WidgetsPanelLayout | undefined
    >((result, place) => result ?? place(layout), undefined);
    return placed ?? withWidgetAppendedToPanelLayout(widgetId)(layout);
  };
