import { createAttribute } from '@sisense/sdk-data';
import { render, screen, within } from '@testing-library/react';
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
vi.mock('../hooks/use-formula-usage', () => ({
  useFormulaUsage: () => ({
    usage: { total: 0, unknown: false, groups: [] },
    isLoading: false,
  }),
}));

vi.setConfig({ testTimeout: 15_000 });

const cost = createAttribute({
  name: 'Cost',
  type: 'numeric-attribute',
  expression: '[Commerce.Cost]',
  dataSource: { title: 'Sample ECommerce', live: false },
});
const columns: FormulaColumn[] = [
  { name: 'Cost', type: 'numeric', table: 'Commerce', element: cost },
];
const costPerUnit = { name: 'Cost per unit', expression: 'SUM([Cost]) / 12', oid: 'f1' };

describe('FormulaEditor: a shared formula’s card', () => {
  it('opens Manage for the formula from the card’s own Manage', async () => {
    render(
      <FormulaEditor
        open
        columns={columns}
        savedFormulas={[costPerUnit]}
        onUpdateSharedFormula={vi.fn()}
        onDeleteSharedFormula={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole('tab', { name: 'Formulas' }));

    await user.hover(screen.getByRole('button', { name: 'Cost per unit' }));
    // The card opens once the pointer has rested on the row.
    const card = await screen.findByRole('dialog', { name: 'Cost per unit' }, { timeout: 2000 });
    await user.click(within(card).getByRole('button', { name: 'Manage' }));

    expect(screen.getByRole('region', { name: 'Manage Cost per unit' })).toBeInTheDocument();
    expect(card).not.toBeInTheDocument();
  });

  it('opens the card and inserts from anywhere on the row, its icon included', async () => {
    render(
      <FormulaEditor
        open
        columns={columns}
        savedFormulas={[costPerUnit]}
        onUpdateSharedFormula={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole('tab', { name: 'Formulas' }));
    // The icon sits beside the name's button, on the row.
    const name = screen.getByRole('button', { name: 'Cost per unit' });
    const icon = name.parentElement?.querySelector('svg');
    if (!icon) throw new Error('The row has no icon');

    // The icon, not the name: the row's edge was dead before.
    await user.hover(icon);
    expect(
      await screen.findByRole('dialog', { name: 'Cost per unit' }, { timeout: 2000 }),
    ).toBeInTheDocument();

    await user.click(icon);
    expect(document.querySelector('[data-chip="Cost per unit"]')).not.toBeNull();
  });

  it('keeps Manage beside the name, not inside it, and Manage does not insert', async () => {
    render(
      <FormulaEditor
        open
        columns={columns}
        savedFormulas={[costPerUnit]}
        onUpdateSharedFormula={vi.fn()}
        onDeleteSharedFormula={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole('tab', { name: 'Formulas' }));
    const name = screen.getByRole('button', { name: 'Cost per unit' });
    await user.hover(name);

    // Manage is the name's sibling, not a control inside it.
    const manage = screen.getByRole('button', { name: 'Manage Cost per unit', hidden: true });
    expect(name.contains(manage)).toBe(false);
    await user.click(manage);
    expect(document.querySelector('[data-chip="Cost per unit"]')).toBeNull();
    expect(screen.getByRole('region', { name: 'Manage Cost per unit' })).toBeInTheDocument();
  });

  it('inserts when Enter is pressed on the name', async () => {
    render(
      <FormulaEditor
        open
        columns={columns}
        savedFormulas={[costPerUnit]}
        onUpdateSharedFormula={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole('tab', { name: 'Formulas' }));

    screen.getByRole('button', { name: 'Cost per unit' }).focus();
    await user.keyboard('{Enter}');

    expect(document.querySelector('[data-chip="Cost per unit"]')).not.toBeNull();
  });
});
