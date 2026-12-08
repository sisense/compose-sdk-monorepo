/**
 * The fields a pivot tree node (a header or data cell) exposes to the cell event handlers. Each
 * node links to its `parent`, one level up in the row or column tree.
 */
type AbstractDataTreeNode = {
  value: string;
  content: string;
  level: number;
  metadataType: string;
  userType: string;
  parent: AbstractDataTreeNode | undefined;
};

/** A measure header node: a measure title above or below the column members. */
export type ValueDataNode = AbstractDataTreeNode & {
  index: number;
  metadataType: 'measures';
  userType: 'measureBottom' | 'measureTop';
};

/** A node of the row header tree. */
export type RowDataNode = AbstractDataTreeNode & {
  index: number;
  metadataType: 'rows';
  userType: 'corner' | 'subTotal' | 'grandTotal';
};

/** A node of the column header tree. */
export type ColumnDataNode = AbstractDataTreeNode & {
  index: number;
  metadataType: 'columns';
  userType: 'subTotal' | 'grandTotal';
};

/**
 * What the pivot renderer reports when a cell is clicked or right-clicked: the cell's node, the
 * row, column and measure tree nodes it sits under (set for data cells), whether it is a data
 * (value) cell, and the mouse event.
 */
export type PivotTableCellPayload = {
  dataNode: ValueDataNode | RowDataNode | ColumnDataNode;
  rowTreeNode?: RowDataNode;
  columnTreeNode?: ColumnDataNode;
  measureTreeNode?: ValueDataNode;
  isDataCell: boolean;
  event: MouseEvent;
};

export type { AbstractDataTreeNode };
