import { redoDepth, undoDepth } from '@codemirror/commands';
import { EditorView } from '@codemirror/view';
import { createAttribute, type Filter, filterFactory, measureFactory } from '@sisense/sdk-data';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { FormulaColumn, FormulaDraft } from '../types';
import { FormulaEditor } from './formula-editor';

vi.mock('../hooks/use-formula-ai', () => ({
  useFormulaAi: () => ({ isAvailable: false, generate: vi.fn(), explain: vi.fn() }),
}));
vi.mock('../hooks/use-server-validation', () => ({
  useServerValidation: () => ({ isValidating: false, serverDiagnostic: null }),
}));
vi.mock('./results-preview', () => ({ ResultsPreview: () => null }));
// The filter editor is CSDK's own and tested with it; here it only has to hand back a filter.
vi.mock('@/domains/filters/components/filter-editor-popover/filter-editor', () => ({
  FilterEditor: ({ onChange }: { onChange: (filter: Filter | null) => void }) => (
    <button type="button" onClick={() => onChange(overTen)}>
      Over ten
    </button>
  ),
}));

const dataSource = { title: 'Sample ECommerce', live: false };
const cost = createAttribute({
  name: 'Cost',
  type: 'numeric-attribute',
  expression: '[Commerce.Cost]',
  dataSource,
});
const revenue = createAttribute({
  name: 'Revenue',
  type: 'numeric-attribute',
  expression: '[Commerce.Revenue]',
  dataSource,
});
const columns: FormulaColumn[] = [
  { name: 'Cost', type: 'numeric', table: 'Commerce', element: cost },
];
const overTen = filterFactory.greaterThan(cost, 10);

const setup = (props: Partial<React.ComponentProps<typeof FormulaEditor>> = {}) => {
  const drafts: FormulaDraft[] = [];
  render(
    <FormulaEditor
      open
      columns={columns}
      onChange={(draft) => drafts.push(draft)}
      onCancel={vi.fn()}
      {...props}
    />,
  );
  return { user: userEvent.setup(), drafts };
};

const view = () => {
  const editor = EditorView.findFromDOM(screen.getByTestId('csdk-formula-editor-input'));
  if (!editor) throw new Error('expected the formula editor');
  return editor;
};
const text = () => view().state.doc.toString();
const formatButton = () => screen.getByRole('button', { name: 'Format formula' });
const undoButton = () => screen.getByRole('button', { name: 'Undo (Ctrl+Z)' });
const redoButton = () => screen.getByRole('button', { name: 'Redo (Ctrl+Y)' });

/** Puts the selection on the formula, the keyboard in it, past the editor's first redraw. */
const select = async (anchor: number, head = anchor) => {
  await act(async () => {});
  act(() => {
    view().focus();
    view().dispatch({ selection: { anchor, head } });
  });
};

const messy = '(SUM([Cost])-SUM([Cost]))/2';
const tidy = '(SUM([Cost]) - SUM([Cost])) / 2';

