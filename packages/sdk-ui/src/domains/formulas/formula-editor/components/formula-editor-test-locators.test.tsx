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

const quantity = createAttribute({
  name: 'Quantity',
  type: 'numeric-attribute',
  expression: '[Commerce.Quantity]',
  dataSource: { title: 'Sample ECommerce', live: false },
});
const columns: FormulaColumn[] = [
  { name: 'Quantity', type: 'numeric', table: 'Commerce', element: quantity },
];

// The e2e suites of the host apps locate the editor by these; renaming one breaks them.
describe('FormulaEditor: test locators', () => {
  it('marks the dialog, the formula input, the status, the footer and the catalog, each row by its name', async () => {
    render(
      <FormulaEditor
        open
        columns={columns}
        outputType="measure"
        savedFormulas={[{ name: 'Cost per unit', expression: 'SUM([Quantity]) / 12', oid: 'f1' }]}
        onChange={vi.fn()}
        onSaveSharedFormula={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });

    expect(screen.getByRole('dialog')).toHaveAttribute('data-testid', 'csdk-formula-editor-root');
    expect(screen.getByTestId('csdk-formula-editor-input')).toHaveAttribute(
      'contenteditable',
      'true',
    );
    expect(screen.getByTestId('csdk-formula-editor-status-empty')).toBeInTheDocument();
    expect(screen.getByTestId('csdk-formula-editor-apply-button')).toHaveTextContent('Apply');
    expect(screen.getByTestId('csdk-formula-editor-save-shared-button')).toBeInTheDocument();
    // The panel opens on Columns.
    expect(screen.getByTestId('csdk-formula-editor-column-group')).toHaveTextContent('Commerce');
    expect(screen.getByTestId('csdk-formula-editor-column-row')).toHaveTextContent('Quantity');
    // Rows repeat, so each carries its name: a locator needs no translated text to pick one.
    expect(screen.getByTestId('csdk-formula-editor-column-group')).toHaveAttribute(
      'data-name',
      'Commerce',
    );
    expect(screen.getByTestId('csdk-formula-editor-column-row')).toHaveAttribute(
      'data-name',
      'Quantity',
    );

    expect(screen.getByTestId('csdk-formula-editor-search-input')).toHaveAttribute(
      'placeholder',
      'Search columns',
    );

    // A column goes in as a chip, the formula is valid, and its save step has a Back button.
    await user.click(screen.getByTestId('csdk-formula-editor-column-row'));
    expect(screen.getByTestId('csdk-formula-editor-token')).toHaveAttribute(
      'data-chip',
      'Total Quantity',
    );
    expect(screen.getByTestId('csdk-formula-editor-status-valid')).toBeInTheDocument();
    // Footer buttons are found in their view: the view has its own id, the button's id names the
    // action and repeats from view to view.
    const editor = screen.getByTestId('csdk-formula-editor-editor-view');
    expect(within(editor).getByTestId('csdk-formula-editor-apply-button')).toBeEnabled();
    await user.click(within(editor).getByTestId('csdk-formula-editor-save-shared-button'));

    // The step stands in for the editor, which stays in the page, hidden.
    const shared = screen.getByTestId('csdk-formula-editor-shared-view');
    expect(editor).not.toBeVisible();
    expect(shared).toBeVisible();
    expect(within(shared).getByTestId('csdk-formula-editor-save-button')).toBeInTheDocument();
    await user.click(within(shared).getByTestId('csdk-formula-editor-back-button'));
    expect(editor).toBeVisible();
    expect(screen.queryByTestId('csdk-formula-editor-shared-view')).not.toBeInTheDocument();

    // The title bar's Back has its own id, apart from the footer's.
    await user.click(screen.getByTestId('csdk-formula-editor-save-shared-button'));
    await user.click(screen.getByTestId('csdk-formula-editor-header-back-button'));

    await user.click(screen.getByTestId('csdk-formula-editor-tab-functions'));

    expect(
      screen.getAllByTestId('csdk-formula-editor-function-row').map((row) => row.dataset.name),
    ).toContain('SUM');

    await user.click(screen.getByRole('tab', { name: 'Formulas' }));

    expect(screen.getByTestId('csdk-formula-editor-shared-formula-row')).toHaveAttribute(
      'data-name',
      'Cost per unit',
    );
  });
});
