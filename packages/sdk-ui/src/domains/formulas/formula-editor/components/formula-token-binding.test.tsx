import { startCompletion } from '@codemirror/autocomplete';
import { EditorView } from '@codemirror/view';
import {
  type CalculatedMeasure,
  createAttribute,
  filterFactory,
  measureFactory,
} from '@sisense/sdk-data';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { sharedFormulaOidOf } from '../core/shared-formula-reference';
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

/** Types `text` at the end of the formula and returns the suggestions that open there. */
const suggestionsAfter = async (text: string) => {
  // Past the editor's first redraw: a selection of its own, which closes a list opened before it.
  await act(async () => {});
  const view = EditorView.findFromDOM(document.querySelector('.cm-editor') as HTMLElement);
  if (!view) throw new Error('expected the formula editor');
  const end = view.state.doc.length;
  act(() =>
    view.dispatch({
      changes: { from: end, insert: text },
      selection: { anchor: end + text.length },
    }),
  );
  act(() => void startCompletion(view));
  await waitFor(() => expect(document.querySelector('.cm-tooltip-autocomplete li')).not.toBeNull());
  return [...document.querySelectorAll('.cm-tooltip-autocomplete li')];
};
const labelOf = (item: Element) => item.querySelector('.cm-completionLabel')?.textContent;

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

  it('keeps its card open on the token, under its new name, after an aggregation change', async () => {
    const { user } = setup();

    await user.click(getChip());
    const nameField = await screen.findByLabelText('Rename this token');
    await user.click(await screen.findByTitle(/how this token reads the column/i));
    // Picked from the keyboard, so the pointer stays on the card. A pointer pick closes the menu
    // under the pointer, which counts as leaving the card: jsdom never moves the pointer back, and
    // the card's 250 ms hover close would race the checks below on a slow runner.
    const menu = await screen.findByRole('menu');
    act(() => within(menu).getByRole('menuitemradio', { name: 'Average' }).focus());
    await user.keyboard('{Enter}');

    // The pick renames the token, and the change comes back from the editor: the card stays on it.
    expect(chip('Average Cost')).not.toBeNull();
    expect(screen.getByLabelText('Rename this token')).toHaveValue('Average Cost');
    // The same card, not a new one for the new name.
    expect(screen.getByLabelText('Rename this token')).toBe(nameField);

    // Typing still closes it: its chip moves.
    const view = EditorView.findFromDOM(document.querySelector('.cm-editor') as HTMLElement);
    act(() => view?.dispatch({ changes: { from: 0, insert: '2 * ' } }));
    expect(screen.queryByLabelText('Rename this token')).toBeNull();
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

  it('reads a filter kept on a measured value’s own filter token back onto it, and applies it unchanged', async () => {
    const country = createAttribute({
      name: 'Country',
      type: 'text-attribute',
      expression: '[Commerce.Country]',
      dataSource,
    });
    const unitedStates = filterFactory.members(country, ['United States']);
    const onSubmit = vi.fn();
    render(
      <FormulaEditor
        open
        columns={[
          ...columns,
          { name: 'Country', type: 'text', table: 'Commerce', element: country },
        ]}
        defaultExpression="(SUM([Cost]), [Country])"
        defaultContext={{ Country: unitedStates }}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    expect(getChip('Country').querySelector('.cm-field-chip-filter')).not.toBeNull();
    expect(getChip('Cost').querySelector('.cm-field-chip-filter')).toBeNull();
    await userEvent.setup({ delay: null }).click(screen.getByRole('button', { name: 'Apply' }));
    const measure = onSubmit.mock.calls[0][0] as CalculatedMeasure;
    expect(measure.expression).toBe('(SUM([Cost]), [Country])');
    expect(measure.context['[Country]']).toBe(unitedStates);
  });

  it('lets a filter the host lifted itself win over the one the formula still holds', async () => {
    const country = createAttribute({
      name: 'Country',
      type: 'text-attribute',
      expression: '[Commerce.Country]',
      dataSource,
    });
    const held = filterFactory.members(country, ['United States']);
    const fromHost = filterFactory.members(country, ['Canada']);
    const onSubmit = vi.fn();
    render(
      <FormulaEditor
        open
        columns={[
          ...columns,
          { name: 'Country', type: 'text', table: 'Commerce', element: country },
        ]}
        defaultExpression="(SUM([Cost]), [Country])"
        defaultContext={{ Country: held }}
        defaultColumnFilters={{ Country: fromHost }}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    await userEvent.setup({ delay: null }).click(screen.getByRole('button', { name: 'Apply' }));
    const measure = onSubmit.mock.calls[0][0] as CalculatedMeasure;
    expect(measure.context['[Country]']).toBe(fromHost);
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

  it('renames on Enter, closes the card and types nothing into the formula', async () => {
    const { user, drafts } = setup();

    await user.click(getChip());
    const field = screen.getByLabelText('Rename this token');
    await user.clear(field);
    await user.type(field, 'Cost of goods{Enter}');

    expect(screen.queryByLabelText('Rename this token')).toBeNull();
    expect(document.querySelector('.cm-content')).toHaveFocus();
    expect(drafts.at(-1)?.expression).toBe('([Cost of goods] / 1000)');
  });

  it('is not suggested again: the suggestions offer the columns, as the prototype does', async () => {
    const { user } = setup();
    await user.click(getChip());
    await user.click(await screen.findByTitle(/how this token reads the column/i));
    await user.click(within(await screen.findByRole('menu')).getByText('All items'));

    // `[Cost]` and the `[Total Cost]` the formula opened with are tokens, not columns of the model.
    const items = await suggestionsAfter(' + [Co');
    expect(items.map(labelOf)).toEqual(['Cost']);
  });

  it('closes its card when the formula is typed in, since its chip moves', async () => {
    const { user } = setup();
    await user.click(getChip());
    expect(screen.getByLabelText('Rename this token')).toBeInTheDocument();

    const view = EditorView.findFromDOM(document.querySelector('.cm-editor') as HTMLElement);
    act(() => view?.dispatch({ changes: { from: 0, insert: '2 * ' } }));

    expect(screen.queryByLabelText('Rename this token')).toBeNull();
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

  it('opens Edit shared formula with the formula’s own tokens resolved', async () => {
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
    const onUpdateSharedFormula = vi.fn();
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
        onUpdateSharedFormula={onUpdateSharedFormula}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup();

    // The rail opens on Functions.
    await user.click(screen.getByRole('tab', { name: 'Formulas' }));
    await user.hover(screen.getByText('Average order value'));
    await user.click(screen.getByRole('button', { name: 'Manage Average order value' }));
    await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));

    // The editor is on the shared formula...
    expect(await screen.findByText('Edit formula', { selector: 'div' })).toBeInTheDocument();
    // ...and its token RESOLVES, so Save sends the definition with it. A measure keys its context
    // by `[Total Revenue]` while the editor keys by the bare name, so adopting it unchanged left the
    // token pointing at nothing and the formula opened complaining about a column it could not
    // recognise.
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onUpdateSharedFormula).toHaveBeenCalledWith(
      'formula-1',
      expect.objectContaining({ expression: 'SUM([Total Revenue]) / 12' }),
    );
    const [, saved] = onUpdateSharedFormula.mock.calls[0];
    expect(saved.measure.context['[Total Revenue]']).toHaveProperty('aggregation', 'sum');
  });

  it('keeps the footer the same height in Edit shared formula', async () => {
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
    const before = getComputedStyle(parentOf(screen.getByText('Apply'))).minHeight;

    await user.click(screen.getByRole('tab', { name: 'Formulas' }));
    await user.hover(screen.getByText('Average order value'));
    await user.click(screen.getByRole('button', { name: 'Manage Average order value' }));
    await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));

    // The footer swaps its buttons for shorter ones; pinning the height stops the dialog shrinking.
    const editFooter = parentOf(screen.getByRole('button', { name: 'Save' }));
    expect(getComputedStyle(editFooter).minHeight).toBe(before);
    expect(before).toBe('52px');
  });

  it('draws a shared formula as a chip like any column, with no mark of its own', () => {
    setupShared();

    const token = document.querySelector<HTMLElement>('[data-chip="Average order value"]');
    expect(token).toHaveClass('cm-field-chip-shared');
    expect(token?.textContent).toBe('[Average order value]');
    expect(token?.querySelector('.cm-field-chip-glyph')).toBeNull();
  });

  it('goes in from the suggestions as from the Formulas tab', async () => {
    const drafts: FormulaDraft[] = [];
    render(
      <FormulaEditor
        open
        columns={columns}
        savedFormulas={[
          { name: 'Average order value', expression: 'SUM([Cost]) / 12', oid: 'formula-1' },
        ]}
        onChange={(draft) => drafts.push(draft)}
        onCancel={vi.fn()}
      />,
    );

    const items = await suggestionsAfter('[Ave');
    expect(items.map(labelOf)).toEqual(['Average order value']);
    expect(items[0].querySelector('.cm-suggestion-shared')).not.toBeNull();
    // CodeMirror takes no pick in the first 75 ms after it opens the list.
    await new Promise((resolve) => setTimeout(resolve, 100));
    items[0].dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));

    // A reference to the saved formula, as the Formulas tab registers it.
    await waitFor(() =>
      expect(sharedFormulaOidOf(drafts.at(-1)?.context['Average order value'])).toBe('formula-1'),
    );
    expect(drafts.at(-1)?.expression).toBe('[Average order value]');
    expect(chip('Average order value')).toHaveClass('cm-field-chip-shared');
  });

  it('flattens a shared formula in place, bringing its own context with it', async () => {
    const { user, drafts } = setupShared();

    await user.click(getChip('Average order value'));
    expect(await screen.findByText('Revenue over the twelve months.')).toBeInTheDocument();
    await user.click(screen.getByText('Detach'));

    // Bracketed, because `SUM(x) / 12 * 1.1` would otherwise re-associate against the `* 1.1`.
    expect(drafts.at(-1)?.expression).toBe('(SUM([Total Revenue]) / 12) * 1.1');
    // Its inner token still resolves — the definition's context came along.
    expect(drafts.at(-1)?.context['Total Revenue']).toHaveProperty('aggregation', 'sum');
  });

  it('keeps the formula’s other tokens as they were when one is detached', async () => {
    const drafts: FormulaDraft[] = [];
    const revenue = createAttribute({
      name: 'Revenue',
      type: 'numeric-attribute',
      expression: '[Commerce.Revenue]',
      dataSource,
    });
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="[Total Cost] + [AOV]"
        defaultContext={{
          'Total Cost': measureFactory.sum(cost, 'Total Cost'),
          AOV: measureFactory.customFormula('AOV', 'SUM([Total Revenue]) / 12', {
            'Total Revenue': measureFactory.sum(revenue, 'Total Revenue'),
          }),
        }}
        savedFormulas={[
          {
            name: 'AOV',
            expression: 'SUM([Total Revenue]) / 12',
            description: 'Revenue over the year.',
            oid: 'formula-1',
          },
        ]}
        onChange={(draft) => drafts.push(draft)}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup();

    await user.click(getChip('AOV'));
    expect(await screen.findByText('Revenue over the year.')).toBeInTheDocument();
    await user.click(screen.getByText('Detach'));

    expect(drafts.at(-1)?.expression).toBe('[Total Cost] + (SUM([Total Revenue]) / 12)');
    expect(drafts.at(-1)?.context['Total Cost']).toHaveProperty('aggregation', 'sum');
  });

  it('gives an inner token a free name when the formula reads that name as another column', async () => {
    const drafts: FormulaDraft[] = [];
    const productsCost = createAttribute({
      name: 'Cost',
      type: 'numeric-attribute',
      expression: '[Products.Cost]',
      dataSource,
    });
    const ordersCost = createAttribute({
      name: 'Cost 1',
      type: 'numeric-attribute',
      expression: '[Orders.Cost 1]',
      dataSource,
    });
    render(
      <FormulaEditor
        open
        columns={[
          ...columns,
          { name: 'Cost 1', type: 'numeric', table: 'Orders', element: ordersCost },
        ]}
        defaultExpression="[Cost] + [AOV]"
        defaultContext={{
          AOV: measureFactory.customFormula('AOV', 'SUM([Cost]) / 12', { Cost: productsCost }),
        }}
        savedFormulas={[
          {
            name: 'AOV',
            expression: 'SUM([Cost]) / 12',
            description: 'Products cost over the year.',
            oid: 'formula-1',
          },
        ]}
        onChange={(draft) => drafts.push(draft)}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup();

    await user.click(getChip('AOV'));
    expect(await screen.findByText('Products cost over the year.')).toBeInTheDocument();
    await user.click(screen.getByText('Detach'));

    // The user's own [Cost] still reads the Commerce column; the inlined one reads Products, under a
    // name no column has.
    expect(drafts.at(-1)?.expression).toBe('[Cost] + (SUM([Cost 2]) / 12)');
    expect(drafts.at(-1)?.context['Cost 2']).toHaveProperty('expression', '[Products.Cost]');
    expect(drafts.at(-1)?.context.Cost).toBeUndefined();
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

  it('gives an inner token a free name when a rename still holds that name', async () => {
    const drafts: FormulaDraft[] = [];
    const revenue = createAttribute({
      name: 'Revenue',
      type: 'numeric-attribute',
      expression: '[Commerce.Revenue]',
      dataSource,
    });
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="[Cost] + [AOV]"
        defaultContext={{
          AOV: measureFactory.customFormula('AOV', 'SUM([Amount]) / 12', { Amount: revenue }),
        }}
        savedFormulas={[
          {
            name: 'AOV',
            expression: 'SUM([Amount]) / 12',
            description: 'Revenue over the year.',
            oid: 'formula-1',
          },
        ]}
        onChange={(draft) => drafts.push(draft)}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup();

    // Cost renamed to Amount, then taken out of the formula: the rename still holds the name.
    await user.click(getChip('Cost'));
    const field = screen.getByLabelText('Rename this token');
    await user.clear(field);
    await user.type(field, 'Amount');
    await user.tab();
    const view = EditorView.findFromDOM(document.querySelector('.cm-editor') as HTMLElement);
    act(() => view?.dispatch({ changes: { from: 0, to: '[Amount] + '.length } }));
    expect(drafts.at(-1)?.expression).toBe('[AOV]');

    await user.click(getChip('AOV'));
    expect(await screen.findByText('Revenue over the year.')).toBeInTheDocument();
    await user.click(screen.getByText('Detach'));

    // The inlined token reads Revenue under a free name, not the renamed Cost.
    expect(drafts.at(-1)?.expression).toContain('SUM([Amount 1]) / 12');
    expect(drafts.at(-1)?.context['Amount 1']).toHaveProperty('expression', '[Commerce.Revenue]');
  });
});
