import { type JaqlPanel, type JaqlRequest, UserType } from '@sisense/sdk-pivot-query-client';
import { type PivotTreeNode } from '@sisense/sdk-pivot-ui';

import type { StyledColumn } from '@/domains/visualizations/core/chart-data-options/types.js';
import { type PivotTableDataOptions } from '@/domains/visualizations/core/chart-data-options/types.js';

import { createHeaderCellValueFormatter } from './header-cell-value-formatter.js';

const dateFormatterMock = vi.fn().mockReturnValue('formatted date');
const jaqlMock = {} as JaqlRequest;

describe('createHeaderCellValueFormatter', () => {
  beforeEach(() => {
    dateFormatterMock.mockClear();
  });

  it('should format header cell numeric value by format from dataOptions', () => {
    const dataOptions = {
      rows: [
        {
          numberFormatConfig: {
            name: 'Percent',
            decimalScale: 0,
          },
          column: {
            type: 'numeric',
          },
        },
      ],
    } as PivotTableDataOptions;
    const cell = {
      value: 123.456,
      content: null,
    } as unknown as PivotTreeNode;
    const jaqlPanelItem = {
      jaql: {
        datatype: 'numeric',
      },
      field: {
        index: 0,
      },
    } as JaqlPanel;
    const formatter = createHeaderCellValueFormatter(dataOptions, dateFormatterMock);

    formatter(cell, jaqlPanelItem, jaqlMock);

    expect(cell.content).toBe('12,346%');
  });

  it('should format header cell date value by format from dataOptions', () => {
    const dataOptions = {
      rows: [
        {
          dateFormat: 'YYYY',
          column: {
            type: 'datetime',
          },
        },
      ],
    } as PivotTableDataOptions;
    const cell = {
      value: '2024-03-27T15:21:30.117Z',
      content: null,
    } as unknown as PivotTreeNode;
    const jaqlPanelItem = {
      jaql: {
        datatype: 'datetime',
      },
      field: {
        index: 0,
      },
    } as JaqlPanel;
    const formatter = createHeaderCellValueFormatter(dataOptions, dateFormatterMock);

    formatter(cell, jaqlPanelItem, jaqlMock);

    expect(cell.content).toBe('formatted date');

    const [dateValue, format] = dateFormatterMock.mock.calls[0];
    expect(dateValue.toISOString()).toBe(cell.value);
    expect(format).toBe((dataOptions.rows?.[0] as StyledColumn).dateFormat);
  });

  describe('a datetime calculated dimension, which the engine sends as day-first text', () => {
    const dataOptions = {
      rows: [{ dateFormat: 'yyyy', column: { type: 'datelevel' } }],
    } as PivotTableDataOptions;
    const panelItem = (type?: string, level: string | null = 'years') =>
      ({
        jaql: { type, datatype: 'datetime', level: level ?? undefined },
        field: { index: 0 },
      } as JaqlPanel);

    it('parses the text day first and formats it with the mask', () => {
      const cell = { value: '21/7/2011 15:00:00 PM', content: null } as unknown as PivotTreeNode;
      const formatter = createHeaderCellValueFormatter(dataOptions, dateFormatterMock);

      formatter(cell, panelItem('calculated_dimension'), jaqlMock);

      expect(cell.content).toBe('formatted date');
      const [date, format] = dateFormatterMock.mock.calls[0];
      expect(date.toISOString()).toBe('2011-07-21T15:00:00.000Z');
      expect(format).toBe('yyyy');
    });

    it('parses the text for a calculated dimension stored at a time level', () => {
      const cell = { value: '15/7/2011 03:00:00 AM', content: null } as unknown as PivotTreeNode;
      const formatter = createHeaderCellValueFormatter(dataOptions, dateFormatterMock);
      // Hours and minutes are stored as `dateTimeLevel` plus a bucket, with no `level`
      const noLevelItem = panelItem('calculated_dimension', null);
      const timeLevelItem = {
        ...noLevelItem,
        jaql: { ...noLevelItem.jaql, dateTimeLevel: 'minutes', bucket: '60' },
      } as JaqlPanel;

      formatter(cell, timeLevelItem, jaqlMock);

      expect(dateFormatterMock.mock.calls[0][0].toISOString()).toBe('2011-07-15T03:00:00.000Z');
    });

    it('leaves the text alone for a calculated dimension with no stored level', () => {
      const cell = { value: '1/1/2012 00:46:00 AM', content: null } as unknown as PivotTreeNode;
      const formatter = createHeaderCellValueFormatter(dataOptions, dateFormatterMock);

      formatter(cell, panelItem('calculated_dimension', null), jaqlMock);

      expect(cell.content).toBe('1/1/2012 00:46:00 AM');
      expect(dateFormatterMock).not.toHaveBeenCalled();
    });

    it('leaves the same text alone for an item that is not a calculated dimension', () => {
      const cell = { value: '21/7/2011 15:00:00 PM', content: null } as unknown as PivotTreeNode;
      const formatter = createHeaderCellValueFormatter(dataOptions, dateFormatterMock);

      formatter(cell, panelItem(), jaqlMock);

      expect(cell.content).toBe('21/7/2011 15:00:00 PM');
      expect(dateFormatterMock).not.toHaveBeenCalled();
    });
  });

  it("shouldn't format measures header cell value", () => {
    const dataOptions = {
      rows: [{ type: 'numeric' }],
    } as PivotTableDataOptions;
    const cell = {
      value: 123.456,
      content: null,
    } as unknown as PivotTreeNode;
    const jaqlPanelItem = {
      jaql: {
        datatype: 'numeric',
      },
      field: {
        index: 0,
      },
      panel: 'measures', // indicates that cell is measures header
    } as JaqlPanel;
    const formatter = createHeaderCellValueFormatter(dataOptions, dateFormatterMock);

    formatter(cell, jaqlPanelItem, jaqlMock);

    expect(cell.content).toBe(cell.value);
  });

  it("shouldn't format corner header cell value", () => {
    const dataOptions = {
      rows: [{ type: 'numeric' }],
    } as PivotTableDataOptions;
    const cell = {
      value: 123.456,
      content: null,
      userType: UserType.CORNER, // indicates that cell is "corner" type
    } as unknown as PivotTreeNode;
    const jaqlPanelItem = {
      jaql: {
        datatype: 'numeric',
      },
      field: {
        index: 0,
      },
    } as JaqlPanel;
    const formatter = createHeaderCellValueFormatter(dataOptions, dateFormatterMock);

    formatter(cell, jaqlPanelItem, jaqlMock);

    expect(cell.content).toBe(cell.value);
  });

  it('should format empty header cell value as N\\A', () => {
    const dataOptions = {
      rows: [{ type: 'text' }],
    } as PivotTableDataOptions;
    const cell = {
      value: '',
      content: null,
    } as unknown as PivotTreeNode;
    const jaqlPanelItem = {
      jaql: {
        datatype: 'text',
      },
      field: {
        index: 0,
      },
    } as JaqlPanel;
    const formatter = createHeaderCellValueFormatter(dataOptions, dateFormatterMock);

    formatter(cell, jaqlPanelItem, jaqlMock);

    expect(cell.content).toBe('N\\A');
  });

  it('should not format header cell numeric value when defaultNumberFormattingEnabled is false and no explicit config', () => {
    const dataOptions = {
      rows: [{ column: { type: 'numeric' } }],
    } as PivotTableDataOptions;
    const cell = {
      value: 123.456,
      content: null,
    } as unknown as PivotTreeNode;
    const jaqlPanelItem = {
      jaql: { datatype: 'numeric' },
      field: { index: 0 },
    } as JaqlPanel;
    const formatter = createHeaderCellValueFormatter(dataOptions, dateFormatterMock, false);

    formatter(cell, jaqlPanelItem, jaqlMock);

    expect(cell.content).toBe('123.456');
  });

  it('should still format header cell numeric value with explicit config when defaultNumberFormattingEnabled is false', () => {
    const dataOptions = {
      rows: [
        {
          numberFormatConfig: { name: 'Percent', decimalScale: 0 },
          column: { type: 'numeric' },
        },
      ],
    } as PivotTableDataOptions;
    const cell = {
      value: 123.456,
      content: null,
    } as unknown as PivotTreeNode;
    const jaqlPanelItem = {
      jaql: { datatype: 'numeric' },
      field: { index: 0 },
    } as JaqlPanel;
    const formatter = createHeaderCellValueFormatter(dataOptions, dateFormatterMock, false);

    formatter(cell, jaqlPanelItem, jaqlMock);

    expect(cell.content).toBe('12,346%');
  });

  it('should format datetime cell with invalid date as original value', () => {
    const dataOptions = {
      rows: [
        {
          dateFormat: 'YYYY',
          column: {
            type: 'datetime',
          },
        },
      ],
    } as PivotTableDataOptions;
    const cell = {
      value: 'Some non-date string',
      content: null,
    } as unknown as PivotTreeNode;
    const jaqlPanelItem = {
      jaql: {
        datatype: 'datetime',
      },
      field: {
        index: 0,
      },
    } as JaqlPanel;
    const formatter = createHeaderCellValueFormatter(dataOptions, dateFormatterMock);

    formatter(cell, jaqlPanelItem, jaqlMock);

    expect(cell.content).toBe('Some non-date string');
  });
});
