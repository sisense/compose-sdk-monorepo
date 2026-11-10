/**
 * Not an assertion test: renders the token states from the design board and writes the markup to
 * disk so the result can be LOOKED at. Type-checks and unit tests say nothing about whether a
 * visual component is right. The one check, made after the page is written, is that every layer
 * it shows actually opened.
 */
import { createAttribute, createDateDimension, measureFactory } from '@sisense/sdk-data';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

import {
  type AggregationOption,
  aggregationsForColumn,
  ALL_ITEMS,
} from '../core/column-aggregations';
import { bindToken } from '../core/formula-token';
import type { FormulaColumn } from '../types';
import { FieldChipPopover } from './field-chip-popover';
import { FormulaEditor } from './formula-editor';

vi.mock('../hooks/use-formula-ai', () => ({
  useFormulaAi: () => ({ isAvailable: false, generate: vi.fn(), explain: vi.fn() }),
}));
vi.mock('../hooks/use-server-validation', () => ({
  useServerValidation: () => ({ isValidating: false, serverDiagnostic: null }),
}));
vi.mock('./results-preview', () => ({ ResultsPreview: () => null }));

const OUT = process.env.CSDK_VISUAL_OUT;
const dataSource = { title: 'Sample ECommerce', live: false };

const attribute = (name: string, type: 'numeric-attribute' | 'text-attribute', merged = false) =>
  createAttribute({ name, type, expression: `[Commerce.${name}]`, dataSource, merged });

const cost = attribute('Cost', 'numeric-attribute');
const revenue = attribute('Revenue', 'numeric-attribute');
const brand = attribute('Brand', 'text-attribute');
const brandId = attribute('Brand ID', 'numeric-attribute', true);
const date = createDateDimension({ name: 'Date', expression: '[Commerce.Date]', dataSource });

const column = (
  name: string,
  type: FormulaColumn['type'],
  element: FormulaColumn['element'],
  merged?: boolean,
): FormulaColumn => ({ name, type, table: 'Commerce', element, merged });

const costColumn = column('Cost', 'numeric', cost);
const brandColumn = column('Brand', 'text', brand);
const brandIdColumn = column('Brand ID', 'numeric', brandId, true);
const dateColumn = column('Date', 'datetime', date);

const option = (col: FormulaColumn, name: string) => {
  const found = aggregationsForColumn(col)
    .flatMap((group) => group.options)
    .find((entry) => entry.name === name);
  if (!found) throw new Error(`no aggregation "${name}"`);
  return found;
};

/** Binds a token as the editor does; a binding the column cannot take stops the render. */
const bind = (col: FormulaColumn, aggregation: AggregationOption) => {
  const token = bindToken(col, aggregation);
  if (!token) throw new Error(`cannot bind "${col.name}" to ${aggregation.name}`);
  return token;
};

const shell = (title: string, inner: string, width = 340) => `
  <section style="display:flex;flex-direction:column;gap:6px">
    <div style="font:600 11.5px 'DM Sans',system-ui;color:#6C757D">${title}</div>
    <div style="width:${width}px">${inner}</div>
  </section>`;

/**
 * Lifts a position:fixed layer out of the viewport so it renders inside its own frame.
 *
 * @param element - The layer.
 * @returns Its markup, unpinned — with every offset inside it cleared too, menus included.
 */
const unpin = (element: Element | null) => {
  if (!(element instanceof HTMLElement)) {
    return '<div style="padding:12px;color:#D12D04">layer did not open</div>';
  }
  const copy = element.cloneNode(true) as HTMLElement;
  const placed = copy.querySelectorAll<HTMLElement>('[style], [role="menu"]');
  for (const layer of [copy, ...Array.from(placed)]) {
    layer.style.top = 'auto';
    layer.style.left = 'auto';
  }
  copy.style.position = 'static';
  return copy.outerHTML;
};

