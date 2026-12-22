import { describe, expect, it } from 'vitest';

import type { Metadata, Target } from './types.js';
import { validate } from './validator.js';

/** A value cell under row 1 (`[Category.Category]`), column 2 (`[Commerce.Condition]`), measure 3. */
const valueCell: Metadata = {
  type: ['value'],
  rowIndex: 4,
  colIndex: 2,
  index: 3,
  rows: [{ title: 'Category', name: '[Category.Category]', index: 1, member: 'Monitors' }],
  columns: [{ title: 'Condition', name: '[Commerce.Condition]', index: 2, member: 'New' }],
  measure: { title: 'Total Cost', dim: '[Commerce.Cost]', agg: 'sum', index: 3 },
};

const withRow = (row: Partial<NonNullable<Metadata['rows']>[number]>): Metadata => ({
  ...valueCell,
  rows: [{ ...valueCell.rows?.[0], ...row } as NonNullable<Metadata['rows']>[number]],
});

describe('validate', () => {
  it.each<[string, Target]>([
    ['an empty target', {}],
    ['its type', { type: ['value'] }],
    ['any of several types', { type: ['value', 'grandtotal'] }],
    ['an empty list of types', { type: [] }],
    ['an empty list of rows', { type: ['value'], rows: [] }],
    ['a row index', { rows: [{ index: [1] }] }],
    ['a row dimension', { rows: [{ dim: '[Category.Category]' }] }],
    ['a row member', { rows: [{ dim: '[Category.Category]', members: ['Monitors', 'GPS'] }] }],
    ['a row title', { rows: [{ title: ['Category'] }] }],
    ['a column member', { columns: [{ dim: '[Commerce.Condition]', members: ['New'] }] }],
    ['a measure index', { values: [{ index: [3] }] }],
    ['a measure dimension', { values: [{ dim: '[Commerce.Cost]' }] }],
    ['a measure aggregation', { values: [{ dim: '[Commerce.Cost]', agg: 'sum' }] }],
    ['a measure title', { values: [{ title: ['Total Cost'] }] }],
  ])('matches a cell by %s', (_name, target) => {
    expect(validate(target, valueCell)).toBe(true);
  });

  it.each<[string, Target]>([
    ['type', { type: ['member'] }],
    ['row index', { rows: [{ index: [2] }] }],
    ['row dimension', { rows: [{ dim: '[Commerce.Gender]' }] }],
    ['row member', { rows: [{ dim: '[Category.Category]', members: ['GPS'] }] }],
    ['row title', { rows: [{ title: ['Gender'] }] }],
    ['column member', { columns: [{ dim: '[Commerce.Condition]', members: ['Used'] }] }],
    ['measure index', { values: [{ index: [4] }] }],
    ['measure dimension', { values: [{ dim: '[Commerce.Revenue]' }] }],
    ['measure aggregation', { values: [{ dim: '[Commerce.Cost]', agg: 'avg' }] }],
    ['measure title', { values: [{ title: ['Revenue'] }] }],
  ])('does not match a cell with another %s', (_name, target) => {
    expect(validate(target, valueCell)).toBe(false);
  });

  it('matches only when every panel of the target does', () => {
    const rows = [{ dim: '[Category.Category]', members: ['Monitors'] }];

    expect(validate({ rows, columns: [{ title: ['Condition'] }] }, valueCell)).toBe(true);
    expect(validate({ rows, columns: [{ title: ['Gender'] }] }, valueCell)).toBe(false);
  });

  it('does not match a columns target on a cell outside the columns', () => {
    expect(validate({ columns: [] }, { ...valueCell, columns: [] })).toBe(false);
  });

  // Scripts written for Pivot 2.0 rely on its rule: an empty value in the cell restricts nothing.
  it.each([
    ['an empty string', ''],
    ['null', null],
    ['zero', 0],
  ])('matches a members target on a cell whose member is %s', (_name, member) => {
    const target: Target = { rows: [{ dim: '[Category.Category]', members: ['Monitors'] }] };

    expect(validate(target, withRow({ member: member as unknown as string }))).toBe(true);
  });

  it('does not match a members target on a cell without a member', () => {
    const target: Target = { rows: [{ dim: '[Category.Category]', members: ['Monitors'] }] };

    expect(validate(target, withRow({ member: undefined }))).toBe(false);
  });

  it('ignores an empty value in the target', () => {
    expect(validate({ values: [{ dim: '[Commerce.Cost]', agg: '' }] }, valueCell)).toBe(true);
  });

  it('leaves the target as the script wrote it', () => {
    const target: Target = {
      rows: [{ dim: '[Category.Category]', members: ['Monitors'] }],
      values: [{ dim: '[Commerce.Cost]' }],
    };

    validate(target, valueCell);

    expect(target).toEqual({
      rows: [{ dim: '[Category.Category]', members: ['Monitors'] }],
      values: [{ dim: '[Commerce.Cost]' }],
    });
  });

  // Follows from the same rule: the first field of a pivot has index 0, an empty value.
  it('matches any index target on a cell of the field with index 0', () => {
    expect(validate({ rows: [{ index: [1] }] }, withRow({ index: 0 }))).toBe(true);
  });
});
