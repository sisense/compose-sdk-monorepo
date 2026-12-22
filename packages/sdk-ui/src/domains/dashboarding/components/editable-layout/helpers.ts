import isUndefined from 'lodash-es/isUndefined';

import type {
  WidgetsPanelCell,
  WidgetsPanelColumn,
  WidgetsPanelColumnLayout,
  WidgetsPanelLayout,
  WidgetsPanelRow,
} from '@/domains/dashboarding/dashboard-model';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { abilitiesOf, type WidgetMetadataLookup } from '@/domains/widgets/widget-identity';

import { MAX_COLUMN_WIDTH, MAX_ROW_HEIGHT, MIN_COLUMN_WIDTH, MIN_ROW_HEIGHT } from './const.js';
import type { EditableLayoutDragData, EditableLayoutDropData } from './types.js';
import { DropType } from './types.js';

/**
 * Updates the height of all cells in a specific row within a column layout.
 *
 * @param layout - The current layout to modify.
 * @param height - The new height to set for the cells.
 * @param columnIndex - The index of the column containing the row to update.
 * @param rowIndex - The index of the row to update.
 *
 * @returns A new layout with updated cell heights.
 */
export function updateRowHeight(
  layout: WidgetsPanelColumnLayout,
  height: number,
  columnIndex: number,
  rowIndex: number,
) {
  return {
    ...layout,
    columns: layout.columns.map((column, index) => {
      if (index === columnIndex) {
        return {
          ...column,
          rows: column.rows.map((row, index) => {
            if (index === rowIndex) {
              return {
                ...row,
                cells: row.cells.map((subcell) => {
                  return {
                    ...subcell,
                    height: height,
                  };
                }),
              };
            }
            return row;
          }),
        };
      }
      return column;
    }),
  };
}

/**
 * Updates the width percentages of columns or cells within a layout.
 *
 * @param layout - The current layout to modify.
 * @param widths - Array of width percentages to apply.
 * @param parentColumnIndex - Optional index of the parent column when updating cell widths.
 * @param parentRowIndex - Optional index of the parent row when updating cell widths.
 *
 * @returns A new layout with updated width percentages.
 */
export function updateLayoutWidths(
  layout: WidgetsPanelLayout,
  widths: number[],
  parentColumnIndex?: number,
  parentRowIndex?: number,
) {
  if (!isUndefined(parentColumnIndex) && !isUndefined(parentRowIndex)) {
    if (layout.columns[parentColumnIndex].rows[parentRowIndex].cells.length !== widths.length) {
      return layout;
    }

    return {
      ...layout,
      columns: layout.columns.map((column, index) => {
        if (index === parentColumnIndex) {
          return {
            ...column,
            rows: column.rows.map((row, index) => {
              if (index === parentRowIndex) {
                return {
                  ...row,
                  cells: row.cells.map((cell, index) => {
                    return {
                      ...cell,
                      widthPercentage: widths[index],
                    };
                  }),
                };
              }
              return row;
            }),
          };
        }
        return column;
      }),
    };
  } else {
    if (layout.columns.length !== widths.length) {
      return layout;
    }
    return {
      ...layout,
      columns: layout.columns.map((column, index) => {
        return {
          ...column,
          widthPercentage: widths[index],
        };
      }),
    };
  }
}

/**
 * Swaps the positions of two widgets in the layout.
 *
 * @param layout - The current layout to modify.
 * @param widgetAId - ID of the first widget to swap.
 * @param widgetBId - ID of the second widget to swap.
 *
 * @returns A new layout with swapped widget positions, or the original layout if swap failed.
 */
function swapWidgetsInLayout(layout: WidgetsPanelLayout, widgetAId: string, widgetBId: string) {
  let isWidgetASwapped = false;
  let isWidgetBSwapped = false;

  const newLayout = {
    ...layout,
    columns: layout.columns.map((column) => {
      return {
        ...column,
        rows: column.rows.map((row) => {
          return {
            ...row,
            cells: row.cells.map((subcell) => {
              if (subcell.widgetId === widgetAId) {
                isWidgetASwapped = true;
                return {
                  ...subcell,
                  widgetId: widgetBId,
                };
              }
              if (subcell.widgetId === widgetBId) {
                isWidgetBSwapped = true;
                return {
                  ...subcell,
                  widgetId: widgetAId,
                };
              }
              return subcell;
            }),
          };
        }),
      };
    }),
  };

  return isWidgetASwapped && isWidgetBSwapped ? newLayout : layout;
}

