import { createAttribute, filterFactory, measureFactory } from '@sisense/sdk-data';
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

const dataSource = { title: 'Sample ECommerce', live: false };
const cost = createAttribute({
  name: 'Cost',
  type: 'numeric-attribute',
  expression: '[Commerce.Cost]',
  dataSource,
});
const columns: FormulaColumn[] = [
  { name: 'Cost', type: 'numeric', table: 'Commerce', element: cost },
];

/** Opens the editor on a formula that already carries an aggregated token. */
const setup = () => {
  const drafts: FormulaDraft[] = [];
  render(
    <FormulaEditor
      open
      columns={columns}
      defaultExpression="([Total Cost] / 1000)"
      defaultContext={{ 'Total Cost': measureFactory.sum(cost, 'Total Cost') }}
      onChange={(draft) => drafts.push(draft)}
      onCancel={vi.fn()}
    />,
  );
  return { user: userEvent.setup(), drafts };
};

/** A token's chip in the formula line, or `null` when the editor drew none. */
const chip = (name = 'Total Cost') => document.querySelector<HTMLElement>(`[data-chip="${name}"]`);

/** A token's chip in the formula line; fails the test when the editor drew none. */
const getChip = (name = 'Total Cost') => {
  const element = chip(name);
  if (!element) throw new Error(`expected a chip for "${name}"`);
  return element;
};

/** An element's parent; fails the test when it has none. */
const parentOf = (element: HTMLElement) => {
  const parent = element.parentElement;
  if (!parent) throw new Error('expected the element to have a parent');
  return parent;
};

/** Opens the editor on a formula that leans on a shared formula. */
const setupShared = () => {
  const drafts: FormulaDraft[] = [];
  const revenue = createAttribute({
    name: 'Revenue',
    type: 'numeric-attribute',
    expression: '[Commerce.Revenue]',
    dataSource,
  });
  const inner = { 'Total Revenue': measureFactory.sum(revenue, 'Total Revenue') };
  render(
    <FormulaEditor
      open
      columns={columns}
      defaultExpression="[Average order value] * 1.1"
      defaultContext={{
        'Average order value': measureFactory.customFormula(
          'Average order value',
          'SUM([Total Revenue]) / 12',
          inner,
        ),
      }}
      savedFormulas={[
        {
          name: 'Average order value',
          expression: 'SUM([Total Revenue]) / 12',
          description: 'Revenue over the twelve months.',
          oid: 'formula-1',
        },
      ]}
      onChange={(draft) => drafts.push(draft)}
      onCancel={vi.fn()}
    />,
  );
  return { user: userEvent.setup(), drafts };
};

