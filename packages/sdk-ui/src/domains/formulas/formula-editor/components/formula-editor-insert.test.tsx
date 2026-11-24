import { createAttribute } from '@sisense/sdk-data';
import { render, screen } from '@testing-library/react';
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

vi.setConfig({ testTimeout: 15_000 });

const quantity = createAttribute({
  name: 'Quantity',
  type: 'numeric-attribute',
  expression: '[Commerce.Quantity]',
  dataSource: { title: 'Sample ECommerce', live: false },
});
const columns: FormulaColumn[] = [
  { name: 'Quantity', type: 'numeric', table: 'Commerce', element: quantity },
];

/** Opens the editor for the output type and clicks CASE in the Functions list. */
const insertCase = async (outputType: 'measure' | 'calculatedDimension') => {
  const drafts: FormulaDraft[] = [];
  render(
    <FormulaEditor
      open
      columns={columns}
      outputType={outputType}
      onChange={(draft) => drafts.push(draft)}
    />,
  );
  const user = userEvent.setup({ delay: null });
  // The panel opens on Columns.
  await user.click(screen.getByRole('tab', { name: 'Functions' }));
  const row = screen.getAllByText('CASE')[0].closest('button');
  if (!row) throw new Error('expected a CASE row in the Functions list');
  await user.click(row);
  return drafts.at(-1)?.expression;
};

describe('FormulaEditor: a function clicked in the list', () => {
  it('goes in as CASE and a space in a calculated dimension, as Fusion inserts it', async () => {
    expect(await insertCase('calculatedDimension')).toBe('CASE ');
  });

  it('goes in as CASE and a space in a measure too, since CASE takes no parentheses', async () => {
    expect(await insertCase('measure')).toBe('CASE ');
  });
});