/**
 * Adds a new row with a cell to a column, either at the end or at a specific row index.
 *
 * @param cell - The cell to add.
 * @param column - The column to add the cell to.
 * @param destinationRowIndex - Optional index where to insert the new row.
 *
 * @returns A new column with the added cell.
 */
function addCellInNewColumnRow(
  cell: WidgetsPanelCell,
  column: WidgetsPanelColumn,
  destinationRowIndex?: number,
) {
  const newRow = {
    cells: [
      {
        ...cell,
        widthPercentage: 100,
      },
    ],
  };

  return {
    ...column,
    rows: isUndefined(destinationRowIndex)
      ? [...column.rows, newRow]
      : column.rows.reduce((acc, row, rowIndex) => {
          if (rowIndex === destinationRowIndex) {
            acc.push(newRow);
          }
          acc.push(row);
          return acc;
        }, [] as WidgetsPanelRow[]),
  };
}

/**
 * Removes a widget from a specific row in a column.
 *
 * @param column - The column containing the widget.
 * @param widgetId - ID of the widget to remove.
 * @param rowIndex - Index of the row containing the widget.
 *
 * @returns A new column with the widget removed.
 */
function removeWidgetFromLayoutColumn(
  column: WidgetsPanelColumn,
  widgetId: string,
  rowIndex: number,
) {
  return {
    ...column,
    rows: column.rows.map((row, index) => {
      if (index === rowIndex) {
        return removeWidgetsFromLayoutRow(row, [widgetId]);
      }
      return row;
    }),
  };
}

/**
 * Moves a widget to a new row in a different column.
 *
 * @param layout - The current layout to modify.
 * @param widgetId - ID of the widget to move.
 * @param fromColumnIndex - Source column index.
 * @param fromRowIndex - Source row index.
 * @param toColumnIndex - Destination column index.
 * @param toRowIndex - Optional destination row index.
 *
 * @returns A new layout with the widget moved.
 */
function moveWidgetInNewRow(
  layout: WidgetsPanelLayout,
  widgetId: string,
  fromColumnIndex: number,
  fromRowIndex: number,
  toColumnIndex: number,
  toRowIndex?: number,
) {
  const cellToMove = layout.columns[fromColumnIndex].rows[fromRowIndex].cells.find(
    (cell) => cell.widgetId === widgetId,
  );
  if (!cellToMove) {
    return layout;
  }

  return {
    ...layout,
    columns: layout.columns.map((column, columnIndex) => {
      let newColumn = column;

      if (columnIndex === fromColumnIndex) {
        newColumn = removeWidgetFromLayoutColumn(column, widgetId, fromRowIndex);
      }

      if (columnIndex === toColumnIndex) {
        newColumn = addCellInNewColumnRow(cellToMove, newColumn, toRowIndex);
      }

      if (columnIndex === fromColumnIndex) {
        newColumn = clearColumnFromEmptyRows(newColumn);
      }

      return newColumn;
    }),
  };
}

/**
 * Removes widgets from a row and redistributes their width evenly to remaining cells.
 *
 * @param row - The row containing the widgets.
 * @param widgetIds - IDs of the widgets to remove.
 *
 * @returns A new row with the widgets removed and widths adjusted.
 */
function removeWidgetsFromLayoutRow(row: WidgetsPanelRow, widgetIds: string[]) {
  const widgetsToRemove = row.cells.filter((cell) => widgetIds.includes(cell.widgetId));
  const removalWidgetWidth = widgetsToRemove.reduce((acc, cell) => acc + cell.widthPercentage, 0);
  const cellsCountAfterRemove = row.cells.length - widgetsToRemove.length;
  return {
    ...row,
    cells: row.cells
      .filter((cell) => !widgetIds.includes(cell.widgetId))
      .map((cell) => ({
        ...cell,
        widthPercentage: cell.widthPercentage + removalWidgetWidth / cellsCountAfterRemove,
      })),
  };
}

/**
 * Removes empty rows from a column.
 *
 * @param column - The column to clean.
 *
 * @returns A new column with empty rows removed.
 */
function clearColumnFromEmptyRows(column: WidgetsPanelColumn) {
  return {
    ...column,
    rows: column.rows.filter((row) => row.cells.length > 0),
  };
}

