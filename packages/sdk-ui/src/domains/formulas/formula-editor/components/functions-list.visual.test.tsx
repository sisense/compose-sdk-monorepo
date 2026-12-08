/**
 * Not an assertion test: renders the Functions list and its hover from the design board and writes
 * the markup to disk so the result can be LOOKED at. The one check is that each hover card opens.
 */
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { filterCatalogForOutputType } from '../core/function-catalog';
import { englishCatalog } from '../core/function-catalog-translation';
import { FunctionsList } from './catalog-content';

const OUT = process.env.CSDK_VISUAL_OUT;
const measures = filterCatalogForOutputType(englishCatalog(), 'measure');

const shell = (title: string, inner: string, width = 300, height = 430) => `
  <section style="display:flex;flex-direction:column;gap:6px">
    <div style="font:600 11.5px 'DM Sans',system-ui;color:#6C757D">${title}</div>
    <div style="width:${width}px;height:${height}px;display:flex;flex-direction:column;background:#fff;
                border:1px solid rgba(19,29,36,.10);border-radius:8px;overflow:hidden">${inner}</div>
  </section>`;

/** Lifts a position:fixed card out of the viewport so it renders inside its own frame. */
const unpin = (element: Element | null) =>
  element
    ? element.outerHTML
        // An inline `position` outranks the one in the card's class.
        .replace('style="', 'style="position: static; ')
        // `\d+(?:\.\d)?\d*` is `\d+(\.\d+)?` without a quantifier nested in another.
        .replace(/top: -?\d+(?:\.\d)?\d*px;|left: -?\d+(?:\.\d)?\d*px;/g, '')
    : '<div style="padding:12px;color:#D12D04">card did not open</div>';

describe('Functions list — visual', () => {
  it.runIf(OUT)('renders the list and its hover to disk', async () => {
    const user = userEvent.setup();
    const frames: string[] = [];

    let view = render(<FunctionsList catalog={measures} query="" onInsert={() => {}} />);
    frames.push(shell('The list — name plus the keyword you type', view.container.innerHTML));
    view.unmount();

    // Search over group, display name and keyword.
    for (const [label, query] of [
      ['Searching “past”', 'past'],
      ['Searching “avg” — the match is in the keyword', 'avg'],
      ['Searching “math” — a whole group', 'math'],
      ['No results', 'zzz'],
    ] as const) {
      view = render(<FunctionsList catalog={measures} query={query} onInsert={() => {}} />);
      frames.push(shell(label, view.container.innerHTML));
      view.unmount();
    }

    // Calculated dimension keeps twelve.
    view = render(
      <FunctionsList
        catalog={filterCatalogForOutputType(englishCatalog(), 'calculatedDimension')}
        query=""
        onInsert={() => {}}
      />,
    );
    frames.push(shell('Calculated dimension — the whole list is 12', view.container.innerHTML));
    view.unmount();

    // The hover, per shape the board calls out.
    for (const [label, name] of [
      ['Hover — one signature', 'CONTRIBUTION'],
      ['Hover — three forms (MIN)', 'MIN'],
      ['Hover — optional arguments, not on Live (RANK)', 'RANK'],
      ['Hover — scope-only (PREV)', 'PREV'],
    ] as const) {
      view = render(
        <FunctionsList
          catalog={englishCatalog().filter((entry) => entry.name === name)}
          query=""
          onInsert={() => {}}
        />,
      );
      const row = view.container.querySelector('button');
      if (row) await user.hover(row);
      // Hover cards wait for the pointer to rest before they open.
      const host = view.container;
      const card = await waitFor(() => {
        const found = host.querySelector('[role="dialog"]');
        expect(found).not.toBeNull();
        return found;
      });
      frames.push(shell(label, unpin(card), 340, 300));
      view.unmount();
    }

    const styles = [...document.head.querySelectorAll('style')]
      .map((style) => style.outerHTML)
      .join('');
    const out = OUT as string;
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- test-only: the developer picks the output path with CSDK_VISUAL_OUT
    fs.mkdirSync(path.dirname(out), { recursive: true });
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- test-only: the developer picks the output path with CSDK_VISUAL_OUT
    fs.writeFileSync(
      out,
      `<!doctype html><meta charset="utf-8">${styles}
       <body style="margin:0;padding:24px;background:#F4F4F8;font-family:'DM Sans',system-ui">
       <div style="display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start">${frames.join(
         '',
       )}</div>`,
    );
  });
});