describe('a token in the formula', () => {
  it('renders as a chip that says which kind it is', () => {
    setup();

    const token = chip();
    expect(token).not.toBeNull();
    // A column, so purple, with no leading mark — the name is what says it is a value.
    expect(token).toHaveClass('cm-field-chip-column');
    expect(token?.textContent).toBe('[Total Cost]');
  });

  it('changing its aggregation swaps the token, not the formula around it', async () => {
    const { user, drafts } = setup();

    await user.click(getChip());
    await user.click(await screen.findByTitle(/how this token reads the column/i));
    const menu = await screen.findByRole('menu');
    await user.click(within(menu).getByText('Average'));

    // Same line, same brackets, same position — only the label follows the aggregation.
    expect(drafts.at(-1)?.expression).toBe('([Average Cost] / 1000)');
    expect(drafts.at(-1)?.context['Average Cost']).toHaveProperty('aggregation', 'avg');
  });

  it('dropping to All items turns the value back into raw data', async () => {
    const { user, drafts } = setup();

    await user.click(getChip());
    await user.click(await screen.findByTitle(/how this token reads the column/i));
    const menu = await screen.findByRole('menu');
    await user.click(within(menu).getByText('All items'));

    expect(drafts.at(-1)?.expression).toBe('([Cost] / 1000)');
    // Same purple: only the label separates raw data from a value.
    expect(document.querySelector('[data-chip="Cost"]')).toHaveClass('cm-field-chip-column');
  });

  it('shows a filter on the token itself, so the formula line stays readable', () => {
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="([Total Cost] / 1000)"
        defaultContext={{ 'Total Cost': measureFactory.sum(cost, 'Total Cost') }}
        defaultColumnFilters={{ 'Total Cost': filterFactory.greaterThan(cost, 10) }}
        onCancel={vi.fn()}
      />,
    );

    expect(chip()?.querySelector('.cm-field-chip-filter')).not.toBeNull();
  });

  it('renames just that token, leaving the formula around it alone', async () => {
    const { user, drafts } = setup();

    await user.click(getChip());
    const field = screen.getByLabelText('Rename this token');
    await user.clear(field);
    await user.type(field, 'Cost of goods');
    await user.tab();

    expect(drafts.at(-1)?.expression).toBe('([Cost of goods] / 1000)');
    expect(document.querySelector('[data-chip="Cost of goods"]')).toHaveClass(
      'cm-field-chip-column',
    );
  });

  it('drops the filter when the aggregation changes — it cannot survive one', async () => {
    const drafts: FormulaDraft[] = [];
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="[Cost]"
        defaultColumnFilters={{ Cost: filterFactory.greaterThan(cost, 10) }}
        onChange={(draft) => drafts.push(draft)}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup();
    expect(document.querySelector('[data-chip="Cost"] .cm-field-chip-filter')).not.toBeNull();

    await user.click(getChip('Cost'));
    await user.click(await screen.findByTitle(/how this token reads the column/i));
    await user.click(within(await screen.findByRole('menu')).getByText('Sum'));

    expect(drafts.at(-1)?.expression).toBe('[Total Cost]');
    // Gone from the model, not just hidden.
    expect(drafts.at(-1)?.columnFilters).toEqual({});
    expect(document.querySelector('[data-chip="Total Cost"] .cm-field-chip-filter')).toBeNull();
  });

  it('keeps the filter on the other occurrences when one changes its aggregation', async () => {
    const drafts: FormulaDraft[] = [];
    const filter = filterFactory.greaterThan(cost, 10);
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="[Cost] + [Cost]"
        defaultColumnFilters={{ Cost: filter }}
        onChange={(draft) => drafts.push(draft)}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup();

    await user.click(document.querySelectorAll<HTMLElement>('[data-chip="Cost"]')[0]);
    await user.click(await screen.findByTitle(/how this token reads the column/i));
    await user.click(within(await screen.findByRole('menu')).getByText('Sum'));

    expect(drafts.at(-1)?.expression).toBe('[Total Cost] + [Cost]');
    expect(drafts.at(-1)?.columnFilters).toEqual({ Cost: filter });
  });

  it('offers a merged column only two aggregations in the columns list too', async () => {
    // `merged` lives on the element only — the host did not restate it on the column, which is the
    // usual case when columns are converted from a data source.
    const brandId = createAttribute({
      name: 'Brand ID',
      type: 'numeric-attribute',
      expression: '[Commerce.Brand ID]',
      dataSource,
      merged: true,
    });
    render(
      <FormulaEditor
        open
        columns={[{ name: 'Brand ID', type: 'numeric', table: 'Commerce', element: brandId }]}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup();

    await user.click(screen.getByRole('tab', { name: 'Columns' }));
    await user.hover(screen.getByText('Brand ID'));
    await user.click(screen.getByLabelText('Aggregations for Commerce Brand ID'));

    const menu = within(await screen.findByRole('menu'));
    expect(menu.getByText('All items')).toBeInTheDocument();
    expect(menu.getByText('Count unique')).toBeInTheDocument();
    expect(menu.queryByText('Sum')).not.toBeInTheDocument();
  });

  it('offers a merged column only two aggregations, even one loaded with a formula', async () => {
    const brandId = createAttribute({
      name: 'Brand ID',
      type: 'numeric-attribute',
      expression: '[Commerce.Brand ID]',
      dataSource,
      merged: true,
    });
    render(
      <FormulaEditor
        open
        columns={[]}
        defaultExpression="[Brand ID]"
        defaultContext={{ 'Brand ID': brandId }}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup();

    await user.click(getChip('Brand ID'));
    await user.click(await screen.findByTitle(/how this token reads the column/i));

    const menu = within(await screen.findByRole('menu'));
    expect(menu.getByText('Count unique')).toBeInTheDocument();
    expect(menu.queryByText('Sum')).not.toBeInTheDocument();
    expect(menu.queryByText('Average')).not.toBeInTheDocument();
  });

  it('opens an edit session with the formula’s own tokens resolved', async () => {
    const revenue = createAttribute({
      name: 'Revenue',
      type: 'numeric-attribute',
      expression: '[Commerce.Revenue]',
      dataSource,
    });
    // A calculated measure keys its context by the BRACKETED token, as measureFactory builds it.
    const measure = measureFactory.customFormula(
      'Average order value',
      'SUM([Total Revenue]) / 12',
      {
        'Total Revenue': measureFactory.sum(revenue, 'Total Revenue'),
      },
    );
    const drafts: FormulaDraft[] = [];
    render(
      <FormulaEditor
        open
        columns={columns}
        savedFormulas={[
          {
            name: 'Average order value',
            expression: 'SUM([Total Revenue]) / 12',
            oid: 'formula-1',
            measure,
          },
        ]}
        onChange={(draft) => drafts.push(draft)}
        onUpdateSharedFormula={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup();

    // The rail opens on Functions.
    await user.click(screen.getByRole('tab', { name: 'Formulas' }));
    await user.hover(screen.getByText('Average order value'));
    await user.click(screen.getByLabelText(/actions for average order value/i));
    await user.click(await screen.findByText('Edit'));

    // The session opened on the shared formula...
    expect(await screen.findByText(/Editing/)).toBeInTheDocument();
    expect(drafts.at(-1)?.expression).toBe('SUM([Total Revenue]) / 12');
    // ...and its token RESOLVES. A measure keys its context by `[Total Revenue]` while the editor
    // keys by the bare name, so adopting it unchanged left the token pointing at nothing and the
    // formula opened complaining about a column it could not recognise.
    expect(drafts.at(-1)?.context['Total Revenue']).toHaveProperty('aggregation', 'sum');
  });

  it('keeps the footer the same height, and moves only the formula, in an edit session', async () => {
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="SUM([Cost])"
        savedFormulas={[
          { name: 'Average order value', expression: 'SUM([Cost]) / 12', oid: 'formula-1' },
        ]}
        onSaveSharedFormula={vi.fn()}
        onUpdateSharedFormula={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup();
    const footer = () => parentOf(screen.getByText('OK'));
    const before = getComputedStyle(footer()).minHeight;

    await user.click(screen.getByRole('tab', { name: 'Formulas' }));
    await user.hover(screen.getByText('Average order value'));
    await user.click(screen.getByLabelText(/actions for average order value/i));
    await user.click(await screen.findByText('Edit'));

    const banner = screen.getByText(/formula you were writing is kept/i);
    // The footer swaps its buttons for shorter ones; pinning the height stops the dialog shrinking.
    const editFooter = parentOf(screen.getByText('Update shared formula'));
    expect(getComputedStyle(editFooter).minHeight).toBe(before);
    expect(before).toBe('52px');
    // The banner belongs to the formula column, so the catalogue beside it does not move.
    // getByText returns the banner's first line; its grandparent is the column.
    const column = parentOf(parentOf(banner));
    expect(column.querySelector('[data-chip="Cost"]')).not.toBeNull();
    expect(column.contains(screen.getByRole('tablist'))).toBe(false);
  });

  it('sets a shared formula apart from every column', () => {
    setupShared();

    const token = document.querySelector<HTMLElement>('[data-chip="Average order value"]');
    expect(token).toHaveClass('cm-field-chip-shared');
    expect(token?.textContent).toBe('fx[Average order value]');
  });

  it('flattens a shared formula in place, bringing its own context with it', async () => {
    const { user, drafts } = setupShared();

    await user.click(getChip('Average order value'));
    expect(await screen.findByText('Revenue over the twelve months.')).toBeInTheDocument();
    await user.click(screen.getByText('Use flattened form'));

    // Bracketed, because `SUM(x) / 12 * 1.1` would otherwise re-associate against the `* 1.1`.
    expect(drafts.at(-1)?.expression).toBe('(SUM([Total Revenue]) / 12) * 1.1');
    // Its inner token still resolves — the definition's context came along.
    expect(drafts.at(-1)?.context['Total Revenue']).toHaveProperty('aggregation', 'sum');
  });

  it('carries only what the formula still names into the measure context', async () => {
    const { user, drafts } = setup();

    await user.click(getChip());
    await user.click(await screen.findByTitle(/how this token reads the column/i));
    const menu = await screen.findByRole('menu');
    await user.click(within(menu).getByText('Average'));

    // The Sum binding it was rebound from must not ride along into the saved formula.
    expect(Object.keys(drafts.at(-1)?.context ?? {})).toEqual(['Average Cost']);
  });
});
