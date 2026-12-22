import {
  type Attribute,
  createAttribute,
  createDateDimension,
  type DataSource,
  type DataSourceField,
} from '@sisense/sdk-data';

import type { FormulaColumn } from '../types';

/**
 * A data source's field as one of the editor's columns: under its table, typed by its dimension type,
 * and keeping what decides its aggregations — an ID or a join key (`merged`) offers only All items
 * and Count unique, so it has to survive the conversion.
 *
 * @param field - The field, as the data source lists it.
 * @param dataSource - The data source it belongs to.
 * @returns The column, whose element is the field's attribute (a date dimension for a datetime field).
 */
export function columnFromField(
  field: DataSourceField,
  dataSource: DataSource,
): FormulaColumn & { element: Attribute } {
  const name = field.title || field.column;
  // The browser groups by table; without it every column lands in one group.
  const table = field.tableTitle || field.table;
  const config = {
    name: field.column,
    // The title is what the element's JAQL carries, and so what a saved formula's context keeps: a
    // token read back from it must show the name the column was picked under, not the source name.
    title: name,
    expression: field.id,
    dataSource,
    description: field.description ?? undefined,
    merged: field.merged,
    indexed: field.indexed,
  };
  if (field.dimtype === 'datetime') {
    return {
      name,
      table,
      type: 'datetime',
      merged: field.merged,
      element: createDateDimension(config),
    };
  }
  const isText = field.dimtype === 'text';
  return {
    name,
    table,
    type: isText ? 'text' : 'numeric',
    merged: field.merged,
    element: createAttribute({ ...config, type: isText ? 'text-attribute' : 'numeric-attribute' }),
  };
}