/**
 * Moves a widget to be positioned next to another widget.
 *
 * @param layout - The current layout to modify.
 * @param side - Whether to place the widget to the 'left' or 'right' of the target.
 * @param widgetId - ID of the widget to move.
 * @param fromColumnIndex - Source column index.
 * @param fromRowIndex - Source row index.
 * @param toWidgetId - ID of the target widget.
 * @param toColumnIndex - Destination column index.
 * @param toRowIndex - Destination row index.
 *
 * @returns A new layout with the widget moved.
 */
function moveWidgetAsideAnother(
  layout: WidgetsPanelLayout,
  side: 'left' | 'right',
  widgetId: string,
  fromColumnIndex: number,
  fromRowIndex: number,
  toWidgetId: string,
  toColumnIndex: number,
  toRowIndex: number,
) {
  const cellToMove = layout.columns[fromColumnIndex].rows[fromRowIndex].cells.find(
    (cell) => cell.widgetId === widgetId,
  );
  if (!cellToMove) {
    return layout;
  }

  return {
    ...layout,
    columns: layout.columns.map((column, columnIndex) => {
      let newColumn = column;

      if (columnIndex === fromColumnIndex) {
        newColumn = removeWidgetFromLayoutColumn(column, widgetId, fromRowIndex);
      }

      if (columnIndex === toColumnIndex) {
        newColumn = {
          ...newColumn,
          rows: newColumn.rows.map((row, rowIndex) => {
            if (rowIndex === toRowIndex) {
              return {
                ...row,
                cells: row.cells.reduce((acc: WidgetsPanelCell[], cell) => {
                  if (cell.widgetId === toWidgetId) {
                    const newCell = {
                      ...cellToMove,
                      widthPercentage: cell.widthPercentage / 2,
                      height: cell.height,
                    };
                    if (side === 'left') {
                      acc.push(newCell);
                    }
                    acc.push({
                      ...cell,
                      widthPercentage: cell.widthPercentage / 2,
                    });
                    if (side === 'right') {
                      acc.push(newCell);
                    }
                  } else {
                    acc.push(cell);
                  }
                  return acc;
                }, []),
              };
            }
            return row;
          }),
        };
      }

      if (columnIndex === fromColumnIndex) {
        newColumn = clearColumnFromEmptyRows(newColumn);
      }

      return newColumn;
    }),
  };
}

/**
 * Deletes a widget from a layout.
 *
 * @param layout - The current layout to modify.
 * @param columnIndex - Index of the column containing the widget.
 * @param rowIndex - Index of the row containing the widget.
 * @param widgetId - ID of the widget to delete.
 *
 * @returns A new layout with the widget removed.
 */
export function deleteWidgetFromLayout(
  layout: WidgetsPanelLayout,
  columnIndex: number,
  rowIndex: number,
  widgetId: string,
) {
  return {
    ...layout,
    columns: layout.columns.map((column, cIndex) => {
      if (cIndex === columnIndex) {
        return clearColumnFromEmptyRows({
          ...column,
          rows: column.rows.map((row, rIndex) => {
            if (rIndex === rowIndex) {
              return removeWidgetsFromLayoutRow(row, [widgetId]);
            }
            return row;
          }),
        });
      }
      return column;
    }),
  };
}

/**
 * Deletes widgets from a layout.
 *
 * @param layout - The current layout to modify.
 * @param widgetIds - IDs of the widgets to delete.
 *
 * @returns A new layout with the widgets removed.
 */
export function deleteWidgetsFromLayout(layout: WidgetsPanelLayout, widgetIds: string[]) {
  return {
    ...layout,
    columns: layout.columns.map((column) => {
      return clearColumnFromEmptyRows({
        ...column,
        rows: column.rows.map((row) => {
          return removeWidgetsFromLayoutRow(row, widgetIds);
        }),
      });
    }),
  };
}

/**
 * Finds widgets that were deleted from a layout.
 *
 * @param previousLayout - The previous layout.
 * @param newLayout - The new layout.
 *
 * @returns An array of widget IDs that were deleted.
 */
export function findDeletedWidgetsFromLayout(
  previousLayout: WidgetsPanelLayout,
  newLayout: WidgetsPanelLayout,
) {
  const previousWidgets = previousLayout.columns.flatMap((column) =>
    column.rows.flatMap((row) => row.cells.map((cell) => cell.widgetId)),
  );
  const newWidgets = newLayout.columns.flatMap((column) =>
    column.rows.flatMap((row) => row.cells.map((cell) => cell.widgetId)),
  );
  return previousWidgets.filter((widgetId) => !newWidgets.includes(widgetId));
}

