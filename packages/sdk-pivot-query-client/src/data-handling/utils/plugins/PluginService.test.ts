import { describe, expect, expectTypeOf, it, vi } from 'vitest';

import { createTestJaql, createTypedPanels } from '../../../__test-helpers__/testUtils.js';
import { PanelType } from '../../constants.js';
import type { PivotTreeNode } from '../../types.js';
import { PluginService } from './PluginService.js';
import type { CellItem, PluginConfig } from './types.js';

const jaql = createTestJaql(createTypedPanels(PanelType.ROWS, 1), undefined, [
  { ...createTypedPanels(PanelType.MEASURES, 2, 1)[0] },
]);

const createRow = (value: string, data: unknown[] = [10]): PivotTreeNode => ({
  value,
  content: value,
  jaqlIndex: 0,
  metadataType: PanelType.ROWS,
  level: 0,
  data,
});

/** Runs the scripts over one measure header and the given rows, and returns the rows. */
const applyTo = (rows: PivotTreeNode[], plugins: PluginConfig[], globalStyles?: object) => {
  const service = new PluginService(plugins, jaql, globalStyles as Record<string, string>);
  const header = {
    value: 'm',
    jaqlIndex: 1,
    index: 0,
    metadataType: PanelType.MEASURES,
  } as unknown as PivotTreeNode;
  service.applyToColumns([header]);
  service.applyToRows(rows);
  return { service, header, rows };
};

const valueCellOf = (row: PivotTreeNode) => (row.data as unknown as CellItem[])[0];

describe('PluginService', () => {
  it.each([
    [0, 0, 0, 0],
    [0, 0, 2, 2],
    [0, 1, 0, 0],
    [0, 1, 1, 2],
    [1, 0, 0, 1],
    [1, 0, 2, 2],
    [1, 1, 0, 1],
    [1, 2, 2, 3],
    [2, 0, 0, 1],
    [2, 2, 1, 2],
  ])(
    'starts the rows of a pivot with %i rows, %i values and %i columns at row %i',
    (rows, values, columns, expected) => {
      expect(PluginService.getRowStartFromForPage(rows, values, columns)).toBe(expected);
    },
  );

  it('calls a handler for the cells of its target only, with their metadata', () => {
    const handler = vi.fn();
    applyTo(
      [createRow('New'), createRow('Used')],
      [{ target: { type: ['member'], rows: [{ dim: '[rows-0]', members: ['Used'] }] }, handler }],
    );

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(
      expect.objectContaining({
        type: ['member'],
        rows: [{ title: 'rows-0', name: '[rows-0]', member: 'Used', index: 0 }],
      }),
      expect.objectContaining({ value: 'Used', contentType: 'text' }),
    );
  });

  it('draws what the handler writes to the cell', () => {
    const { rows } = applyTo(
      [createRow('New')],
      [
        {
          target: { type: ['value'] },
          handler: (_metadata, cell) => {
            // Scripts change the style in place.
            Object.assign(cell.style as object, { color: 'red' });
            cell.content = '<b>10</b>';
            cell.contentType = 'html';
          },
        },
      ],
    );

    expect(valueCellOf(rows[0])).toMatchObject({
      value: 10,
      content: '<b>10</b>',
      contentType: 'html',
      style: { color: 'red' },
    });
  });

  it('gives a handler the number a value cell holds, typed as such', () => {
    const toFixed: PluginConfig['handler'] = (_metadata, cell) => {
      if (typeof cell.value === 'number') {
        cell.content = cell.value.toFixed(2);
      }
    };

    const { rows } = applyTo([createRow('A')], [{ target: { type: ['value'] }, handler: toFixed }]);

    expect(valueCellOf(rows[0])).toMatchObject({ value: 10, content: '10.00' });
    expectTypeOf<CellItem['value']>().toEqualTypeOf<string | number | undefined>();
  });

  it('gives a handler the zero an object value cell holds', () => {
    const seen: unknown[] = [];
    const record: PluginConfig['handler'] = (_metadata, cell) => {
      seen.push(cell.value);
    };

    applyTo(
      [createRow('A', [{ value: 0, content: '0' }])],
      [{ target: { type: ['value'] }, handler: record }],
    );

    expect(seen).toEqual([0]);
  });

  it('runs the handlers in order, so a later one wins', () => {
    const paint = (color: string): PluginConfig => ({
      target: { type: ['value'] },
      handler: (_metadata, cell) => {
        cell.style = { ...cell.style, color };
      },
    });
    const { rows } = applyTo([createRow('New')], [paint('red'), paint('blue')]);

    expect(valueCellOf(rows[0]).style).toEqual({ color: 'blue' });
  });

  it('applies global styles to every cell but their borders, under the handlers', () => {
    const { header, rows } = applyTo(
      [createRow('New')],
      [
        {
          target: { type: ['value'] },
          handler: (_metadata, cell) => {
            cell.style = { ...cell.style, color: 'blue' };
          },
        },
      ],
      { color: 'red', fontSize: 20, borderWidth: 3, borderColor: 'green' },
    );
    const common = { fontSize: 20, borderColor: 'green' };

    expect(header.style).toEqual({ ...common, color: 'red' });
    expect(rows[0].style).toEqual({ ...common, color: 'red' });
    expect(valueCellOf(rows[0]).style).toEqual({ ...common, color: 'blue' });
  });

  it('keeps the metadata of every cell for the cell events', () => {
    const { service } = applyTo([createRow('New')], []);

    expect(service.metadataCache.get('1-1')).toMatchObject({
      type: ['value'],
      rowIndex: 1,
      colIndex: 1,
      cellData: { value: 10, content: 10 },
    });
  });
});