describe('Formula tokens — visual', () => {
  it.runIf(OUT)('renders the token states to disk', async () => {
    const user = userEvent.setup();
    const frames: string[] = [];

    // 1. The three kinds, in one formula, through the real editor.
    const view = render(
      <FormulaEditor
        open
        columns={[costColumn, column('Revenue', 'numeric', revenue), brandColumn, brandIdColumn]}
        defaultExpression={
          '([Total Revenue] - [Total Cost])\n/ [Average order value]\nRANK([Brand])'
        }
        defaultContext={{
          'Total Revenue': measureFactory.sum(revenue, 'Total Revenue'),
          'Total Cost': measureFactory.sum(cost, 'Total Cost'),
          'Average order value': measureFactory.customFormula(
            'Average order value',
            '[Total Revenue]',
            {
              'Total Revenue': measureFactory.sum(revenue, 'Total Revenue'),
            },
          ),
        }}
        onCancel={() => {}}
      />,
    );
    const cm = view.container.querySelector('.cm-editor');
    frames.push(
      shell(
        'Two families — every column purple, a shared formula teal with fx',
        `<div style="border:1px solid #DFE0E2;border-radius:8px;background:#fff;overflow:hidden">${
          cm?.outerHTML ?? ''
        }</div>`,
        560,
      ),
    );
    view.unmount();

    // 2. A plain column standing on its own. The token is NOT marked as wrong — the status line at
    // the bottom of the editor carries the error, which is enough.
    const unaggregated = render(
      <FormulaEditor
        open
        columns={[brandIdColumn]}
        defaultExpression="[Brand ID]"
        onCancel={() => {}}
      />,
    );
    frames.push(
      shell(
        'Plain column alone — the token is not marked; the status line carries it',
        `<div style="border:1px solid #DFE0E2;border-radius:8px;background:#fff;overflow:hidden">${
          unaggregated.container.querySelector('.cm-editor')?.outerHTML ?? ''
        }</div>`,
        560,
      ),
    );
    unaggregated.unmount();

    // 3-6. The card, per kind.
    const sharedToken: FormulaColumn = {
      name: 'Average order value',
      type: 'measure',
      element: measureFactory.customFormula(
        'Average order value',
        'SUM([Total Revenue])\n/ COUNT([Order Date])\n* (1 − [Discount rate])\n/ COUNTD([Order ID])',
        {},
      ),
      sharedFormula: true,
    };
    const cards: [string, FormulaColumn, boolean][] = [
      [
        'Card — aggregated column, no filter row',
        bind(costColumn, option(costColumn, 'Sum')),
        false,
      ],
      ['Card — All items, filter available', bind(brandIdColumn, ALL_ITEMS), false],
      [
        'Card — date, level in the same control',
        bind(dateColumn, option(dateColumn, 'Years')),
        false,
      ],
      ['Card — filter applied', bind(brandColumn, ALL_ITEMS), true],
      ['Card — shared formula', sharedToken, false],
    ];
    for (const [label, bound, hasFilter] of cards) {
      const card = render(
        <FieldChipPopover
          name={bound.name}
          column={bound}
          anchorEl={document.createElement('span')}
          hasFilter={hasFilter}
          description={
            bound.sharedFormula
              ? 'Revenue divided by the number of orders in the period, net of discounts. Use it for basket-size comparisons, never for revenue totals — the denominator counts distinct orders, so multi-line orders are not double-counted.'
              : undefined
          }
          onRename={() => {}}
          onOpenFilterEditor={() => {}}
          onClearFilter={() => {}}
          onChangeAggregation={() => {}}
          onFlatten={() => {}}
          onShowUsage={() => {}}
          onClose={() => {}}
        />,
      );
      frames.push(shell(label, unpin(card.container.firstElementChild)));
      card.unmount();
    }

    // 7. Rename — at rest the name is plain text; hovering reveals the input (a `:hover` rule, which
    // jsdom does not apply: hover the field on the written page to see it).
    const atRest = render(
      <FieldChipPopover
        name="Total Cost"
        column={bind(costColumn, option(costColumn, 'Sum'))}
        anchorEl={document.createElement('span')}
        hasFilter={false}
        onRename={() => {}}
        onOpenFilterEditor={() => {}}
        onClearFilter={() => {}}
        onChangeAggregation={() => {}}
        onClose={() => {}}
      />,
    );
    frames.push(
      shell(
        'Card — name at rest (plain text; hover it and the input appears)',
        unpin(atRest.container.firstElementChild),
      ),
    );
    atRest.unmount();

    const renaming = render(
      <FieldChipPopover
        name="Total Cost"
        column={bind(costColumn, option(costColumn, 'Sum'))}
        anchorEl={document.createElement('span')}
        hasFilter={false}
        onRename={() => {}}
        onOpenFilterEditor={() => {}}
        onClearFilter={() => {}}
        onChangeAggregation={() => {}}
        onClose={() => {}}
      />,
    );
    await user.click(renaming.getByLabelText('Rename this token'));
    frames.push(
      shell(
        'Card — renaming (focus ring, text selected)',
        unpin(renaming.container.firstElementChild),
      ),
    );
    renaming.unmount();

    // 8-10. The menus, opened from the card.
    for (const [label, col, aggregation] of [
      ['Menu — numeric, merged = false', costColumn, option(costColumn, 'Sum')],
      ['Menu — numeric, merged = true', brandIdColumn, ALL_ITEMS],
      ['Menu — text, and every other merged column', brandColumn, ALL_ITEMS],
      ['Menu — datetime, levels then aggregates', dateColumn, option(dateColumn, 'Years')],
    ] as const) {
      const bound = bind(col, aggregation);
      const menuView = render(
        <FieldChipPopover
          name={bound.name}
          column={bound}
          anchorEl={document.createElement('span')}
          hasFilter={false}
          onRename={() => {}}
          onOpenFilterEditor={() => {}}
          onClearFilter={() => {}}
          onChangeAggregation={() => {}}
          onClose={() => {}}
        />,
      );
      await user.click(menuView.getByText(aggregation.name));
      if (label.includes('datetime')) await user.hover(menuView.getByText('Time'));
      frames.push(shell(label, unpin(document.querySelector('[role="menu"]')), 240));
      menuView.unmount();
    }

    // CodeMirror injects its theme into <head>, so carry the styles across to the written page.
    const styles = [...document.head.querySelectorAll('style')]
      .map((style) => style.outerHTML)
      .join('');

    const page = `<!doctype html><meta charset="utf-8">${styles}
       <body style="margin:0;padding:24px;background:#F4F4F8;font-family:'DM Sans',system-ui">
       <div style="display:flex;flex-wrap:wrap;gap:28px;align-items:flex-start">${frames.join(
         '',
       )}</div>`;
    const out = OUT as string;
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- test-only: the developer picks the output path with CSDK_VISUAL_OUT
    fs.mkdirSync(path.dirname(out), { recursive: true });
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- test-only: the developer picks the output path with CSDK_VISUAL_OUT
    fs.writeFileSync(out, page);

    // Checked only once the page is on disk, so a state that failed can still be looked at.
    expect(page).not.toContain('layer did not open');
  });
});
