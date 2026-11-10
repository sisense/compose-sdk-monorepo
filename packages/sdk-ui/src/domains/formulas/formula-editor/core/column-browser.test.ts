import { describe, expect, it } from 'vitest';

import type { FormulaColumn } from '../types';
import { placeRowMenu } from './anchor-position';
import { buildColumnGroups, isGroupOpen } from './column-browser';

const col = (
  name: string,
  table: string,
  type: FormulaColumn['type'] = 'numeric',
): FormulaColumn => ({ name, table, type, element: {} as FormulaColumn['element'] });

const columns = [
  col('Country', 'Commerce', 'text'),
  col('Country ID', 'Commerce'),
  col('Revenue', 'Commerce'),
  col('Brand', 'Brand', 'text'),
  col('Category ID', 'Category'),
];

describe('buildColumnGroups', () => {
  it('groups by table, keeping every column when there is no query', () => {
    const groups = buildColumnGroups(columns, '');

    expect(groups.map((g) => [g.table, g.columns.length])).toEqual([
      ['Commerce', 3],
      ['Brand', 1],
      ['Category', 1],
    ]);
  });

  it('falls back to a single group for columns with no table', () => {
    const groups = buildColumnGroups([{ ...col('X', ''), table: undefined }], '');

    expect(groups[0].table).toBe('Columns');
  });

  it('keeps only matching columns, and drops groups with no hit', () => {
    const groups = buildColumnGroups(columns, 'coun');

    expect(groups.map((g) => g.table)).toEqual(['Commerce']);
    expect(groups[0].columns.map((c) => c.column.name)).toEqual(['Country', 'Country ID']);
  });

  it('reports matches of total, so the group can say "2 of 3"', () => {
    const [commerce] = buildColumnGroups(columns, 'coun');

    expect({ shown: commerce.columns.length, total: commerce.total }).toEqual({
      shown: 2,
      total: 3,
    });
  });

  it('keeps ALL columns when the TABLE name matches — searching a table browses it', () => {
    const groups = buildColumnGroups(columns, 'commerce');

    expect(groups[0].tableMatched).toBe(true);
    expect(groups[0].columns).toHaveLength(3);
  });

  it('reports the matched run so it can be highlighted', () => {
    const [commerce] = buildColumnGroups(columns, 'try');

    expect(commerce.columns[0]).toMatchObject({ match: { from: 4, to: 7 } });
  });

  it('matches case-insensitively', () => {
    expect(buildColumnGroups(columns, 'REVEN')[0].columns[0].column.name).toBe('Revenue');
  });

  it('returns nothing when the query matches neither columns nor tables', () => {
    expect(buildColumnGroups(columns, 'zzz')).toEqual([]);
  });
});

describe('isGroupOpen', () => {
  it('respects the user collapse when no query is live', () => {
    expect(isGroupOpen('Commerce', '', new Set(['Commerce']))).toBe(false);
    expect(isGroupOpen('Brand', '', new Set(['Commerce']))).toBe(true);
  });

  it('expands even a collapsed group while searching — a hidden hit is useless', () => {
    expect(isGroupOpen('Commerce', 'coun', new Set(['Commerce']))).toBe(true);
  });
});

describe('placeRowMenu', () => {
  // The button at the right end of a row, in a rail on the left of a wide screen.
  const button = { top: 300, bottom: 324, left: 260, right: 284 };
  const size = { width: 214, height: 277 };
  const viewport = { width: 1600, height: 900 };

  it('hangs below the button, right-aligned to it', () => {
    expect(placeRowMenu(button, size, viewport)).toEqual({ top: 326, left: 284 - 214 });
  });

  it('flips above the button when there is no room below', () => {
    const low = { ...button, top: 800, bottom: 824 };

    expect(placeRowMenu(low, size, viewport).top).toBe(800 - 2 - 277);
  });

  it('never leaves the viewport on either axis', () => {
    const atEdge = { top: 10, bottom: 34, left: 8, right: 32 };
    const { top, left } = placeRowMenu(atEdge, size, { width: 300, height: 200 });

    expect(left).toBeGreaterThanOrEqual(15);
    expect(top).toBeGreaterThanOrEqual(15);
  });
});
