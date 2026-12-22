import type { DataSourceField } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import { columnFromField } from './data-source-columns';

const dataSource = { title: 'Sample ECommerce', type: 'elasticube' as const };
const field = (overrides: Partial<DataSourceField>): DataSourceField => ({
  id: '[Commerce.Revenue]',
  type: 'measure',
  dimtype: 'numeric',
  column: 'Revenue',
  table: 'Commerce',
  title: 'Revenue',
  tableTitle: 'Commerce',
  merged: false,
  indexed: false,
  ...overrides,
});

describe('columnFromField', () => {
  it('reads a numeric field as a numeric column of its table, on its own expression', () => {
    const column = columnFromField(field({}), dataSource);

    expect(column).toMatchObject({ name: 'Revenue', table: 'Commerce', type: 'numeric' });
    expect(column.element).toMatchObject({
      expression: '[Commerce.Revenue]',
      type: 'numeric-attribute',
    });
  });

  it('keeps a join key merged, so it offers only its own aggregations', () => {
    const column = columnFromField(
      field({ id: '[Commerce.Brand ID]', column: 'Brand ID', title: 'Brand ID', merged: true }),
      dataSource,
    );

    expect(column.merged).toBe(true);
  });

  it('reads a text field as text and a datetime field as a date dimension', () => {
    const text = columnFromField(
      field({ id: '[Brand.Brand]', dimtype: 'text', column: 'Brand', title: 'Brand' }),
      dataSource,
    );
    const date = columnFromField(
      field({ id: '[Commerce.Date]', dimtype: 'datetime', column: 'Date', title: 'Date' }),
      dataSource,
    );

    expect(text.type).toBe('text');
    expect(text.element.type).toBe('text-attribute');
    expect(date.type).toBe('datetime');
    expect(date.element.type).toBe('datedimension');
  });

  describe('a column whose display name differs from its source name', () => {
    const countryField = field({
      id: '[Customers.cust_country]',
      dimtype: 'text',
      column: 'cust_country',
      title: 'Country',
      table: 'Customers',
      tableTitle: 'Customers',
    });

    it('lists the column under its display name on its own expression', () => {
      const column = columnFromField(countryField, dataSource);

      expect(column.name).toBe('Country');
      expect(column.element.expression).toBe('[Customers.cust_country]');
    });

    it('gives the element the display name as its title, so a saved context keeps it', () => {
      const column = columnFromField(countryField, dataSource);

      expect(column.element.title).toBe('Country');
      expect((column.element.jaql(true) as { title: string }).title).toBe('Country');
    });
  });

  it('falls back to the column and table names when the field has no titles', () => {
    const column = columnFromField(field({ title: '', tableTitle: '' }), dataSource);

    expect(column).toMatchObject({ name: 'Revenue', table: 'Commerce' });
  });
});
