import { createAttribute, measureFactory } from '@sisense/sdk-data';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { FormulaColumn } from '../types';
import { FormulaEditor } from './formula-editor';

vi.mock('../hooks/use-formula-ai', () => ({
  useFormulaAi: () => ({ isAvailable: false, generate: vi.fn(), explain: vi.fn() }),
}));
vi.mock('../hooks/use-server-validation', () => ({
  useServerValidation: () => ({ isValidating: false, serverDiagnostic: null }),
}));
vi.mock('./results-preview', () => ({ ResultsPreview: () => null }));

/*
 * Each test drives a large, heavily styled tree through several user interactions, a few hundred
 * ms locally but several times that on a busy CI runner. The tests are kept cheap; this is the
 * backstop against the default 5s limit.
 */
vi.setConfig({ testTimeout: 15_000 });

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
const totalCost = { 'Total Cost': measureFactory.sum(cost, 'Total Cost') };

describe('FormulaEditor steps', () => {
  it('saves to shared formulas in a step of its own frame, and Back finds the formula as it was', async () => {
    const onSaveSharedFormula = vi.fn();
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="[Total Cost] / 1000"
        defaultContext={totalCost}
        onSaveSharedFormula={onSaveSharedFormula}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });

    await user.click(screen.getByRole('button', { name: /save to shared formula/i }));

    // One dialog — the editor's own — now titled by the step, with the editor's body out of view.
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByText('Save to shared formulas')).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Back to the formula' }));

    expect(screen.queryByText('Save to shared formulas')).toBeNull();
    expect(screen.getByRole('tablist')).toBeInTheDocument();
    expect(document.querySelector('[data-chip="Total Cost"]')).not.toBeNull();
    expect(onSaveSharedFormula).not.toHaveBeenCalled();
  });

  it('saves with the name given in the step', async () => {
    const onSaveSharedFormula = vi.fn();
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="[Total Cost] / 1000"
        defaultContext={totalCost}
        onSaveSharedFormula={onSaveSharedFormula}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });

    await user.click(screen.getByRole('button', { name: /save to shared formula/i }));
    // The name is the subject, not the keystrokes: paste it in one input event.
    await user.click(screen.getByLabelText(/name/i));
    await user.paste('Cost in thousands');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSaveSharedFormula).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Cost in thousands', expression: '[Total Cost] / 1000' }),
    );
    expect(screen.queryByText('Save to shared formulas')).toBeNull();
  });

  it('updates a shared formula in a step from its edit session', async () => {
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="[Total Cost] / 1000"
        defaultContext={totalCost}
        savedFormulas={[{ name: 'Cost per unit', expression: 'SUM([Cost]) / 12', oid: 'f1' }]}
        onUpdateSharedFormula={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });

    await user.click(screen.getByRole('tab', { name: 'Formulas' }));
    await user.hover(screen.getByText('Cost per unit'));
    await user.click(screen.getByLabelText(/actions for cost per unit/i));
    await user.click(await screen.findByText('Edit'));
    await user.click(screen.getByRole('button', { name: /update shared formula/i }));

    expect(screen.getByText('Editing “Cost per unit”')).toBeInTheDocument();
    expect(screen.getByLabelText(/name/i)).toHaveValue('Cost per unit');
    expect(screen.getByRole('button', { name: /update shared formula/i })).toBeInTheDocument();
  });

  it('reads an edit session as a path, and Back returns to the formula it was opened from', async () => {
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="[Total Cost] / 1000"
        defaultContext={totalCost}
        savedFormulas={[{ name: 'Cost per unit', expression: 'SUM([Cost]) / 12', oid: 'f1' }]}
        onUpdateSharedFormula={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });

    await user.click(screen.getByRole('tab', { name: 'Formulas' }));
    await user.hover(screen.getByText('Cost per unit'));
    await user.click(screen.getByLabelText(/actions for cost per unit/i));
    expect(screen.queryByText('Insert into formula')).toBeNull();
    await user.click(await screen.findByText('Edit'));

    // `← Edit Formula › Editing “Cost per unit”`
    expect(screen.getByText('Edit Formula')).toBeInTheDocument();
    expect(screen.getByText('Editing “Cost per unit”')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Back to your formula' }));

    expect(screen.queryByText('Editing “Cost per unit”')).toBeNull();
    expect(screen.getByText('Edit Formula')).toBeInTheDocument();
    expect(document.querySelector('[data-chip="Total Cost"]')).not.toBeNull();
  });

  it('goes one level up on each Escape: the step, the edit session, then the dialog', async () => {
    const onCancel = vi.fn();
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="[Total Cost] / 1000"
        defaultContext={totalCost}
        savedFormulas={[{ name: 'Cost per unit', expression: 'SUM([Cost]) / 12', oid: 'f1' }]}
        onUpdateSharedFormula={vi.fn()}
        onCancel={onCancel}
      />,
    );
    const user = userEvent.setup({ delay: null });

    await user.click(screen.getByRole('tab', { name: 'Formulas' }));
    await user.hover(screen.getByText('Cost per unit'));
    await user.click(screen.getByLabelText(/actions for cost per unit/i));
    // The row menu closes on its own Escape, and nothing else does.
    await user.keyboard('{Escape}');
    expect(screen.queryByText('Edit')).toBeNull();
    expect(onCancel).not.toHaveBeenCalled();

    await user.click(screen.getByLabelText(/actions for cost per unit/i));
    await user.click(await screen.findByText('Edit'));
    await user.click(screen.getByRole('button', { name: /update shared formula/i }));
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByLabelText(/name/i)).toBeNull();
    expect(screen.getByText('Editing “Cost per unit”')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByText('Editing “Cost per unit”')).toBeNull();
    expect(onCancel).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  describe('a shared formula in the formula', () => {
    const costPerUnit = measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 12', {
      Cost: cost,
    });
    const savedFormulas = [
      { name: 'Cost per unit', expression: 'SUM([Cost]) / 12', oid: 'f1', measure: costPerUnit },
    ];
    const contextItem = (onSubmit: ReturnType<typeof vi.fn>) =>
      onSubmit.mock.calls[0][0].jaql().jaql.context['[Cost per unit]'];

    it('leaves the editor as a reference to it when picked from the list', async () => {
      const onSubmit = vi.fn();
      render(
        <FormulaEditor
          open
          columns={columns}
          savedFormulas={savedFormulas}
          onSubmit={onSubmit}
          onCancel={vi.fn()}
        />,
      );
      const user = userEvent.setup({ delay: null });

      await user.click(screen.getByRole('tab', { name: 'Formulas' }));
      await user.click(screen.getByText('Cost per unit'));
      await user.click(screen.getByRole('button', { name: 'OK' }));

      expect(contextItem(onSubmit)).toMatchObject({ formula: 'SUM([Cost]) / 12', oid: 'f1' });
    });

    it('reads by the same token every time it is added, with no number after the name', async () => {
      render(
        <FormulaEditor
          open
          columns={columns}
          savedFormulas={savedFormulas}
          onSubmit={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      const user = userEvent.setup({ delay: null });

      await user.click(screen.getByRole('tab', { name: 'Formulas' }));
      await user.click(screen.getByRole('button', { name: 'Cost per unit' }));
      await user.click(screen.getByRole('button', { name: 'Cost per unit' }));

      const chips = [...document.querySelectorAll('[data-chip]')].map((chip) =>
        chip.getAttribute('data-chip'),
      );
      expect(chips).toEqual(['Cost per unit', 'Cost per unit']);
    });

    it('takes a name with parentheses as a name', async () => {
      render(
        <FormulaEditor
          open
          columns={columns}
          savedFormulas={[
            { name: 'Cost per unit (new name)', expression: 'SUM([Cost]) / 12', oid: 'f2' },
          ]}
          onSubmit={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      const user = userEvent.setup({ delay: null });

      await user.click(screen.getByRole('tab', { name: 'Formulas' }));
      await user.click(screen.getByText('Cost per unit (new name)'));

      expect(document.querySelector('[data-chip="Cost per unit (new name)"]')).not.toBeNull();
      expect(screen.queryByText(/unknown function/i)).toBeNull();
      expect(screen.getByRole('button', { name: 'OK' })).toBeEnabled();
    });

    it('leaves it as a reference also when it came in as a copy, with the formula', async () => {
      const onSubmit = vi.fn();
      render(
        <FormulaEditor
          open
          columns={columns}
          defaultExpression="[Cost per unit] * 2"
          defaultContext={{ 'Cost per unit': costPerUnit }}
          savedFormulas={savedFormulas}
          onSubmit={onSubmit}
          onCancel={vi.fn()}
        />,
      );

      const user = userEvent.setup({ delay: null });
      await user.click(screen.getByRole('button', { name: 'OK' }));

      expect(contextItem(onSubmit)).toMatchObject({ oid: 'f1' });
    });
  });
});
