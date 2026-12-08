import {
  type CalculatedMeasure,
  createAttribute,
  filterFactory,
  measureFactory,
} from '@sisense/sdk-data';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { referenceSharedFormula, sharedFormulaOidOf } from '../core/shared-formula-reference';
import type { FormulaColumn } from '../types';
import { FormulaEditor, replaceTokenAt } from './formula-editor';

vi.mock('../hooks/use-formula-ai', () => ({
  useFormulaAi: () => ({ isAvailable: false, generate: vi.fn(), explain: vi.fn() }),
}));
vi.mock('../hooks/use-server-validation', () => ({
  useServerValidation: () => ({ isValidating: false, serverDiagnostic: null }),
}));
vi.mock('./results-preview', () => ({ ResultsPreview: () => null }));

const cost = createAttribute({
  name: 'Cost',
  type: 'numeric-attribute',
  expression: '[Commerce.Cost]',
  dataSource: { title: 'Sample ECommerce', live: false },
});
const columns: FormulaColumn[] = [
  { name: 'Cost', type: 'numeric', table: 'Commerce', element: cost },
];
const salesEu = { name: 'Sales [EU]', expression: 'SUM([Cost]) * 2', oid: 'f1' };
/** "Sales [EU]" as a widget brings it in: a reference, under the name the Fusion wrapper gives it. */
const salesEuEntry = referenceSharedFormula(
  measureFactory.customFormula('Sales [EU]', 'SUM([Cost]) * 2', { Cost: cost }),
  'f1',
);

const chip = (name: string) => document.querySelector(`[data-chip="${name}"]`);

const submitted = async (onSubmit: ReturnType<typeof vi.fn>) => {
  await userEvent.setup({ delay: null }).click(screen.getByRole('button', { name: 'Apply' }));
  return onSubmit.mock.calls[0][0] as CalculatedMeasure;
};

