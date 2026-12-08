import { createAttribute, type Filter, filterFactory } from '@sisense/sdk-data';
import { render, screen, within } from '@testing-library/react';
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

const cost = createAttribute({
  name: 'Cost',
  type: 'numeric-attribute',
  expression: '[Commerce.Cost]',
  dataSource: { title: 'Sample ECommerce', live: false },
});
const columns: FormulaColumn[] = [
  { name: 'Cost', type: 'numeric', table: 'Commerce', element: cost },
];
const overTen = filterFactory.greaterThan(cost, 10);

const setup = (expression: string, columnFilters?: Record<string, Filter>) => {
  const drafts: FormulaDraft[] = [];
  render(
    <FormulaEditor
      open
      columns={columns}
      defaultExpression={expression}
      defaultColumnFilters={columnFilters}
      onChange={(draft) => drafts.push(draft)}
      onCancel={vi.fn()}
    />,
  );
  return { user: userEvent.setup(), drafts };
};

const chip = () => {
  const element = document.querySelector<HTMLElement>('[data-chip="Cost"]');
  if (!element) throw new Error('expected a chip for "Cost"');
  return element;
};
const undoButton = () => screen.getByRole('button', { name: 'Undo (Ctrl+Z)' });
const redoButton = () => screen.getByRole('button', { name: 'Redo (Ctrl+Y)' });

describe('a token filter in the undo history', () => {
  it('takes a filter added on a token back on Undo, and puts it back on Redo', async () => {
    const { user, drafts } = setup('[Cost] + 1');
    expect(undoButton()).toBeDisabled();

    await user.click(chip());
    await user.click(await screen.findByRole('button', { name: 'Add filter' }));
    await user.click(await screen.findByRole('button', { name: 'Over ten' }));
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(drafts.at(-1)?.columnFilters).toEqual({ Cost: overTen });
    expect(undoButton()).toBeEnabled();

    await user.click(undoButton());

    expect(drafts.at(-1)?.columnFilters).toEqual({});
    expect(undoButton()).toBeDisabled();

    await user.click(redoButton());

    expect(drafts.at(-1)).toMatchObject({
      expression: '[Cost] + 1',
      columnFilters: { Cost: overTen },
    });
  });

  it('takes no step for an Apply that changes no filter', async () => {
    const { user } = setup('[Cost] + 1', { Cost: overTen });

    await user.click(chip());
    await user.click(await screen.findByRole('button', { name: 'Edit filter' }));
    await user.click(await screen.findByRole('button', { name: 'Over ten' }));
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(undoButton()).toBeDisabled();
  });

  it('brings a removed filter back on Undo', async () => {
    const { user, drafts } = setup('[Cost] + 1', { Cost: overTen });

    await user.click(chip());
    await user.click(await screen.findByRole('button', { name: 'Remove filter' }));

    expect(drafts.at(-1)?.columnFilters).toEqual({});

    await user.click(undoButton());

    expect(drafts.at(-1)?.columnFilters).toEqual({ Cost: overTen });
  });

  it('takes a change of aggregation back with the filter it dropped, in one step', async () => {
    const { user, drafts } = setup('[Cost]', { Cost: overTen });

    await user.click(chip());
    await user.click(await screen.findByTitle(/how this token reads the column/i));
    await user.click(within(await screen.findByRole('menu')).getByText('Sum'));

    expect(drafts.at(-1)).toMatchObject({ expression: '[Total Cost]', columnFilters: {} });

    await user.click(undoButton());

    expect(drafts.at(-1)).toMatchObject({ expression: '[Cost]', columnFilters: { Cost: overTen } });
    expect(undoButton()).toBeDisabled();
  });
});

describe('a filter Undo or Redo would hand back to a token bound since to an aggregation', () => {
  const spendChip = () => {
    const element = document.querySelector<HTMLElement>('[data-chip="Spend"]');
    if (!element) throw new Error('expected a chip for "Spend"');
    return element;
  };
  const renameCostToSpend = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(chip());
    const field = await screen.findByLabelText('Rename this token');
    await user.clear(field);
    await user.type(field, 'Spend{Enter}');
  };
  // A renamed token keeps its name on another aggregation: the text stays, the filter goes.
  const pickSum = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(await screen.findByTitle(/how this token reads the column/i));
    await user.click(within(await screen.findByRole('menu')).getByText('Sum'));
  };

  it('is dropped on Undo', async () => {
    const { user, drafts } = setup('[Cost] + 1', { Cost: overTen });
    await renameCostToSpend(user);
    await user.click(spendChip());
    await user.click(await screen.findByRole('button', { name: 'Remove filter' }));
    await user.click(spendChip());
    await pickSum(user);
    expect(drafts.at(-1)?.columnFilters).toEqual({});

    await user.click(undoButton());

    expect(drafts.at(-1)?.expression).toBe('[Spend] + 1');
    expect(drafts.at(-1)?.columnFilters).toEqual({});
  });

  it('is dropped on Redo, and kept on Undo by a token that can carry it', async () => {
    const { user, drafts } = setup('[Cost] + 1', { Cost: overTen });
    await renameCostToSpend(user);
    await user.click(spendChip());
    await pickSum(user);

    await user.click(undoButton());

    expect(drafts.at(-1)?.expression).toBe('[Cost] + 1');
    expect(drafts.at(-1)?.columnFilters).toEqual({ Cost: overTen });

    await user.click(redoButton());

    expect(drafts.at(-1)?.expression).toBe('[Spend] + 1');
    expect(drafts.at(-1)?.columnFilters).toEqual({});
  });
});
