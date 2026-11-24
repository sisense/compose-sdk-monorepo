/** @vitest-environment jsdom */
/// <reference types="vitest/jsdom" />
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { server } from '@/__mocks__/msw';

import {
  CELL_BORDERS_WIDTH,
  CELL_CONTENT_HORIZONTAL_PADDING,
  HEADER_PADDING,
  HEADER_TYPE_ICON_SPACING,
} from '../styles/style-constants.js';
import { calcColumnWidths } from './calc-column-widths.js';

describe('calcColumnWidths', () => {
  const dataTable = {
    columns: [{ name: 'Short', type: 'string', index: 0, direction: 0 }],
    rows: [[{ displayValue: 'A' }]],
  };

  it('clamps content-based widths to the default min/max bounds', () => {
    const widths = calcColumnWidths(dataTable, false, [{ isHtml: false }]);
    expect(widths[0]).toBeGreaterThanOrEqual(120);
    expect(widths[0]).toBeLessThanOrEqual(350);
  });

  it('respects custom min/max bounds when provided', () => {
    const widths = calcColumnWidths(dataTable, false, [{ isHtml: false }], {
      minWidth: 80,
      maxWidth: 200,
    });
    expect(widths[0]).toBeGreaterThanOrEqual(80);
    expect(widths[0]).toBeLessThanOrEqual(200);
  });

  const longContentDataTable = {
    columns: [{ name: 'Short', type: 'string', index: 0, direction: 0 }],
    rows: [[{ displayValue: 'x'.repeat(400) }]],
  };

  it('clamps content-based widths to the default max bound for long content', () => {
    const widths = calcColumnWidths(longContentDataTable, false, [{ isHtml: false }]);
    expect(widths[0]).toBe(350);
  });

  it('clamps content-based widths to a custom max bound for long content', () => {
    const widths = calcColumnWidths(longContentDataTable, false, [{ isHtml: false }], {
      minWidth: 80,
      maxWidth: 200,
    });
    expect(widths[0]).toBe(200);
  });

  it('normalizes a misconfigured bounds pair so the effective max is never below the effective min', () => {
    const widths = calcColumnWidths(dataTable, false, [{ isHtml: false }], {
      minWidth: 200,
      maxWidth: 80,
    });
    expect(widths[0]).toBe(80);
  });

  const singleCellTable = (displayValue: string) => ({
    columns: [{ name: 'C', type: 'string', index: 0, direction: 0 }],
    rows: [[{ displayValue }]],
  });
  const unclamped = { minWidth: 0, maxWidth: 100_000 };

  it('measures isHtml cells by their text content', () => {
    const [htmlWidth] = calcColumnWidths(
      singleCellTable('<b>Hello</b> <span>wor<i>ld</i></span> &amp; more'),
      false,
      [{ isHtml: true }],
      unclamped,
    );
    const [textWidth] = calcColumnWidths(
      singleCellTable('Hello world & more'),
      false,
      [{ isHtml: false }],
      unclamped,
    );
    expect(htmlWidth).toBe(textWidth);
  });

  it('does not load resources referenced by isHtml cell markup', async () => {
    let imageRequested = false;
    server.use(
      http.get('*/xss-probe.png', () => {
        imageRequested = true;
        return new HttpResponse(null, { status: 404 });
      }),
    );

    calcColumnWidths(singleCellTable('<img src="xss-probe.png" onerror="alert(1)">'), false, [
      { isHtml: true },
    ]);
    // A live <img> requests its src asynchronously; give it time to do so.
    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(imageRequested).toBe(false);
  });

  it('does not run inline handlers from isHtml cell markup', async () => {
    // Inline handlers run in jsdom's own window, not in the test's global.
    const alertSpy = vi.spyOn(jsdom.window, 'alert').mockImplementation(() => {});

    calcColumnWidths(
      singleCellTable(
        '<details open ontoggle="alert(1)">x</details><img src="data:image/png;base64,AAAA" onerror="alert(2)">',
      ),
      false,
      [{ isHtml: true }],
    );
    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(alertSpy).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  describe('content width', () => {
    // The canvas mock measures one pixel per character.
    const table = (header: string, value: string) => ({
      columns: [{ name: header, type: 'string', index: 0, direction: 0 }],
      rows: [[{ displayValue: value }]],
    });

    it('reserves the cell padding and borders around the widest value', () => {
      const [width] = calcColumnWidths(table('h', 'v'.repeat(200)), false, [{ isHtml: false }]);

      expect(width).toBe(200 + CELL_CONTENT_HORIZONTAL_PADDING + CELL_BORDERS_WIDTH);
    });

    it('reserves the header padding, borders and field type icon around the title', () => {
      const [width] = calcColumnWidths(table('h'.repeat(200), 'v'), true, [{ isHtml: false }]);

      expect(width).toBe(200 + HEADER_PADDING + CELL_BORDERS_WIDTH + HEADER_TYPE_ICON_SPACING);
    });
  });
});
