import { EditorView } from '@codemirror/view';
import {
  type CalculatedMeasure,
  createAttribute,
  type Filter,
  isRankingFilter,
  type Measure,
  measureFactory,
} from '@sisense/sdk-data';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { RankingMeasureHost } from '@/domains/filters/components/filter-editor-popover/types';

import { referenceSharedFormula } from '../core/shared-formula-reference';
import type { FormulaColumn, FormulaDraft } from '../types';
import { FormulaEditor } from './formula-editor';

vi.mock('../hooks/use-formula-ai', () => ({
  useFormulaAi: () => ({ isAvailable: false, generate: vi.fn(), explain: vi.fn() }),
}));
vi.mock('../hooks/use-server-validation', () => ({
  useServerValidation: () => ({ isValidating: false, serverDiagnostic: null }),
}));
vi.mock('./results-preview', () => ({ ResultsPreview: () => null }));
// Manage on a shared formula: nothing uses it, and the user may delete it.
vi.mock('../hooks/use-formula-usage', () => ({
  useFormulaUsage: () => ({ usage: { total: 0, unknown: false, groups: [] }, isLoading: false }),
}));
vi.mock('../hooks/use-formula-permissions', () => ({
  useFormulaPermissions: () => ({ canEdit: true, canDelete: true, isLoading: false }),
}));

// The filter editor and the data browser are CSDK's own and tested with them; here the filter
// editor only has to hand its Ranked by field to the editor, and the data browser a pick or fx.
vi.mock('@/domains/filters/components/filter-editor-popover/filter-editor', async () => {
  const { useState } = await import('react');
  const { filterFactory } = await import('@sisense/sdk-data');
  return {
    FilterEditor: ({
      filter,
      onChange,
      rankingMeasureHost,
    }: {
      filter: Filter;
      onChange: (filter: Filter | null) => void;
      rankingMeasureHost: RankingMeasureHost;
    }) => {
      const [rankedBy, setRankedBy] = useState<Measure | null>(null);
      return (
        <>
          <span>Ranked by: {rankedBy?.name ?? 'nothing yet'}</span>
          <button
            type="button"
            onClick={() =>
              rankingMeasureHost.pick({
                current: rankedBy,
                dataSources: ['Sample ECommerce'],
                onPick: (measure) => {
                  setRankedBy(measure);
                  onChange(filterFactory.topRanking(filter.attribute, measure, 10));
                },
              })
            }
          >
            The Ranked by field
          </button>
        </>
      );
    },
  };
});
vi.mock('@/domains/data-browser/add-measure-popover/add-measure-data-browser', async () => {
  const { createAttribute: attribute, measureFactory } = await import('@sisense/sdk-data');
  const quantity = attribute({
    name: 'Quantity',
    type: 'numeric-attribute',
    expression: '[Commerce.Quantity]',
  });
  return {
    AddMeasureDataBrowser: ({
      onMeasureCreated,
      onCreateFormula,
      selectedMeasure,
    }: {
      onMeasureCreated: (measure: Measure) => void;
      onCreateFormula?: () => void;
      selectedMeasure?: Measure | null;
    }) => (
      <>
        <span>Marked: {selectedMeasure?.name ?? 'nothing'}</span>
        {onCreateFormula && (
          <button type="button" onClick={onCreateFormula}>
            fx
          </button>
        )}
        <button
          type="button"
          onClick={() => onMeasureCreated(measureFactory.sum(quantity, 'Total Quantity'))}
        >
          Quantity
        </button>
      </>
    ),
  };
});

const dataSource = { title: 'Sample ECommerce', live: false };
const cost = createAttribute({
  name: 'Cost',
  type: 'numeric-attribute',
  expression: '[Commerce.Cost]',
  dataSource,
});
const brand = createAttribute({
  name: 'Brand',
  type: 'text-attribute',
  expression: '[Brand.Brand]',
  dataSource,
});
const columns: FormulaColumn[] = [
  { name: 'Cost', type: 'numeric', table: 'Commerce', element: cost },
  { name: 'Brand', type: 'text', table: 'Brand', element: brand },
];

/** Opens the editor on `COUNT([Brand])`, then the filter step of its `[Brand]` token. */
const openBrandFilter = async () => {
  const drafts: FormulaDraft[] = [];
  const onCancel = vi.fn();
  render(
    <FormulaEditor
      open
      columns={columns}
      dataSource="Sample ECommerce"
      defaultExpression="COUNT([Brand])"
      onChange={(draft) => drafts.push(draft)}
      onCancel={onCancel}
    />,
  );
  const user = userEvent.setup({ delay: null });
  const chip = document.querySelector<HTMLElement>('[data-chip="Brand"]');
  if (!chip) throw new Error('expected a chip for "Brand"');
  await user.click(chip);
  await user.click(await screen.findByRole('button', { name: 'Add filter' }));
  return { user, drafts, onCancel };
};

