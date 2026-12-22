import type { Metadata } from '@sisense/sdk-pivot-query-client';

/**
 * The fields a pivot tree node (a header or data cell) exposes to the cell event handlers. Each
 * node links to its `parent`, one level up in the row or column tree. As in the pivot client's
 * tree nodes, `metadataType` (`rows`, `columns`, `measures`, `values`) and `userType` (such as
 * `corner`, `subTotal`, `grandTotal`, `measureTop`, `measureBottom` or `data`) are plain strings
 * that may be missing.
 */
type AbstractDataTreeNode = {
  value: string;
  content: string;
  level: number;
  metadataType?: string;
  userType?: string;
  parent: AbstractDataTreeNode | undefined;
};

/** A measure header node or a value cell node. `index` is the position of its measure. */
export type ValueDataNode = AbstractDataTreeNode & {
  index?: number;
};

/** A node of the row header tree. `index` is the position of its row data option. */
export type RowDataNode = AbstractDataTreeNode & {
  index?: number;
};

/** A node of the column header tree. `index` is the position of its column or measure. */
export type ColumnDataNode = AbstractDataTreeNode & {
  index?: number;
};

/**
 * What the pivot renderer reports when a cell is clicked or right-clicked: the cell's node, the
 * row, column and measure tree nodes it sits under (set for data cells), whether it is a data
 * (value) cell, the metadata cell scripts get, and the mouse event.
 */
export type PivotTableCellPayload = {
  dataNode: ValueDataNode | RowDataNode | ColumnDataNode;
  rowTreeNode?: RowDataNode;
  columnTreeNode?: ColumnDataNode;
  measureTreeNode?: ValueDataNode;
  isDataCell: boolean;
  cellMetadata?: Metadata;
  event: MouseEvent;
};

export type { AbstractDataTreeNode };
