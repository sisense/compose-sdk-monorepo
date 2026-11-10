import type { CascadingFilterDto, FilterDto } from '@/infra/api/types/dashboard-dto';

export type Jaql = FilterDto['jaql'];
export type FilterClause = Record<string, unknown>;
type Flags = { locked?: boolean; disabled?: boolean };

export const datasource = { title: 'Sample ECommerce', id: 'localhost_Sample ECommerce' };

export const textJaql = (filter: FilterClause, extra: Partial<Jaql> = {}): Jaql => ({
  dim: '[Category.Category]',
  table: 'Category',
  column: 'Category',
  datatype: 'text',
  title: 'Category',
  datasource,
  filter,
  ...extra,
});

export const numericJaql = (filter: FilterClause, extra: Partial<Jaql> = {}): Jaql => ({
  dim: '[Commerce.Revenue]',
  table: 'Commerce',
  column: 'Revenue',
  datatype: 'numeric',
  title: 'Revenue',
  datasource,
  filter,
  ...extra,
});

export const dateJaql = (filter: FilterClause, extra: Partial<Jaql> = {}): Jaql => ({
  dim: '[Commerce.Date (Calendar)]',
  table: 'Commerce',
  column: 'Date',
  datatype: 'datetime',
  title: 'Date',
  level: 'years',
  datasource,
  filter,
  ...extra,
});

export const regular = (jaql: Jaql, flags: Flags = {}): FilterDto => ({
  instanceid: 'filter-1',
  locked: false,
  disabled: false,
  ...flags,
  jaql,
});

export const cascading = (levels: Jaql[], flags: Flags = {}): CascadingFilterDto => ({
  isCascading: true,
  instanceid: 'group-1',
  locked: false,
  disabled: false,
  ...flags,
  levels,
});