/**
 * Distribute equal width to all cells in a row.
 *
 * @param row - The row to distribute the width to.
 *
 * @returns A new row with the width distributed.
 */
function distributeEqualWidthToCells(row: WidgetsPanelRow) {
  return {
    ...row,
    cells: row.cells.map((cell) => ({ ...cell, widthPercentage: 100 / row.cells.length })),
  };
}

/**
 * Distributes equal width to all cells in a row.
 *
 * @param layout - The current layout to modify.
 * @param columnIndex - Index of the column containing the row.
 * @param rowIndex - Index of the row to distribute the width to.
 *
 * @returns A new layout with the width distributed.
 */
export const distributeEqualWidthInRow = (
  layout: WidgetsPanelLayout,
  columnIndex: number,
  rowIndex: number,
) => {
  return {
    ...layout,
    columns: layout.columns.map((column, cIndex) => {
      if (cIndex === columnIndex) {
        return {
          ...column,
          rows: column.rows.map((row, rIndex) => {
            if (rIndex === rowIndex) {
              return distributeEqualWidthToCells(row);
            }
            return row;
          }),
        };
      }
      return column;
    }),
  };
};

/**
 * Updates the layout based on drag and drop operations.
 *
 * @param layout - The current layout to modify.
 * @param dragData - Data about the dragged widget.
 * @param dropData - Data about the drop target and operation type.
 *
 * @returns A new layout reflecting the drag and drop operation.
 */
export function updateLayoutAfterDragAndDrop(
  layout: WidgetsPanelLayout,
  dragData: EditableLayoutDragData,
  dropData: EditableLayoutDropData,
) {
  switch (dropData.type) {
    case DropType.SWAP:
      return swapWidgetsInLayout(layout, dragData.widgetId, dropData.widgetId);
    case DropType.NEW_ROW:
      return moveWidgetInNewRow(
        layout,
        dragData.widgetId,
        dragData.columnIndex,
        dragData.rowIndex,
        dropData.columnIndex,
        dropData.rowIndex,
      );
    case DropType.PLACE_LEFT:
    case DropType.PLACE_RIGHT:
      return moveWidgetAsideAnother(
        layout,
        dropData.type === DropType.PLACE_LEFT ? 'left' : 'right',
        dragData.widgetId,
        dragData.columnIndex,
        dragData.rowIndex,
        dropData.widgetId,
        dropData.columnIndex,
        dropData.rowIndex,
      );
    default:
      return layout;
  }
}

/**
 * Updates the layout based on column change.
 *
 * @param layout - The current layout to modify.
 * @param columnCount - The number of columns to update.
 *
 * @returns A new layout with the columns updated.
 */
export function updateColumnsCountInLayout(layout: WidgetsPanelLayout, columnCount: number) {
  const currentCount = layout.columns.length;
  const normalizedCount = Math.max(1, columnCount);

  if (normalizedCount === currentCount) {
    return layout;
  }

  const isGrowing = normalizedCount > currentCount;
  const newWidth = 100 / normalizedCount;

  if (isGrowing) {
    return {
      ...layout,
      columns: [
        ...layout.columns.map((column) => ({
          ...column,
          widthPercentage: newWidth,
        })),
        ...Array.from({ length: normalizedCount - currentCount }, () => ({
          widthPercentage: newWidth,
          rows: [],
        })),
      ],
    };
  } else {
    return {
      ...layout,
      columns: layout.columns.reduce((acc, column, index) => {
        if (index < normalizedCount) {
          acc.push({ ...column, widthPercentage: newWidth });
        } else {
          acc[acc.length - 1].rows = [...acc[acc.length - 1].rows, ...column.rows];
        }
        return acc;
      }, [] as WidgetsPanelColumn[]),
    };
  }
}

/**
 * Resolves the height of a layout row: the tallest stored cell height, or, for a cell without
 * one, the default height its widget's abilities declare (`layout.defaultSize`).
 *
 * @param row - The layout row.
 * @param widgets - The dashboard widgets.
 * @param registry - Registry that resolves plugin abilities.
 * @returns The row height in pixels, without the widget header.
 */
