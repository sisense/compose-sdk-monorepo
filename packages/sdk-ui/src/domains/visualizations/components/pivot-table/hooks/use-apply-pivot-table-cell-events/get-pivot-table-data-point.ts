import { type PivotTableDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types';
import {
  createFormatter,
  getDataPointMetadata,
} from '@/domains/visualizations/core/chart-options-processor/data-points';
import type { DataPointEntry, PivotTableDataPoint } from '@/types';

import type { PivotTableCellPayload } from './types';
import { getTreeNodeByLevel, isGrandTotalTreeNode, isSubTotalTreeNode, safeModulo } from './utils';

/**
 * Builds the data point passed to the pivot table's click and context-menu handlers.
 *
 * It classifies the clicked cell (a value cell, a row or column member header, a caption such as a
 * corner, total or measure header) and collects the row, column and value entries that identify
 * it: each entry carries the data option's metadata plus the raw and displayed value read from the
 * cell or its parent tree nodes. A subtotal keeps only the entries down to its own level, and a
 * grand total drops the entries of the tree it totals.
 *
 * @param cellPayload - The clicked cell, its row, column and measure tree nodes, and the event.
 * @param dataOptions - The internal pivot data options, used to map tree levels to data options.
 * @returns The pivot table data point.
 * @throws Error when a value cell has row data options but no row tree node.
 */
export const getPivotTableDataPoint = (
  cellPayload: PivotTableCellPayload,
  dataOptions: PivotTableDataOptionsInternal,
): PivotTableDataPoint => {
  const isDataValueCell = cellPayload.isDataCell;
  const isDataRowCell =
    cellPayload.dataNode.metadataType === 'rows' &&
    cellPayload.dataNode.userType !== 'corner' &&
    cellPayload.dataNode.userType !== 'subTotal' &&
    cellPayload.dataNode.userType !== 'grandTotal';
  const isDataColumnCell =
    cellPayload.dataNode.metadataType === 'columns' &&
    cellPayload.dataNode.userType !== 'subTotal' &&
    cellPayload.dataNode.userType !== 'grandTotal';
  const isCaptionRowCell =
    cellPayload.dataNode.metadataType === 'rows' &&
    (cellPayload.dataNode.userType === 'corner' ||
      cellPayload.dataNode.userType === 'subTotal' ||
      cellPayload.dataNode.userType === 'grandTotal');
  const isCaptionColumnCell =
    cellPayload.dataNode.metadataType === 'columns' &&
    (cellPayload.dataNode.userType === 'subTotal' ||
      cellPayload.dataNode.userType === 'grandTotal');
  const isCaptionValueCell =
    cellPayload.dataNode.metadataType === 'measures' &&
    (cellPayload.dataNode.userType === 'measureBottom' ||
      cellPayload.dataNode.userType === 'measureTop');
  const isSubTotalRowCell =
    (cellPayload.rowTreeNode && isSubTotalTreeNode(cellPayload.rowTreeNode, 'rows')) ||
    isSubTotalTreeNode(cellPayload.dataNode, 'rows');
  const isGrandTotalRowCell =
    (!!cellPayload.rowTreeNode && isGrandTotalTreeNode(cellPayload.rowTreeNode, 'rows')) ||
    isGrandTotalTreeNode(cellPayload.dataNode, 'rows');
  const isSubTotalColumnCell =
    (!!cellPayload.columnTreeNode && isSubTotalTreeNode(cellPayload.columnTreeNode, 'columns')) ||
    isSubTotalTreeNode(cellPayload.dataNode, 'columns');
  const isGrandTotalColumnCell =
    (!!cellPayload.columnTreeNode && isGrandTotalTreeNode(cellPayload.columnTreeNode, 'columns')) ||
    isGrandTotalTreeNode(cellPayload.dataNode, 'columns');

  let rowsEntries: DataPointEntry[] | undefined;
  let columnsEntries: DataPointEntry[] | undefined;
  let valuesEntries: DataPointEntry[] | undefined;

  if (isDataValueCell) {
    let availableRowsDataOptions = dataOptions.rows;

    if (isSubTotalRowCell) {
      const { rowTreeNode } = cellPayload;

      if (!rowTreeNode) {
        throw new Error('Row tree node is required for subtotal row cell');
      }

      availableRowsDataOptions = dataOptions.rows?.filter(
        (_item, index) => index <= rowTreeNode.level,
      );
    }
    if (isGrandTotalRowCell) {
      availableRowsDataOptions = undefined;
    }

    rowsEntries = availableRowsDataOptions?.map((item, index) => {
      const { rowTreeNode } = cellPayload;

      if (!rowTreeNode) {
        throw new Error('rowTreeNode is unexpectedly undefined');
      }

      const rowNode = getTreeNodeByLevel(rowTreeNode, index);
      const value = rowNode.value;
      const displayValue = rowNode.content ?? createFormatter(item)(value);

      return {
        ...getDataPointMetadata(item, { dataOptionName: 'rows', dataOptionIndex: index }),
        value,
        displayValue,
      };
    });

    let availableColumnDataOptions = dataOptions.columns;

    if (isSubTotalColumnCell) {
      const { columnTreeNode } = cellPayload;

      availableColumnDataOptions = dataOptions.columns?.filter((_item, index) => {
        if (!columnTreeNode) {
          throw new Error('Column tree node is required for subtotal column cell');
        }

        return index <= columnTreeNode.level;
      });
    }
    if (isGrandTotalColumnCell) {
      availableColumnDataOptions = undefined;
    }

    columnsEntries = availableColumnDataOptions?.map((item, index) => {
      const { columnTreeNode } = cellPayload;

      if (!columnTreeNode) {
        throw new Error('columnTreeNode is unexpectedly undefined');
      }

      const level = dataOptions.values?.length === 1 ? index + 1 : index;
      const columnNode = getTreeNodeByLevel(columnTreeNode, level);
      const value = columnNode.value;
      const displayValue = columnNode.content;

      return {
        ...getDataPointMetadata(item, { dataOptionName: 'columns', dataOptionIndex: index }),
        value,
        displayValue,
      };
    });

    const valueIndex = isGrandTotalColumnCell
      ? safeModulo(cellPayload.columnTreeNode?.index, dataOptions.values?.length)
      : safeModulo(cellPayload.measureTreeNode?.index, dataOptions.values?.length);
    const valueDataOption = dataOptions.values?.[valueIndex];

    if (valueDataOption) {
      valuesEntries = [
        {
          ...getDataPointMetadata(valueDataOption, {
            dataOptionName: 'values',
            dataOptionIndex: valueIndex,
          }),
          value: cellPayload.dataNode.value,
          displayValue: cellPayload.dataNode.content,
        },
      ];
    }
  }

  if (isDataRowCell) {
    rowsEntries = dataOptions.rows
      ?.filter((_item, index) => index <= cellPayload.dataNode.level)
      .map((item, index) => {
        const rowNode = getTreeNodeByLevel(cellPayload.dataNode, index);
        const value = rowNode.value;
        const displayValue = rowNode.content;

        return {
          ...getDataPointMetadata(item, { dataOptionName: 'rows', dataOptionIndex: index }),
          value,
          displayValue,
        };
      });
  }

  if (isDataColumnCell) {
    const baseLevel =
      dataOptions.values?.length === 1
        ? cellPayload.dataNode.level - 1
        : cellPayload.dataNode.level;
    columnsEntries = dataOptions.columns
      ?.filter((_item, index) => index <= baseLevel)
      .map((item, index) => {
        const level = dataOptions.values?.length === 1 ? index + 1 : index;
        const columnNode = getTreeNodeByLevel(cellPayload.dataNode, level);
        const value = columnNode.value;
        const displayValue = columnNode.content;

        return {
          ...getDataPointMetadata(item, { dataOptionName: 'columns', dataOptionIndex: index }),
          value,
          displayValue,
        };
      });
  }

  if (isCaptionRowCell && !isGrandTotalRowCell) {
    const rowDataNode = cellPayload.dataNode;
    const dataOptionIndex = isSubTotalRowCell ? rowDataNode.level : rowDataNode.index;
    const rowDataOption =
      dataOptionIndex === undefined ? undefined : dataOptions.rows?.[dataOptionIndex];
    if (!rowDataOption) {
      throw new Error(`Rows data option at index ${dataOptionIndex} is missing`);
    }
    rowsEntries = [
      {
        ...getDataPointMetadata(rowDataOption, {
          dataOptionName: 'rows',
          dataOptionIndex: dataOptionIndex,
        }),
        value: rowDataNode.value,
        displayValue: rowDataNode.content,
      },
    ];
  }

  if (isCaptionColumnCell && !isGrandTotalColumnCell) {
    const columnDataNode = cellPayload.dataNode;
    const dataOptionIndex = columnDataNode.level;
    const columnDataOption = dataOptions.columns?.[dataOptionIndex];
    if (!columnDataOption) {
      throw new Error(`Columns data option at index ${dataOptionIndex} is missing`);
    }
    columnsEntries = [
      {
        ...getDataPointMetadata(columnDataOption, {
          dataOptionName: 'columns',
          dataOptionIndex: dataOptionIndex,
        }),
        value: columnDataNode.value,
        displayValue: columnDataNode.content,
      },
    ];
  }

  if (isCaptionValueCell) {
    const columnDataNode = cellPayload.dataNode;
    const index = safeModulo(columnDataNode.index, dataOptions.values?.length);
    const valueDataOption = dataOptions.values?.[index];
    if (!valueDataOption) {
      throw new Error(`Values data option at index ${index} is missing`);
    }
    valuesEntries = [
      {
        ...getDataPointMetadata(valueDataOption, {
          dataOptionName: 'values',
          dataOptionIndex: index,
        }),
        value: columnDataNode.value,
        displayValue: columnDataNode.content,
      },
    ];

    const { parent } = columnDataNode;
    if (parent) {
      columnsEntries = dataOptions.columns?.map((item, index) => {
        const columnNode = getTreeNodeByLevel(parent, index);
        const value = columnNode.value;
        const displayValue = columnNode.content;

        return {
          ...getDataPointMetadata(item, { dataOptionName: 'columns', dataOptionIndex: index }),
          value,
          displayValue,
        };
      });
    }
  }

  return {
    isDataCell: isDataValueCell || isDataRowCell || isDataColumnCell,
    isCaptionCell: isCaptionRowCell || isCaptionColumnCell || isCaptionValueCell,
    isTotalCell:
      isSubTotalRowCell || isSubTotalColumnCell || isGrandTotalRowCell || isGrandTotalColumnCell,
    entries: {
      rows: rowsEntries ?? [],
      columns: columnsEntries ?? [],
      values: valuesEntries ?? [],
    },
  };
};