/** Types into the formula of the level on top, the last one in the frame. */
const typeInTopFormula = (text: string) => {
  const editors = document.querySelectorAll<HTMLElement>('.cm-editor');
  const view = EditorView.findFromDOM(editors[editors.length - 1]);
  if (!view) throw new Error('expected an editor');
  act(() => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } }));
};

const crumb = (label: string) => screen.getByRole('button', { name: label });
const FOLD = 'Show the levels in between';

/** Goes to a level above: by its crumb, or under `…` when the path folds it. */
const goTo = async (user: ReturnType<typeof userEvent.setup>, label: string) => {
  const shown = screen.queryByRole('button', { name: label });
  if (shown) return user.click(shown);
  await user.click(screen.getByRole('button', { name: FOLD }));
  return user.click(screen.getByRole('menuitem', { name: label }));
};

/** The keyboard is in Ranked by: on its body, around the data browser. */
const expectFocusInRankedBy = () =>
  expect(document.activeElement).toContainElement(screen.getByText(/^Marked:/));

describe('FormulaEditor: a token filter ranked by a field or a formula', () => {
  it('opens Ranked by as a level of the frame, and a field picked there ranks the filter', async () => {
    const { user, drafts } = await openBrandFilter();

    await user.click(screen.getByRole('button', { name: 'The Ranked by field' }));

    // One dialog, now at Ranked by, under the filter it ranks for.
    expect(screen.getByRole('dialog', { name: 'Rank by' })).toBeInTheDocument();
    expect(crumb('Brand filter')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'The Ranked by field' })).toBeNull();
    // The keyboard is in Ranked by, not on the field it hid.
    expectFocusInRankedBy();

    await user.click(screen.getByRole('button', { name: 'Quantity' }));

    expect(screen.getByRole('dialog', { name: 'Brand filter' })).toBeInTheDocument();
    expect(screen.getByText('Ranked by: Total Quantity')).toBeInTheDocument();
    // The keyboard is back on the field that opened Ranked by.
    expect(screen.getByRole('button', { name: 'The Ranked by field' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    const filter = drafts.at(-1)?.columnFilters?.Brand;
    expect(filter && isRankingFilter(filter) && filter.measure.name).toBe('Total Quantity');
    // The funnel on the chip says what the filter is, as a query definition chip does: the value
    // alone, as the chip already names the column, and the measure as the user wrote its name.
    expect(screen.getByTitle('Top 10 by Total Quantity')).toBeInTheDocument();
  });

  // Two editors, one over the other: a slow CI node needs more than the default 15 s.
  it('ranks by a formula made one level up, which Ranked by shows to edit or replace', async () => {
    const { user, drafts } = await openBrandFilter();
    await user.click(screen.getByRole('button', { name: 'The Ranked by field' }));
    await user.click(screen.getByRole('button', { name: 'fx' }));

    // The editor again, one level up: the path says what the formula is for.
    expect(screen.getByRole('dialog', { name: 'Create new formula' })).toBeInTheDocument();
    // `… › Rank by`: the levels below the parent fold.
    expect(crumb(FOLD)).toBeInTheDocument();
    expect(crumb('Rank by')).toBeInTheDocument();

    typeInTopFormula('SUM([Cost]) / 2');
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    // OK hands the formula to Ranked by, and the filter is on top again.
    expect(screen.getByRole('dialog', { name: 'Brand filter' })).toBeInTheDocument();
    expect(screen.getByText('Ranked by: SUM([Cost]) / 2')).toBeInTheDocument();
    // The outer formula is as it was.
    expect(drafts.at(-1)?.expression).toBe('COUNT([Brand])');

    // Pressing the field again opens Ranked by, the formula over the fields, to edit it from there.
    await user.click(screen.getByRole('button', { name: 'The Ranked by field' }));
    expect(screen.getByRole('dialog', { name: 'Rank by' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Ranked by' })).toHaveTextContent('SUM([Cost]) / 2');
    await user.click(screen.getByRole('button', { name: 'Edit ranking formula' }));
    expect(screen.getByRole('dialog', { name: 'Edit formula' })).toBeInTheDocument();
    expect(crumb('Rank by')).toBeInTheDocument();
    const editors = document.querySelectorAll('.cm-editor');
    expect(
      EditorView.findFromDOM(editors[editors.length - 1] as HTMLElement)?.state.doc.toString(),
    ).toBe('SUM([Cost]) / 2');

    // Back at Ranked by, a field picked replaces the formula.
    await user.click(crumb('Rank by'));
    await user.click(screen.getByRole('button', { name: 'Quantity' }));
    expect(screen.getByRole('dialog', { name: 'Brand filter' })).toBeInTheDocument();
    expect(screen.getByText('Ranked by: Total Quantity')).toBeInTheDocument();
  }, 30000);

  // Two editors, one over the other, twice: a slow CI node needs more than the default 15 s.
  it('goes one level down on Escape, straight to a level from its crumb, and closes on ×', async () => {
    const { user, onCancel } = await openBrandFilter();
    await user.click(screen.getByRole('button', { name: 'The Ranked by field' }));
    // Escape at once goes one level down, to the filter, and no further.
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Brand filter' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'The Ranked by field' }));
    await user.click(screen.getByRole('button', { name: 'fx' }));
    typeInTopFormula('SUM([Cost])');

    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Rank by' })).toBeInTheDocument();
    // Nothing was picked: what was typed is dropped. The keyboard is back in Ranked by.
    expect(screen.getByText('Marked: nothing')).toBeInTheDocument();
    expectFocusInRankedBy();

    await user.click(screen.getByRole('button', { name: 'fx' }));
    await goTo(user, 'Your formula');
    expect(screen.getByRole('dialog', { name: 'Edit formula' })).toBeInTheDocument();
    expect(screen.getByRole('tablist')).toBeInTheDocument();
    expect(screen.queryByText(/Ranked by:/)).toBeNull();

    const chip = document.querySelector<HTMLElement>('[data-chip="Brand"]');
    if (!chip) throw new Error('expected a chip for "Brand"');
    await user.click(chip);
    await user.click(await screen.findByRole('button', { name: 'Add filter' }));
    await user.click(screen.getByRole('button', { name: 'The Ranked by field' }));
    await user.click(screen.getByRole('button', { name: 'fx' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  }, 30000);

  it('keeps Your formula for a formula opened with a definition, even under the Create heading', async () => {
    render(
      <FormulaEditor
        open
        heading="Create new formula"
        columns={columns}
        dataSource="Sample ECommerce"
        defaultExpression="COUNT([Brand])"
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });
    const chip = document.querySelector<HTMLElement>('[data-chip="Brand"]');
    if (!chip) throw new Error('expected a chip for "Brand"');
    await user.click(chip);
    await user.click(await screen.findByRole('button', { name: 'Add filter' }));
    await user.click(screen.getByRole('button', { name: 'The Ranked by field' }));
    await user.click(screen.getByRole('button', { name: FOLD }));

    expect(screen.getByRole('menuitem', { name: 'Your formula' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'New formula' })).toBeNull();
  });

  it('keeps Your formula for a formula whose heading says new, as Manage passes a name', async () => {
    render(
      <FormulaEditor
        open
        heading="New customers"
        columns={columns}
        dataSource="Sample ECommerce"
        defaultExpression="COUNT([Brand])"
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });
    const chip = document.querySelector<HTMLElement>('[data-chip="Brand"]');
    if (!chip) throw new Error('expected a chip for "Brand"');
    await user.click(chip);
    await user.click(await screen.findByRole('button', { name: 'Add filter' }));
    await user.click(screen.getByRole('button', { name: 'The Ranked by field' }));
    await user.click(screen.getByRole('button', { name: FOLD }));

    expect(screen.getByRole('menuitem', { name: 'Your formula' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'New formula' })).toBeNull();
  });

  it('names the formula New formula for a host’s Create heading in any language, opened empty', async () => {
    render(
      <FormulaEditor
        open
        // Fusion's own Create New Formula, as its German UI says it.
        heading="Neue Formel erstellen"
        columns={columns}
        dataSource="Sample ECommerce"
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });
    typeInTopFormula('COUNT([Brand])');
    const chip = await waitFor(() => {
      const found = document.querySelector<HTMLElement>('[data-chip="Brand"]');
      if (!found) throw new Error('expected a chip for "Brand"');
      return found;
    });
    await user.click(chip);
    await user.click(await screen.findByRole('button', { name: 'Add filter' }));
    await user.click(screen.getByRole('button', { name: 'The Ranked by field' }));
    await user.click(screen.getByRole('button', { name: FOLD }));

    expect(screen.getByRole('menuitem', { name: 'New formula' })).toBeInTheDocument();
  });

  it('names a filter after its token, an underscore read as a space', async () => {
    const brandName = createAttribute({
      name: 'Brand_Name',
      type: 'text-attribute',
      expression: '[Brand.Brand_Name]',
      dataSource,
    });
    render(
      <FormulaEditor
        open
        columns={[{ name: 'Brand_Name', type: 'text', table: 'Brand', element: brandName }]}
        dataSource="Sample ECommerce"
        defaultExpression="COUNT([Brand_Name])"
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });
    const chip = document.querySelector<HTMLElement>('[data-chip="Brand_Name"]');
    if (!chip) throw new Error('expected a chip for "Brand_Name"');
    await user.click(chip);
    await user.click(await screen.findByRole('button', { name: 'Add filter' }));

    expect(screen.getByRole('dialog', { name: 'Brand Name filter' })).toBeInTheDocument();
  });

  // Two editors, one over the other: a slow CI node needs more than the default 15 s.
  it('lets go of a shared formula deleted in the formula for Ranked by, in the formula under it too', async () => {
    const costPerUnit = referenceSharedFormula(
      measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 12', { Cost: cost }),
      'f1',
    );
    const onSubmit = vi.fn();
    const onDeleteSharedFormula = vi.fn();
    render(
      <FormulaEditor
        open
        columns={columns}
        dataSource="Sample ECommerce"
        defaultExpression="[Cost per unit] + COUNT([Brand])"
        defaultContext={{ 'Cost per unit': costPerUnit }}
        savedFormulas={[{ name: 'Cost per unit', expression: 'SUM([Cost]) / 12', oid: 'f1' }]}
        onDeleteSharedFormula={onDeleteSharedFormula}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });
    const chip = document.querySelector<HTMLElement>('[data-chip="Brand"]');
    if (!chip) throw new Error('expected a chip for "Brand"');
    await user.click(chip);
    await user.click(await screen.findByRole('button', { name: 'Add filter' }));
    await user.click(screen.getByRole('button', { name: 'The Ranked by field' }));
    await user.click(screen.getByRole('button', { name: 'fx' }));

    // Deleted from Manage of the formula for Ranked by.
    await user.click(screen.getByRole('tab', { name: 'Formulas' }));
    const panel = screen.getByRole('tabpanel');
    await user.hover(within(panel).getByText('Cost per unit'));
    await user.click(within(panel).getByRole('button', { name: 'Manage Cost per unit' }));
    await user.click(screen.getByRole('button', { name: 'Delete formula' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Manage Cost per unit' })).toBeNull(),
    );
    expect(onDeleteSharedFormula).toHaveBeenCalledTimes(1);

    // The user's formula, under it, reads the definition too.
    await goTo(user, 'Your formula');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
    expect(measure.expression).toBe('(SUM([Cost]) / 12) + COUNT([Brand])');
    expect(JSON.stringify(measure.jaql())).not.toContain('"oid"');
  }, 30000);

  // An edit session, then two editors over it: a slow CI node needs more than the default 15 s.
  it('lets go of a shared formula deleted from Ranked by in an edit session, in the formula it holds aside', async () => {
    const costPerUnit = referenceSharedFormula(
      measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 12', { Cost: cost }),
      'f1',
    );
    const onSubmit = vi.fn();
    render(
      <FormulaEditor
        open
        columns={columns}
        dataSource="Sample ECommerce"
        defaultExpression="[Cost per unit] * 2"
        defaultContext={{ 'Cost per unit': costPerUnit }}
        savedFormulas={[
          { name: 'Cost per unit', expression: 'SUM([Cost]) / 12', oid: 'f1' },
          { name: 'Brand count', expression: 'COUNT([Brand])', oid: 'f2' },
        ]}
        onUpdateSharedFormula={vi.fn()}
        onDeleteSharedFormula={vi.fn()}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });
    const manage = async (name: string) => {
      await user.click(screen.getByRole('tab', { name: 'Formulas' }));
      const panel = screen.getByRole('tabpanel');
      await user.hover(within(panel).getByText(name));
      await user.click(within(panel).getByRole('button', { name: `Manage ${name}` }));
    };

    // Edit shared formula on "Brand count", which holds the user's formula aside.
    await manage('Brand count');
    await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
    // Its Brand filter ranked by a new formula, from whose Manage "Cost per unit" is deleted.
    const chip = document.querySelector<HTMLElement>('[data-chip="Brand"]');
    if (!chip) throw new Error('expected a chip for "Brand"');
    await user.click(chip);
    await user.click(await screen.findByRole('button', { name: 'Add filter' }));
    await user.click(screen.getByRole('button', { name: 'The Ranked by field' }));
    await user.click(screen.getByRole('button', { name: 'fx' }));
    await manage('Cost per unit');
    await user.click(screen.getByRole('button', { name: 'Delete formula' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Manage Cost per unit' })).toBeNull(),
    );

    // Back on the user's own formula: it reads the definition as well.
    await goTo(user, 'Your formula');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
    expect(measure.expression).toBe('(SUM([Cost]) / 12) * 2');
    expect(JSON.stringify(measure.jaql())).not.toContain('"oid"');
  }, 30000);
});