export function getRowHeight(
  row: WidgetsPanelRow,
  widgets: WidgetProps[],
  registry: WidgetMetadataLookup,
) {
  return row.cells.reduce((acc, cell) => {
    if ('height' in cell && cell.height !== undefined) {
      const height = typeof cell.height === 'string' ? parseInt(cell.height) : cell.height;
      return Math.max(acc, height);
    }
    const widget = widgets.find((widget) => widget.id === cell.widgetId);
    return widget ? Math.max(acc, abilitiesOf(widget, registry).layout.defaultSize.height) : acc;
  }, 0);
}

/**
 * Returns the maximum height a row may be resized to.
 *
 * @param row - The row to measure.
 * @returns The smallest `maxHeight` among the row's cells, or `MAX_ROW_HEIGHT` when no cell sets
 *   one.
 */
export function getRowMaxHeight(row: WidgetsPanelRow) {
  let maxHeight = Infinity;
  let someCellHasMaxHeight = false;

  row.cells.forEach((cell) => {
    if ('maxHeight' in cell && cell.maxHeight !== undefined) {
      maxHeight = Math.min(maxHeight, cell.maxHeight);
      someCellHasMaxHeight = true;
    }
  });

  return someCellHasMaxHeight ? maxHeight : MAX_ROW_HEIGHT;
}

/**
 * Returns the minimum height a row may be resized to.
 *
 * @param row - The row to measure.
 * @returns The largest `minHeight` among the row's cells, or `MIN_ROW_HEIGHT` when no cell sets
 *   one.
 */
export function getRowMinHeight(row: WidgetsPanelRow) {
  let minHeight = -Infinity;
  let someCellHasMinHeight = false;

  row.cells.forEach((cell) => {
    if ('minHeight' in cell && cell.minHeight !== undefined) {
      minHeight = Math.max(minHeight, cell.minHeight);
      someCellHasMinHeight = true;
    }
  });

  return someCellHasMinHeight ? minHeight : MIN_ROW_HEIGHT;
}

/**
 * Returns the minimum width of each cell of a row.
 *
 * @param row - The row to measure.
 * @returns Each cell's `minWidth`, or `MIN_COLUMN_WIDTH` for a cell that sets none, in cell order.
 */
export function getColumnMinWidths(row: WidgetsPanelRow) {
  return row.cells.map((cell) => {
    if ('minWidth' in cell && cell.minWidth !== undefined) {
      return cell.minWidth;
    }
    return MIN_COLUMN_WIDTH;
  });
}

/**
 * Returns the maximum width of each cell of a row.
 *
 * @param row - The row to measure.
 * @returns Each cell's `maxWidth`, or `MAX_COLUMN_WIDTH` for a cell that sets none, in cell order.
 */
export function getColumnMaxWidths(row: WidgetsPanelRow) {
  return row.cells.map((cell) => {
    if ('maxWidth' in cell && cell.maxWidth !== undefined) {
      return cell.maxWidth;
    }
    return MAX_COLUMN_WIDTH;
  });
}

const isValidWidthPercentage = (width: unknown) =>
  typeof width === 'number' && width > 0 && width <= 100;

/**
 * Checks that a widgets panel layout is well-formed: a `columns` array, every row with at least one
 * cell, every width in `(0, 100]`, and every cell referencing a known widget at most once. No columns
 * is valid: the translator gives `{ columns: [] }` for a dashboard saved without a layout.
 *
 * @param layout - The layout to check.
 * @param knownWidgetIds - Ids of the widgets the layout may reference.
 * @returns True when the layout is valid.
 */
export function isValidWidgetsPanelLayout(
  layout: WidgetsPanelLayout,
  knownWidgetIds: ReadonlySet<string>,
): boolean {
  if (!Array.isArray(layout?.columns)) return false;
  const seen = new Set<string>();
  return layout.columns.every(
    (column) =>
      isValidWidthPercentage(column.widthPercentage) &&
      Array.isArray(column.rows) &&
      column.rows.every(
        (row) =>
          Array.isArray(row.cells) &&
          row.cells.length > 0 &&
          row.cells.every((cell) => {
            if (!isValidWidthPercentage(cell.widthPercentage)) return false;
            if (!knownWidgetIds.has(cell.widgetId) || seen.has(cell.widgetId)) return false;
            seen.add(cell.widgetId);
            return true;
          }),
      ),
  );
}