describe('FormulaEditor: square brackets in a name', () => {
  it('inserts a shared formula under its own name, and sends it under a key without brackets', async () => {
    const onSubmit = vi.fn();
    render(
      <FormulaEditor
        open
        columns={columns}
        savedFormulas={[salesEu]}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole('tab', { name: 'Formulas' }));
    await user.click(screen.getByRole('button', { name: 'Sales [EU]' }));

    expect(chip('Sales [EU]')).not.toBeNull();
    const measure = await submitted(onSubmit);
    expect(measure.expression).toBe('[Sales (EU)]');
    expect(sharedFormulaOidOf(measure.context['[Sales (EU)]'])).toBe('f1');
  });

  it('binds the token a host sends under a name with brackets', async () => {
    const onSubmit = vi.fn();
    render(
      <FormulaEditor
        open
        columns={columns}
        savedFormulas={[salesEu]}
        defaultExpression="[Sales [EU]] * 2"
        defaultContext={{ 'Sales [EU]': salesEuEntry }}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    expect(chip('Sales [EU]')).not.toBeNull();
    const measure = await submitted(onSubmit);
    expect(measure.expression).toBe('[Sales (EU)] * 2');
    expect(sharedFormulaOidOf(measure.context['[Sales (EU)]'])).toBe('f1');
  });

  it('reads a name whose brackets do not nest with parentheses, so the token still binds', async () => {
    const onSubmit = vi.fn();
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="[Sales [EU] * 2"
        defaultContext={{ 'Sales [EU': salesEuEntry }}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    expect(chip('Sales (EU')).not.toBeNull();
    const measure = await submitted(onSubmit);
    expect(measure.expression).toBe('[Sales (EU] * 2');
    expect(sharedFormulaOidOf(measure.context['[Sales (EU]'])).toBe('f1');
  });

  it('reads a shared formula with no id picked again by the token it already has', async () => {
    render(
      <FormulaEditor
        open
        columns={columns}
        savedFormulas={[{ name: 'Margin [EU', expression: 'SUM([Cost]) / 2' }]}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole('tab', { name: 'Formulas' }));
    await user.click(screen.getByRole('button', { name: 'Margin [EU' }));
    await user.click(screen.getByRole('button', { name: 'Margin [EU' }));

    // One formula, one name: the second pick adds no numbered copy.
    const chips = [...document.querySelectorAll<HTMLElement>('[data-chip]')].map(
      (c) => c.dataset.chip,
    );
    expect(chips).toEqual(['Margin (EU', 'Margin (EU']);
  });

  it.each([
    // user-event reads `[[` as a typed `[`.
    ['Cost [[x]', 'Cost [x]', '[Cost (x)] * 2'],
    ['Cost [[x', 'Cost (x', '[Cost (x] * 2'],
  ])(
    'renames a token to %s: the chip reads %s and the formula goes out as %s',
    async (typed, chipName, sent) => {
      const onSubmit = vi.fn();
      render(
        <FormulaEditor
          open
          columns={columns}
          defaultExpression="[Cost] * 2"
          onSubmit={onSubmit}
          onCancel={vi.fn()}
        />,
      );
      const user = userEvent.setup({ delay: null });
      await user.click(chip('Cost') as HTMLElement);
      const field = screen.getByLabelText('Rename this token');
      await user.clear(field);
      await user.type(field, typed);
      await user.tab();

      expect(chip(chipName)).not.toBeNull();
      expect((await submitted(onSubmit)).expression).toBe(sent);
    },
  );

  it('moves a token’s filter with it on a rename, not counting the name inside another token', async () => {
    const dataSource = { title: 'Sample ECommerce', live: false };
    const eu = createAttribute({
      name: 'EU',
      type: 'numeric-attribute',
      expression: '[C.EU]',
      dataSource,
    });
    const sales = createAttribute({
      name: 'Sales [EU]',
      type: 'numeric-attribute',
      expression: '[C.Sales]',
      dataSource,
    });
    const onSubmit = vi.fn();
    render(
      <FormulaEditor
        open
        columns={[
          { name: 'EU', type: 'numeric', table: 'C', element: eu },
          { name: 'Sales [EU]', type: 'numeric', table: 'C', element: sales },
        ]}
        defaultExpression="SUM([Sales [EU]]) + SUM([EU])"
        defaultColumnFilters={{ EU: filterFactory.greaterThan(eu, 1) }}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });
    await user.click(chip('EU') as HTMLElement);
    const field = screen.getByLabelText('Rename this token');
    await user.clear(field);
    await user.type(field, 'Region');
    await user.tab();

    expect((await submitted(onSubmit)).expression).toBe(
      'SUM([Sales (EU)]) + (SUM([Region]), [csdkFilter0])',
    );
  });

  it('keeps a host name that needs parentheses clear of a column already holding that name', async () => {
    const onSubmit = vi.fn();
    const odd = createAttribute({
      name: 'Sales (EU',
      type: 'numeric-attribute',
      expression: '[Commerce.Odd]',
      dataSource: { title: 'Sample ECommerce', live: false },
    });
    render(
      <FormulaEditor
        open
        columns={[
          ...columns,
          { name: 'Sales (EU', type: 'numeric', table: 'Commerce', element: odd },
        ]}
        defaultExpression="[Sales [EU] + [Sales (EU]"
        defaultContext={{ 'Sales [EU': salesEuEntry }}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    const measure = await submitted(onSubmit);
    expect(measure.expression).toBe('[Sales (EU 1] + [Sales (EU]');
    expect(sharedFormulaOidOf(measure.context['[Sales (EU 1]'])).toBe('f1');
    expect(measure.context['[Sales (EU]']).toBe(odd);
  });

  it('opens a shared formula whose own token name does not nest with that name in parentheses', async () => {
    const onUpdateSharedFormula = vi.fn();
    const measure = measureFactory.customFormula('Margin', 'SUM([Cost [EU]) * 2', {
      'Cost [EU': cost,
    });
    render(
      <FormulaEditor
        open
        columns={columns}
        savedFormulas={[{ name: 'Margin', expression: 'SUM([Cost [EU]) * 2', oid: 'f2', measure }]}
        onUpdateSharedFormula={onUpdateSharedFormula}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole('tab', { name: 'Formulas' }));
    await user.hover(screen.getByText('Margin'));
    await user.click(screen.getByRole('button', { name: 'Manage Margin' }));
    await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));

    // The token binds, as it does in the user's own formula, and saves under that name.
    expect(chip('Cost (EU')).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    const [, saved] = onUpdateSharedFormula.mock.calls[0];
    expect(saved.expression).toBe('SUM([Cost (EU]) * 2');
    expect(saved.measure.context['[Cost (EU]']).toBe(cost);
  });
});

describe('replaceTokenAt', () => {
  it('renames a whole token, never a name inside another token', () => {
    expect(replaceTokenAt('[Sales [EU]] + [EU]', 15, 'EU', 'Region')).toBe(
      '[Sales [EU]] + [Region]',
    );
    // Not at `from` any more: the first whole token of that name.
    expect(replaceTokenAt('[Sales [EU]] + [EU]', 99, 'EU', 'Region')).toBe(
      '[Sales [EU]] + [Region]',
    );
  });
});
