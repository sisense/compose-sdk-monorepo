import { type PivotTableDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types';

import type { AbstractDataTreeNode, PivotTableCellPayload } from '../types';

export const createMockDataOptions = (): PivotTableDataOptionsInternal => ({
  rows: [
    { column: { name: 'Category', type: 'text-attribute' } },
    { column: { name: 'SubCategory', type: 'text-attribute' } },
  ],
  columns: [
    { column: { name: 'Year', type: 'text-attribute' } },
    { column: { name: 'Quarter', type: 'text-attribute' } },
  ],
  values: [{ column: { name: 'Sales' } }, { column: { name: 'Profit' } }],
});

export const createMockTreeNode = (
  value: string,
  content: string,
  level: number,
  metadataType: string,
  userType: string,
  index?: number,
  parent?: AbstractDataTreeNode,
): AbstractDataTreeNode => ({
  value,
  content,
  level,
  metadataType,
  userType,
  parent,
  ...(index !== undefined && { index }),
});

export const createMockCellPayload = (
  eventType: 'click' | 'contextmenu' = 'click',
): PivotTableCellPayload => {
  const rowParent = createMockTreeNode('Electronics', 'Electronics', 0, 'rows', 'data');
  const rowTreeNode = createMockTreeNode('Laptops', 'Laptops', 1, 'rows', 'data', 1, rowParent);

  const columnParent = createMockTreeNode('2023', '2023', 0, 'columns', 'data');
  const columnTreeNode = createMockTreeNode('Q1', 'Q1', 1, 'columns', 'data', 1, columnParent);

  const measureTreeNode = createMockTreeNode('Sales', '$50,000', 0, 'measures', 'measureBottom', 0);

  const dataNode = createMockTreeNode('50000', '$50,000', 0, 'values', 'data', 0);

  return {
    dataNode,
    rowTreeNode,
    columnTreeNode,
    measureTreeNode,
    isDataCell: true,
    event: new MouseEvent(eventType),
  };
};
