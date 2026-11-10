/**
 * Not an assertion test: renders the Columns browser with the design's own model and writes the
 * markup to disk so the result can be LOOKED at. Type-checks and unit tests say nothing about
 * whether a visual component is right. The one check, made after the page is written, is that every
 * menu it shows actually opened.
 */
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import type { FormulaColumn } from '../types';
import { ColumnsList } from './catalog-content';

const OUT = process.env.CSDK_VISUAL_OUT;

/** The Sample ECommerce model exactly as the design's ColumnsBrowser uses it. */
const MODEL: [string, [string, FormulaColumn['type']][]][] = [
  [
    'Brand',
    [
      ['Brand', 'text'],
      ['Brand ID', 'numeric'],
    ],
  ],
  [
    'Category',
    [
      ['Category', 'text'],
      ['Category ID', 'numeric'],
    ],
  ],
  [
    'Commerce',
    [
      ['Age Range', 'text'],
      ['Brand ID', 'numeric'],
      ['Category ID', 'numeric'],
      ['Condition', 'text'],
      ['Cost', 'numeric'],
      ['Country ID', 'numeric'],
      ['Date', 'datetime'],
      ['Quantity', 'numeric'],
      ['Revenue', 'numeric'],
    ],
  ],
  [
    'Country',
    [
      ['Country', 'text'],
      ['Country ID', 'numeric'],
    ],
  ],
];

const columns: FormulaColumn[] = MODEL.flatMap(([table, cols]) =>
  cols.map(([name, type]) => ({ name, table, type, element: {} as FormulaColumn['element'] })),
);

const shell = (title: string, inner: string, width = 300) => `
  <section style="display:flex;flex-direction:column;gap:6px">
    <div style="font:600 11.5px 'DM Sans',system-ui;color:#6C757D">${title}</div>
    <div style="width:${width}px;height:430px;display:flex;flex-direction:column;background:#fff;
                border:1px solid rgba(19,29,36,.10);border-radius:8px;overflow:hidden">${inner}</div>
  </section>`;

describe('Columns browser — visual', () => {
  // Runs only when asked for a render; it produces something to look at, and asserts only that
  // every menu in it opened.
  it.runIf(OUT)('renders the design states to disk', async () => {
    const user = userEvent.setup();
    const frames: string[] = [];

    // 1. idle
    let view = render(<ColumnsList columns={columns} query="" onInsertAggregated={() => {}} />);
    frames.push(shell('Idle — groups open', view.container.innerHTML));
    view.unmount();

    // 2. hover a numeric row
    view = render(<ColumnsList columns={columns} query="" onInsertAggregated={() => {}} />);
    await user.hover(view.getByText('Cost'));
    frames.push(shell('Row hover — Cost', view.container.innerHTML));
    view.unmount();

    // 3. search by table name — every column of the matching table survives
    view = render(<ColumnsList columns={columns} query="commerce" onInsertAggregated={() => {}} />);
    frames.push(shell('Search “commerce” (table name)', view.container.innerHTML));
    view.unmount();

    // 4. search by column name
    view = render(<ColumnsList columns={columns} query="coun" onInsertAggregated={() => {}} />);
    frames.push(shell('Search “coun”', view.container.innerHTML));
    view.unmount();

    // 4. no match
    view = render(<ColumnsList columns={columns} query="margin" onInsertAggregated={() => {}} />);
    frames.push(shell('No match', view.container.innerHTML));
    view.unmount();

    // 5/6/7. the three menus, rendered in place
    for (const [label, column] of [
      ['Numeric menu — Cost', 'Cost'],
      ['Text menu — Condition', 'Condition'],
      ['Date menu — Date', 'Date'],
    ] as const) {
      view = render(<ColumnsList columns={columns} query="" onInsertAggregated={() => {}} />);
      await user.hover(view.getByText(column));
      await user.click(view.getByLabelText(`Aggregations for Commerce ${column}`));
      // The menu is position:fixed, so lift it out and pin it static to see it in its own frame:
      // its root's inline placement goes, and an inline `position` outranks the one in its class.
      const menu = view.container.querySelector('[role="menu"]');
      const html = menu
        ? menu.outerHTML
            .replace('style="', 'style="position: static; ')
            .replace(/top: -?\d+px;|left: -?\d+px;/g, '')
        : '<div style="padding:12px;color:#D12D04">menu did not open</div>';
      frames.push(shell(label, html, 240));
      view.unmount();
    }

    // The components' own styles live in the head, not on the markup.
    const styles = [...document.head.querySelectorAll('style')]
      .map((style) => style.outerHTML)
      .join('');
    const page = `<!doctype html><meta charset="utf-8">${styles}
       <body style="margin:0;padding:24px;background:#F4F4F8;font-family:'DM Sans',system-ui">
       <div style="display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start">${frames.join(
         '',
       )}</div>`;
    const out = OUT as string;
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- test-only: the developer picks the output path with CSDK_VISUAL_OUT
    fs.mkdirSync(path.dirname(out), { recursive: true });
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- test-only: the developer picks the output path with CSDK_VISUAL_OUT
    fs.writeFileSync(out, page);

    // Checked only once the page is on disk, so a menu that failed can still be looked at.
    expect(page).not.toContain('menu did not open');
  });
});
