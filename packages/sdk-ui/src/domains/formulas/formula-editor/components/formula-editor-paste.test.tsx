import { EditorView } from '@codemirror/view';
import { type CalculatedMeasure, createAttribute } from '@sisense/sdk-data';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { sharedFormulaOidOf } from '../core/shared-formula-reference';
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
  useFormulaUsage: () => ({ usage: { total: 0, unknown: false, groups: [] }, isLoading: false }),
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
const costPerUnit = { name: 'Cost per unit', expression: 'SUM([Cost]) / 12', oid: 'f1' };

/** Pastes into the formula — at `at`, or at the caret — as CodeMirror puts a paste in. */
const paste = (text: string, at?: number) => {
  const dom = document.querySelector<HTMLElement>('.cm-editor');
  const view = dom && EditorView.findFromDOM(dom);
  if (!view) throw new Error('expected the formula editor');
  act(() => {
    if (at !== undefined) view.dispatch({ selection: { anchor: at } });
    view.dispatch({ ...view.state.replaceSelection(text), userEvent: 'input.paste' });
  });
};

/** The measure Apply hands over. */
const applied = async (onSubmit: ReturnType<typeof vi.fn>) => {
  await userEvent.setup({ delay: null }).click(screen.getByRole('button', { name: 'Apply' }));
  const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
  return measure;
};

describe('FormulaEditor: a formula pasted from another formula', () => {
  it('reads a shared formula it names as that formula, and keeps it a reference', async () => {
    const onSubmit = vi.fn();
    render(
      <FormulaEditor
        open
        columns={columns}
        savedFormulas={[costPerUnit]}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    paste('[Cost per unit] * 2');

    // The name reads as the shared formula, as one the Formulas tab puts in.
    await waitFor(() =>
      expect(document.querySelector('[data-chip="Cost per unit"]')).not.toBeNull(),
    );
    const measure = await applied(onSubmit);
    expect(measure.expression).toBe('[Cost per unit] * 2');
    expect(sharedFormulaOidOf(measure.context['[Cost per unit]'])).toBe('f1');
  });

  it('binds nothing by a name pasted into a text value', async () => {
    const formula = "IF([Cost per unit] > 0, '', '')";
    render(
      <FormulaEditor
        open
        columns={columns}
        savedFormulas={[costPerUnit]}
        defaultExpression={formula}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    paste('[Cost per unit]', formula.indexOf("''") + 1);

    // What a paste binds is registered after it, and the chips redraw after that.
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    // The token typed before the paste still names nothing: no shared formula was pasted.
    expect(document.querySelector('[data-chip="Cost per unit"]')).toBeNull();
  });

  it('keeps a name a column has as that column, though a shared formula has it too', async () => {
    const onSubmit = vi.fn();
    render(
      <FormulaEditor
        open
        columns={columns}
        savedFormulas={[{ name: 'Cost', expression: 'SUM([Cost]) * 2', oid: 'f2' }]}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    paste('SUM([Cost])');

    await waitFor(() => expect(document.querySelector('[data-chip="Cost"]')).not.toBeNull());
    const measure = await applied(onSubmit);
    expect(sharedFormulaOidOf(measure.context['[Cost]'])).toBeUndefined();
    expect(measure.context['[Cost]']).toMatchObject({ expression: '[Commerce.Cost]' });
  });

  it('reads a pasted name with square brackets as the shared formula that has it', async () => {
    const onSubmit = vi.fn();
    render(
      <FormulaEditor
        open
        columns={columns}
        savedFormulas={[
          { name: 'Sales [EU]', expression: 'SUM([Cost]) * 2', oid: 'f2' },
          { name: 'Margin [EU', expression: 'SUM([Cost]) / 2', oid: 'f3' },
        ]}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    // A name whose brackets do not nest comes as the token the Formulas tab puts it in as.
    paste('[Sales [EU]] + [Margin (EU]');

    await waitFor(() => expect(document.querySelector('[data-chip="Margin (EU"]')).not.toBeNull());
    expect(document.querySelector('[data-chip="Sales [EU]"]')).not.toBeNull();
    const measure = await applied(onSubmit);
    expect(measure.expression).toBe('[Sales (EU)] + [Margin (EU]');
    expect(sharedFormulaOidOf(measure.context['[Sales (EU)]'])).toBe('f2');
    expect(sharedFormulaOidOf(measure.context['[Margin (EU]'])).toBe('f3');
  });

  it('reads a pasted name as the shared formula named so exactly, before one whose token it is', async () => {
    const onSubmit = vi.fn();
    render(
      <FormulaEditor
        open
        columns={columns}
        savedFormulas={[
          { name: 'Margin [EU', expression: 'SUM([Cost]) / 2', oid: 'f3' },
          { name: 'Margin (EU', expression: 'SUM([Cost]) / 3', oid: 'f4' },
        ]}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    paste('[Margin (EU]');

    await waitFor(() => expect(document.querySelector('[data-chip="Margin (EU"]')).not.toBeNull());
    const measure = await applied(onSubmit);
    expect(sharedFormulaOidOf(measure.context['[Margin (EU]'])).toBe('f4');
  });
});