describe('Format in the formula editor', () => {
  it('keeps the caret on its token and gives the keyboard back to the formula', async () => {
    const { user } = setup({ defaultExpression: messy });
    // Just inside the second SUM's parenthesis, before `[Cost]`.
    await select(messy.indexOf('[Cost]', 6));

    await user.click(formatButton());

    expect(text()).toBe(tidy);
    expect(view().state.selection.main.head).toBe(tidy.lastIndexOf('[Cost]'));
    expect(view().hasFocus).toBe(true);
  });

  it('keeps the caret in its place inside a name whose case changes', async () => {
    const { user } = setup({ defaultExpression: 'sum([Cost])+1' });
    // Between `su` and `m`.
    await select(2);

    await user.click(formatButton());

    expect(text()).toBe('SUM([Cost]) + 1');
    expect(view().state.selection.main.head).toBe(2);
  });

  it('keeps a selection on the same tokens', async () => {
    const { user } = setup({ defaultExpression: messy });
    const from = messy.lastIndexOf('SUM');
    await select(from, from + 'SUM([Cost])'.length);

    await user.click(formatButton());

    const { from: start, to: end } = view().state.selection.main;
    expect(view().state.sliceDoc(start, end)).toBe('SUM([Cost])');
    expect(start).toBe(tidy.lastIndexOf('SUM'));
  });

  it('is a step of the undo history of its own, even right after typing', async () => {
    const { user } = setup({ defaultExpression: 'SUM([Cost])' });
    await select(0);
    act(() => {
      const end = view().state.doc.length;
      view().dispatch({ changes: { from: end, insert: '*2' }, userEvent: 'input.type' });
    });

    await user.click(formatButton());
    expect(text()).toBe('SUM([Cost]) * 2');

    await user.click(undoButton());
    expect(text()).toBe('SUM([Cost])*2');

    await user.click(undoButton());
    expect(text()).toBe('SUM([Cost])');
  });

  it('adds no step when the formula is formatted already', async () => {
    const { user } = setup({ defaultExpression: tidy });
    await select(0);

    await user.click(formatButton());

    expect(text()).toBe(tidy);
    expect(undoDepth(view().state)).toBe(0);
    expect(view().hasFocus).toBe(true);
  });

  it('leaves a formula it cannot read as it is', async () => {
    const { user } = setup({ defaultExpression: 'SUM([Cost]' });
    await select(3);

    await user.click(formatButton());

    expect(text()).toBe('SUM([Cost]');
    expect(undoDepth(view().state)).toBe(0);
    expect(view().hasFocus).toBe(true);
  });

  it("keeps a token's filter, and Undo and Redo take each step back in turn", async () => {
    const { user, drafts } = setup({ defaultExpression: '[Cost]+1' });
    await select(0);
    const chip = document.querySelector<HTMLElement>('[data-chip="Cost"]');
    if (!chip) throw new Error('expected a chip for "Cost"');
    await user.click(chip);
    await user.click(await screen.findByRole('button', { name: 'Add filter' }));
    await user.click(await screen.findByRole('button', { name: 'Over ten' }));
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    await user.click(formatButton());
    expect(drafts.at(-1)).toMatchObject({
      expression: '[Cost] + 1',
      columnFilters: { Cost: overTen },
    });

    await user.click(undoButton());
    expect(drafts.at(-1)).toMatchObject({
      expression: '[Cost]+1',
      columnFilters: { Cost: overTen },
    });

    await user.click(undoButton());
    expect(drafts.at(-1)?.expression).toBe('[Cost]+1');
    expect(drafts.at(-1)?.columnFilters).toEqual({});

    await user.click(redoButton());
    await user.click(redoButton());
    expect(drafts.at(-1)).toMatchObject({
      expression: '[Cost] + 1',
      columnFilters: { Cost: overTen },
    });
    expect(redoDepth(view().state)).toBe(0);
  });

  it('keeps aggregated tokens and shared formulas bound, with their chips', async () => {
    const context = {
      'Average order value': measureFactory.customFormula(
        'Average order value',
        'SUM([Total Revenue]) / 12',
        { 'Total Revenue': measureFactory.sum(revenue, 'Total Revenue') },
      ),
      'Total Cost': measureFactory.sum(cost, 'Total Cost'),
    };
    const { user, drafts } = setup({
      defaultExpression: '[Average order value]*1.1-[Total Cost]/1000',
      defaultContext: context,
      savedFormulas: [
        {
          name: 'Average order value',
          expression: 'SUM([Total Revenue]) / 12',
          oid: 'formula-1',
        },
      ],
    });
    await select(0);
    const chips = () =>
      [...document.querySelectorAll('[data-chip]')].map((c) => c.getAttribute('data-chip'));

    await user.click(formatButton());

    expect(drafts.at(-1)?.expression).toBe('[Average order value] * 1.1 - [Total Cost] / 1000');
    expect(drafts.at(-1)?.context).toEqual(context);
    expect(chips()).toEqual(['Average order value', 'Total Cost']);
  });
});
