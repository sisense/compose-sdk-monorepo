import { startCompletion } from '@codemirror/autocomplete';
import { undo } from '@codemirror/commands';
import { EditorView, showTooltip } from '@codemirror/view';
import {
  type CalculatedMeasure,
  createAttribute,
  createDateDimension,
  filterFactory,
  measureFactory,
} from '@sisense/sdk-data';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { FormulaUsage } from '../core/formula-usage';
import { referenceSharedFormula, sharedFormulaOidOf } from '../core/shared-formula-reference';
import type { FormulaColumn, FormulaDiagnostic, FormulaDraft } from '../types';
import { FormulaEditor, OpenFormulaEditor } from './formula-editor';

vi.mock('../hooks/use-formula-ai', () => ({
  useFormulaAi: () => ({ isAvailable: false, generate: vi.fn(), explain: vi.fn() }),
}));
// What the server says of the formula: nothing, unless a test has it turn the formula down, keep
// checking it, or name its type.
const server = vi.hoisted(
  (): { diagnostic: FormulaDiagnostic | null; validating: boolean; dataType?: string } => ({
    diagnostic: null,
    validating: false,
  }),
);
vi.mock('../hooks/use-server-validation', () => ({
  useServerValidation: () => ({
    isValidating: server.validating,
    serverDiagnostic: server.diagnostic,
    dataType: server.dataType,
  }),
}));
beforeEach(() => {
  server.diagnostic = null;
  server.validating = false;
  server.dataType = undefined;
});
// The measure the results preview is given, render by render.
/** Goes to a level above: by its crumb, or under `…` when the path folds it. */
const goTo = async (user: ReturnType<typeof userEvent.setup>, label: string) => {
  const shown = screen.queryByRole('button', { name: label });
  if (shown) return user.click(shown);
  await user.click(screen.getByRole('button', { name: 'Show the levels in between' }));
  return user.click(screen.getByRole('menuitem', { name: label }));
};

const preview = vi.hoisted(() => ({ measures: [] as unknown[] }));
vi.mock('./results-preview', () => ({
  ResultsPreview: (props: { measure: unknown }) => {
    preview.measures.push(props.measure);
    return null;
  },
}));

// What references the shared formula under management, as the instance would answer.
const references = vi.hoisted((): { usage: FormulaUsage } => ({
  usage: { total: 0, unknown: false, groups: [] },
}));
vi.mock('../hooks/use-formula-usage', () => ({
  useFormulaUsage: () => ({ usage: references.usage, isLoading: false }),
}));
// What the user may do with the formula under management, as the instance would answer.
const permissions = vi.hoisted(() => ({
  current: { canEdit: true, canDelete: true, isLoading: false },
  asked: [] as (string | undefined)[],
}));
vi.mock('../hooks/use-formula-permissions', () => ({
  useFormulaPermissions: (oid: string | undefined) => {
    permissions.asked.push(oid);
    return permissions.current;
  },
}));
beforeEach(() => {
  permissions.current = { canEdit: true, canDelete: true, isLoading: false };
  permissions.asked = [];
});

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
const date = createDateDimension({
  name: 'Date',
  expression: '[Commerce.Date (Calendar)]',
  dataSource,
});
/** A date as a calculated dimension reads it, so as its host stores it: the raw column. */
const rawDate = {
  jaql: {
    title: 'Date',
    dim: '[Commerce.Date (Calendar)]',
    datatype: 'datetime',
    table: 'Commerce',
    column: 'Date',
  },
};
/** The JAQL a host stores for the formula's `[Date]`. */
const dateIn = (measure: unknown) => (measure as CalculatedMeasure).context['[Date]'].jaql();
/** A catalogue of one function, for its cards. */
const sumOnly = [
  {
    name: 'SUM',
    displayName: 'Sum',
    group: 'statistical' as const,
    signatures: [{ params: '([numeric field])' }],
    description: 'Adds up the values.',
  },
];

/** The editor the formula is typed in: the only one on screen outside Manage. */
const typedFormula = () => {
  const dom = document.querySelector<HTMLElement>('.cm-editor');
  const view = dom && EditorView.findFromDOM(dom);
  if (!view) throw new Error('expected the formula editor');
  return view;
};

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

    await user.click(screen.getByRole('button', { name: /save as shared/i }));

    // One dialog — the editor's own — now titled by the step, with the editor's body out of view.
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByText('Save as shared', { selector: 'div' })).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Back to the formula' }));

    expect(screen.queryByText('Save as shared', { selector: 'div' })).toBeNull();
    expect(screen.getByRole('tablist')).toBeInTheDocument();
    expect(document.querySelector('[data-chip="Total Cost"]')).not.toBeNull();
    // The keyboard is back in the formula, not on the page under the removed step.
    expect(document.querySelector('.cm-content')).toHaveFocus();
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

    await user.click(screen.getByRole('button', { name: /save as shared/i }));
    // The name is the subject, not the keystrokes: paste it in one input event.
    await user.click(screen.getByLabelText(/name/i));
    await user.paste('Cost in thousands');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSaveSharedFormula).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Cost in thousands', expression: '[Total Cost] / 1000' }),
    );
    // The step closes once the host's save settles, a promise after the click.
    await waitFor(() =>
      expect(screen.queryByText('Save as shared', { selector: 'div' })).toBeNull(),
    );
  });

  it.each([
    [
      'its data source',
      { title: 'Sample ECommerce', type: 'elasticube' as const },
      'A formula named “Room-Patient” already exists in Sample ECommerce.',
    ],
    ['no data source', undefined, 'A formula named “Room-Patient” already exists.'],
  ])(
    'says under Name that the name is taken when the instance answers 409, with %s',
    async (_, dataSource, message) => {
      // As the Sisense HTTP client rejects: its message names only the status, given as text.
      const conflict = Object.assign(new Error('Request failed with status 409 Conflict.'), {
        status: '409',
      });
      render(
        <FormulaEditor
          open
          columns={columns}
          dataSource={dataSource}
          defaultExpression="[Total Cost] / 1000"
          defaultContext={totalCost}
          onSaveSharedFormula={vi.fn(() => Promise.reject(conflict))}
          onCancel={vi.fn()}
        />,
      );
      const user = userEvent.setup({ delay: null });

      await user.click(screen.getByRole('button', { name: /save as shared/i }));
      await user.click(screen.getByLabelText(/name/i));
      await user.paste('Room-Patient');
      await user.click(screen.getByRole('button', { name: 'Save' }));

      expect(await screen.findByText(message)).toBeVisible();
      expect(screen.getByLabelText(/name/i)).toHaveAttribute('aria-invalid', 'true');
      expect(screen.queryByText(/status 409/)).toBeNull();
    },
  );

  it('puts the saved shared formula in place of the formula, as a reference, and Undo takes it back', async () => {
    const onSubmit = vi.fn();
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="[Total Cost] / 1000"
        defaultContext={totalCost}
        onSaveSharedFormula={() => Promise.resolve({ oid: 'cost-k' })}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });

    await user.click(screen.getByRole('button', { name: /save as shared/i }));
    await user.click(screen.getByLabelText(/name/i));
    await user.paste('Cost in thousands');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(typedFormula().state.doc.toString()).toBe('[Cost in thousands]'));
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
    const token = measure.context['[Cost in thousands]'] as CalculatedMeasure;
    expect(measure.expression).toBe('[Cost in thousands]');
    expect(sharedFormulaOidOf(token)).toBe('cost-k');
    expect(token).toMatchObject({ name: 'Cost in thousands', expression: '[Total Cost] / 1000' });

    act(() => {
      undo(typedFormula());
    });
    expect(typedFormula().state.doc.toString()).toBe('[Total Cost] / 1000');
  });

  it('gives the new formula a token of its own when a copy in the formula has its name, which Undo keeps', async () => {
    const onSubmit = vi.fn();
    // A shared formula that came in as a copy, with no id, as a widget's formula brings one in.
    const margin = measureFactory.customFormula('Margin', 'SUM([Cost]) * 0.2', { Cost: cost });
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="[Margin] / 1000"
        defaultContext={{ Margin: margin }}
        onSaveSharedFormula={() => Promise.resolve({ oid: 'margin-k' })}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });

    await user.click(screen.getByRole('button', { name: /save as shared/i }));
    await user.click(screen.getByLabelText(/name/i));
    await user.paste('Margin');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(typedFormula().state.doc.toString()).toBe('[Margin 1]'));
    act(() => {
      undo(typedFormula());
    });
    expect(typedFormula().state.doc.toString()).toBe('[Margin] / 1000');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    // The copy still reads as it did: the formula is not divided twice.
    const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
    const token = measure.context['[Margin]'] as CalculatedMeasure;
    expect(token.expression).toBe('SUM([Cost]) * 0.2');
    expect(sharedFormulaOidOf(token)).toBeUndefined();
  });

  it('keeps the formula as it is when the host answers a save with no id', async () => {
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="[Total Cost] / 1000"
        defaultContext={totalCost}
        onSaveSharedFormula={() => Promise.resolve()}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });

    await user.click(screen.getByRole('button', { name: /save as shared/i }));
    await user.click(screen.getByLabelText(/name/i));
    await user.paste('Cost in thousands');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(screen.getByRole('tablist')).toBeInTheDocument());
    expect(document.querySelector('[data-chip="Total Cost"]')).not.toBeNull();
    expect(document.querySelector('[data-chip="Cost in thousands"]')).toBeNull();
  });

  it('saves a calculated dimension’s shared formula as what it is, so it is listed where it was made', async () => {
    const onSaveSharedFormula = vi.fn();
    render(
      <FormulaEditor
        open
        columns={columns}
        outputType="calculatedDimension"
        defaultExpression="[Cost]"
        onSaveSharedFormula={onSaveSharedFormula}
        onCancel={vi.fn()}
      />,
    );
    const user = userEvent.setup({ delay: null });

    await user.click(screen.getByRole('button', { name: /save as shared/i }));
    await user.click(screen.getByLabelText(/name/i));
    await user.paste('Cost as it is');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSaveSharedFormula).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Cost as it is', outputType: 'calculatedDimension' }),
    );
  });

  describe('a calculated dimension’s date', () => {
    const nextDay = (props: Partial<React.ComponentProps<typeof FormulaEditor>>) =>
      render(
        <FormulaEditor
          open
          columns={[
            ...columns,
            { name: 'Date', type: 'datetime', table: 'Commerce', element: date },
          ]}
          outputType="calculatedDimension"
          defaultExpression="ADDDAYS([Date], 1)"
          onCancel={vi.fn()}
          {...props}
        />,
      );

    it('is checked and applied as the raw column, not its year', async () => {
      const onSubmit = vi.fn();
      nextDay({ onSubmit });

      // What the preview is given is what the server checks.
      expect(dateIn(preview.measures.at(-1))).toEqual(rawDate);
      await userEvent.setup({ delay: null }).click(screen.getByRole('button', { name: 'Apply' }));
      const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
      expect(dateIn(measure)).toEqual(rawDate);
    });

    it('is saved to shared formulas as the raw column', async () => {
      const onSaveSharedFormula = vi.fn();
      nextDay({ onSaveSharedFormula });
      const user = userEvent.setup({ delay: null });

      await user.click(screen.getByRole('button', { name: /save as shared/i }));
      await user.click(screen.getByLabelText(/name/i));
      await user.paste('Next day');
      await user.click(screen.getByRole('button', { name: 'Save' }));

      expect(dateIn(onSaveSharedFormula.mock.calls[0][0].measure)).toEqual(rawDate);
    });
  });

  it('previews the same measure when the host renames the formula, and submits the new name', async () => {
    const onSubmit = vi.fn();
    const editor = (defaultTitle: string) => (
      <FormulaEditor
        open
        columns={columns}
        defaultTitle={defaultTitle}
        defaultExpression="[Total Cost] / 1000"
        defaultContext={totalCost}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />
    );
    const { rerender } = render(editor('Cost'));
    const previewed = preview.measures.at(-1);
    expect(previewed).toBeTruthy();

    rerender(editor('Cost in thousands'));

    // The same measure: its query does not run again.
    expect(preview.measures.at(-1)).toBe(previewed);
    await userEvent.setup({ delay: null }).click(screen.getByRole('button', { name: 'Apply' }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Cost in thousands' }),
      expect.anything(),
    );
  });

  it('keeps Apply off while the server checks the formula, whose type the host saves', () => {
    server.validating = true;
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="[Total Cost] / 1000"
        defaultContext={totalCost}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
  });

  it('hands onSubmit the type the server reads the formula as', async () => {
    server.dataType = 'datetime';
    const onSubmit = vi.fn();
    render(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="[Total Cost] / 1000"
        defaultContext={totalCost}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    await userEvent.setup({ delay: null }).click(screen.getByRole('button', { name: 'Apply' }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ dataType: 'datetime' }),
    );
  });

  describe('shared formula management', () => {
    const costPerUnit = {
      name: 'Cost per unit',
      expression: 'SUM([Cost]) / 12',
      oid: 'f1',
      description: 'Cost spread over the year.',
      aiContext: 'Use for unit economics.',
    };
    const margin = { name: 'Margin', expression: 'SUM([Cost]) * 0.2', oid: 'f2' };
    const twoPlaces: FormulaUsage = {
      total: 2,
      unknown: false,
      groups: [
        {
          key: 'widgets',
          items: [{ name: 'Revenue by brand' }, { name: 'AOV trend' }],
        },
      ],
    };

    const setupManagement = (props: Partial<React.ComponentProps<typeof FormulaEditor>> = {}) => {
      const handlers = {
        onUpdateSharedFormula: vi.fn(),
        onDeleteSharedFormula: vi.fn(),
        onCancel: vi.fn(),
      };
      const editor = (next: Partial<React.ComponentProps<typeof FormulaEditor>>) => (
        <FormulaEditor
          open
          columns={columns}
          defaultExpression="[Total Cost] / 1000"
          defaultContext={totalCost}
          savedFormulas={[costPerUnit, margin]}
          {...handlers}
          {...props}
          {...next}
        />
      );
      const { rerender } = render(editor({}));
      return {
        ...handlers,
        user: userEvent.setup({ delay: null }),
        /** Renders the editor again with other props, as a host does. */
        rerenderWith: (next: Partial<React.ComponentProps<typeof FormulaEditor>>) =>
          rerender(editor(next)),
      };
    };

    /** Opens Manage for "Cost per unit" from its row in the Formulas tab. */
    const openManage = async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(screen.getByRole('tab', { name: 'Formulas' }));
      await user.hover(screen.getByText('Cost per unit'));
      await user.click(screen.getByRole('button', { name: 'Manage Cost per unit' }));
    };
    const manageView = () => screen.queryByRole('region', { name: 'Manage Cost per unit' });
    /** Opens Manage for "Cost per unit" from the Formulas tab, while the formula has a chip of it too. */
    const openManageInTab = async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(screen.getByRole('tab', { name: 'Formulas' }));
      const panel = screen.getByRole('tabpanel');
      await user.hover(within(panel).getByText('Cost per unit'));
      await user.click(within(panel).getByRole('button', { name: 'Manage Cost per unit' }));
    };
    /** The formula as a widget brings it in: a copy of "Cost per unit", named by its title. */
    const usingCostPerUnit = {
      defaultExpression: '[Cost per unit] * 2',
      defaultContext: {
        'Cost per unit': measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 12', {
          Cost: cost,
        }),
      },
    };
    /** Edit details, a new name, Save, and back to the user's formula. */
    const renameInDetails = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
      await user.click(screen.getByRole('button', { name: 'Edit details' }));
      const field = screen.getByRole('textbox', { name: 'Name' });
      await user.clear(field);
      await user.type(field, name);
      await user.click(screen.getByRole('button', { name: 'Save' }));
      await waitFor(() =>
        expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument(),
      );
      await user.click(screen.getByRole('button', { name: 'Back to your formula' }));
    };
    /** Edit shared formula, the definition replaced, Save, and back to the user's formula. */
    const redefineInEdit = async (user: ReturnType<typeof userEvent.setup>, text: string) => {
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
      const view = formulaView();
      act(() => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } }));
      await user.click(screen.getByRole('button', { name: 'Save' }));
      await screen.findByRole('region', { name: /^Manage / });
      await user.click(screen.getByRole('button', { name: 'Back to your formula' }));
    };
    /** The formula the user types in: Manage shows its formula in a read-only editor. */
    const formulaView = () => {
      const view = [...document.querySelectorAll<HTMLElement>('.cm-editor')]
        .map((element) => EditorView.findFromDOM(element))
        .find((editor) => editor?.state.facet(EditorView.editable));
      if (!view) throw new Error('expected an editable formula editor');
      return view;
    };
    const append = (text: string) => {
      const view = formulaView();
      act(() => view.dispatch({ changes: { from: view.state.doc.length, insert: text } }));
    };

    beforeEach(() => {
      references.usage = { total: 0, unknown: false, groups: [] };
    });

    it('opens Manage from the row, and Back returns to the formula as it was', async () => {
      references.usage = twoPlaces;
      const { user } = setupManagement();

      await openManage(user);

      // `← Edit formula › Cost per unit`, in place of the editor's body.
      expect(manageView()).toBeInTheDocument();
      expect(screen.queryByRole('tablist')).toBeNull();
      // The formula in the editor itself, read only, its tokens chips as in Edit shared formula.
      expect(manageView()?.querySelector('.cm-content')).toHaveAttribute(
        'contenteditable',
        'false',
      );
      expect(manageView()?.querySelector('[data-chip="Cost"]')).not.toBeNull();
      expect(screen.getByText('Cost spread over the year.')).toBeInTheDocument();
      expect(screen.getByText('Use for unit economics.')).toBeInTheDocument();
      expect(screen.getByText('Revenue by brand')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Back to your formula' }));

      expect(manageView()).toBeNull();
      expect(document.querySelector('[data-chip="Total Cost"]')).not.toBeNull();
    });

    it('edits the formula in the full editor, and saves the definition under its own details', async () => {
      references.usage = twoPlaces;
      const { onUpdateSharedFormula, user } = setupManagement();

      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));

      // `← Edit formula › Cost per unit › Edit shared formula`, on Columns, with the reach in the footer.
      expect(screen.getByText('Edit formula', { selector: 'div' })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: 'Columns' })).toHaveAttribute('aria-selected', 'true');
      expect(screen.getByText('Changes apply to all 2 places that use it')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Save' }));

      expect(onUpdateSharedFormula).toHaveBeenCalledWith(
        'f1',
        expect.objectContaining({
          name: 'Cost per unit',
          expression: 'SUM([Cost]) / 12',
          description: 'Cost spread over the year.',
          aiContext: 'Use for unit economics.',
          measure: expect.anything(),
        }),
      );
      expect(await screen.findByRole('region', { name: 'Manage Cost per unit' })).toBeVisible();
    });

    it("gives the user's formula the definition Edit shared formula saved, as Fusion's own editor does", async () => {
      const onSubmit = vi.fn();
      const { user } = setupManagement({
        defaultExpression: '[Cost per unit] * 2',
        // As a widget's formula comes in: a copy of the shared formula, named by its title.
        defaultContext: {
          'Cost per unit': measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 12', {
            Cost: cost,
          }),
        },
        onSubmit,
      });

      // The formula's chip reads "Cost per unit" too: the row is found in the Formulas tab.
      await user.click(screen.getByRole('tab', { name: 'Formulas' }));
      const panel = screen.getByRole('tabpanel');
      await user.hover(within(panel).getByText('Cost per unit'));
      await user.click(within(panel).getByRole('button', { name: 'Manage Cost per unit' }));
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
      // From a twelfth of the cost to a quarter of it.
      const view = formulaView();
      act(() =>
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: 'SUM([Cost]) / 4' },
        }),
      );
      await user.click(screen.getByRole('button', { name: 'Save' }));
      await screen.findByRole('region', { name: 'Manage Cost per unit' });
      await user.click(screen.getByRole('button', { name: 'Back to your formula' }));
      await user.click(screen.getByRole('button', { name: 'Apply' }));

      const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
      const token = measure.context['[Cost per unit]'] as CalculatedMeasure;
      expect(measure.expression).toBe('[Cost per unit] * 2');
      expect(token.expression).toBe('SUM([Cost]) / 4');
      expect(token.description).toBe(costPerUnit.description);
      expect(sharedFormulaOidOf(token)).toBe('f1');
    });

    it('gives the token the type the server read its saved definition as', async () => {
      server.dataType = 'datetime';
      const onSubmit = vi.fn();
      const { user } = setupManagement({ ...usingCostPerUnit, onSubmit });

      await openManageInTab(user);
      await redefineInEdit(user, 'SUM([Cost]) / 4');
      await user.click(screen.getByRole('button', { name: 'Apply' }));

      const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
      expect(measure.context['[Cost per unit]']).toHaveProperty('datatype', 'datetime');
    });

    it('keeps a name the user gave the token, and gives it the saved definition', async () => {
      const onSubmit = vi.fn();
      const { user } = setupManagement({ ...usingCostPerUnit, onSubmit });
      await user.click(document.querySelector('[data-chip="Cost per unit"]') as HTMLElement);
      const field = screen.getByLabelText('Rename this token');
      await user.clear(field);
      await user.type(field, 'Mine');
      await user.tab();

      await openManageInTab(user);
      await redefineInEdit(user, 'SUM([Cost]) / 4');
      await user.click(screen.getByRole('button', { name: 'Apply' }));

      const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
      expect(measure.expression).toBe('[Mine] * 2');
      expect((measure.context['[Mine]'] as CalculatedMeasure).expression).toBe('SUM([Cost]) / 4');
    });

    it('numbers the renamed token when a column holds the new name', async () => {
      const onSubmit = vi.fn();
      const { user } = setupManagement({ ...usingCostPerUnit, onSubmit });

      await openManageInTab(user);
      await renameInDetails(user, 'Cost');
      await user.click(screen.getByRole('button', { name: 'Apply' }));

      const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
      expect(measure.expression).toBe('[Cost 1] * 2');
      expect(Object.keys(measure.context)).toEqual(['[Cost 1]']);
    });

    it('keeps square brackets in the new name inside the editor, and sends it without them', async () => {
      const onSubmit = vi.fn();
      const { user } = setupManagement({ ...usingCostPerUnit, onSubmit });

      await openManageInTab(user);
      // user-event reads `[[` as a typed `[`.
      await renameInDetails(user, 'Unit [[cost]');

      expect(document.querySelector('[data-chip="Unit [cost]"]')).not.toBeNull();
      await user.click(screen.getByRole('button', { name: 'Apply' }));
      const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
      expect(measure.expression).toBe('[Unit (cost)] * 2');
      expect(Object.keys(measure.context)).toEqual(['[Unit (cost)]']);
    });

    it('leaves a token of another shared formula under the old name alone', async () => {
      const onSubmit = vi.fn();
      const other = referenceSharedFormula(
        measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 2', { Cost: cost }),
        'f9',
      );
      const { user } = setupManagement({
        defaultExpression: '[Cost per unit] * 2',
        defaultContext: { 'Cost per unit': other },
        onSubmit,
      });

      await openManageInTab(user);
      await renameInDetails(user, 'Unit cost');
      await user.click(screen.getByRole('button', { name: 'Apply' }));

      const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
      const token = measure.context['[Cost per unit]'] as CalculatedMeasure;
      expect(measure.expression).toBe('[Cost per unit] * 2');
      expect(token.expression).toBe('SUM([Cost]) / 2');
      expect(sharedFormulaOidOf(token)).toBe('f9');
    });

    it('follows the save when the list renamed the formula while Edit shared formula was open', async () => {
      const onSubmit = vi.fn();
      const { onUpdateSharedFormula, rerenderWith, user } = setupManagement({
        defaultExpression: '[Cost per unit] * 2',
        defaultContext: {
          'Cost per unit': measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 12', {
            Cost: cost,
          }),
        },
        onSubmit,
      });

      await user.click(screen.getByRole('tab', { name: 'Formulas' }));
      const panel = screen.getByRole('tabpanel');
      await user.hover(within(panel).getByText('Cost per unit'));
      await user.click(within(panel).getByRole('button', { name: 'Manage Cost per unit' }));
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
      const view = formulaView();
      act(() =>
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: 'SUM([Cost]) / 4' },
        }),
      );
      // Renamed elsewhere, and the list reloaded, while the session is open.
      rerenderWith({ savedFormulas: [{ ...costPerUnit, name: 'Unit cost' }, margin] });
      await user.click(screen.getByRole('button', { name: 'Save' }));
      await screen.findByRole('region', { name: 'Manage Unit cost' });
      await user.click(screen.getByRole('button', { name: 'Back to your formula' }));
      await user.click(screen.getByRole('button', { name: 'Apply' }));

      expect(onUpdateSharedFormula).toHaveBeenCalledWith(
        'f1',
        expect.objectContaining({ name: 'Unit cost' }),
      );
      const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
      expect(measure.expression).toBe('[Unit cost] * 2');
      expect((measure.context['[Unit cost]'] as CalculatedMeasure).expression).toBe(
        'SUM([Cost]) / 4',
      );
    });

    it("gives the user's formula the name and description Edit details saved, as Fusion's own editor does", async () => {
      const onSubmit = vi.fn();
      const { user } = setupManagement({
        defaultExpression: '[Cost per unit] * 2 + [Cost per unit]',
        defaultContext: {
          'Cost per unit': measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 12', {
            Cost: cost,
          }),
        },
        onSubmit,
      });

      await user.click(screen.getByRole('tab', { name: 'Formulas' }));
      const panel = screen.getByRole('tabpanel');
      await user.hover(within(panel).getByText('Cost per unit'));
      await user.click(within(panel).getByRole('button', { name: 'Manage Cost per unit' }));
      await user.click(screen.getByRole('button', { name: 'Edit details' }));
      const name = screen.getByRole('textbox', { name: 'Name' });
      await user.clear(name);
      await user.type(name, 'Unit cost');
      const description = screen.getByRole('textbox', { name: /Description/ });
      await user.clear(description);
      await user.type(description, 'Per unit.');
      await user.click(screen.getByRole('button', { name: 'Save' }));
      await waitFor(() =>
        expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument(),
      );
      await user.click(screen.getByRole('button', { name: 'Back to your formula' }));
      // The rename followed a save: Undo does not take the formula back to a name that is gone.
      act(() => {
        undo(formulaView());
      });
      expect(formulaView().state.doc.toString()).toBe('[Unit cost] * 2 + [Unit cost]');
      await user.click(screen.getByRole('button', { name: 'Apply' }));

      const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
      const token = measure.context['[Unit cost]'] as CalculatedMeasure;
      expect(measure.expression).toBe('[Unit cost] * 2 + [Unit cost]');
      expect(Object.keys(measure.context)).toEqual(['[Unit cost]']);
      expect(token).toMatchObject({ name: 'Unit cost', description: 'Per unit.' });
      expect(token.expression).toBe('SUM([Cost]) / 12');
      expect(sharedFormulaOidOf(token)).toBe('f1');
    });

    it('marks the formula being edited in the Formulas tab, and offers no Manage there', async () => {
      const { user } = setupManagement();

      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
      await user.click(screen.getByRole('tab', { name: 'Formulas' }));

      expect(screen.getByText('Editing')).toBeInTheDocument();
      // The row, not the crumb in the title bar that goes back to Manage; a click on it inserts nothing.
      const row = within(screen.getByRole('tabpanel')).getByRole('button', {
        name: 'Cost per unit',
      });
      expect(row).toBeDisabled();
      await user.click(row);
      expect(document.querySelector('[data-chip="Cost per unit"]')).toBeNull();
      // Not even mounted: a row shows its Manage only on hover, which a role query would skip.
      expect(screen.queryByRole('button', { name: /^Manage /, hidden: true })).toBeNull();
    });

    it('leaves the formula being edited out of the suggestions, as the Formulas tab does', async () => {
      const { user } = setupManagement();
      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));

      const view = [...document.querySelectorAll<HTMLElement>('.cm-editor')]
        .map((element) => EditorView.findFromDOM(element))
        .find((editor) => editor?.state.facet(EditorView.editable));
      if (!view) throw new Error('expected an editable formula editor');
      const end = view.state.doc.length;
      act(() =>
        view.dispatch({ changes: { from: end, insert: ' + [' }, selection: { anchor: end + 4 } }),
      );
      act(() => void startCompletion(view));

      await waitFor(() =>
        expect(document.querySelector('.cm-tooltip-autocomplete li')).not.toBeNull(),
      );
      const labels = [...document.querySelectorAll('.cm-tooltip-autocomplete .cm-completionLabel')];
      expect(labels.map((label) => label.textContent)).toEqual(['Cost', 'Margin']);
    });

    it('edits the details in a form, and saves them without the definition', async () => {
      const { onUpdateSharedFormula, user } = setupManagement();

      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Edit details' }));

      expect(screen.getByText('Edit details', { selector: 'div[title]' })).toBeInTheDocument();
      expect(screen.getByLabelText(/name/i)).toHaveValue('Cost per unit');
      await user.clear(screen.getByLabelText(/name/i));
      await user.paste('Unit cost');
      await user.click(screen.getByRole('button', { name: 'Save' }));

      expect(onUpdateSharedFormula).toHaveBeenCalledWith('f1', {
        name: 'Unit cost',
        expression: 'SUM([Cost]) / 12',
        description: 'Cost spread over the year.',
        aiContext: 'Use for unit economics.',
      });
      expect(onUpdateSharedFormula.mock.calls[0][1].measure).toBeUndefined();
      expect(await screen.findByRole('region', { name: /^Manage / })).toBeVisible();
    });

    it('leaves on Cancel at once, and saves nothing of what was changed', async () => {
      const { onUpdateSharedFormula, user } = setupManagement();

      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
      // A change: another shared formula goes into this one.
      await user.click(screen.getByRole('tab', { name: 'Formulas' }));
      await user.click(screen.getByRole('button', { name: 'Margin' }));
      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(manageView()).toBeInTheDocument();
      expect(onUpdateSharedFormula).not.toHaveBeenCalled();
    });

    it('closes the editor on × at once, with something typed in Edit details', async () => {
      const { onCancel, onUpdateSharedFormula, user } = setupManagement();

      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Edit details' }));
      await user.click(screen.getByLabelText(/description/i));
      await user.paste(' Excludes returns.');
      await user.click(screen.getByRole('button', { name: 'Close' }));

      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(onUpdateSharedFormula).not.toHaveBeenCalled();
    });

    it('keeps a shared formula’s card open while the pointer is on it, with where it is used', async () => {
      references.usage = twoPlaces;
      const { user } = setupManagement();
      await user.click(screen.getByRole('tab', { name: 'Formulas' }));
      const row = screen.getByRole('button', { name: 'Margin' });

      await user.hover(row);
      const card = await screen.findByRole('dialog', { name: 'Margin' });
      expect(card).toHaveTextContent('Used in (2)');
      expect(card).toHaveTextContent('Revenue by brand');

      // Off the row and onto the card: past the grace that closes it, it is still up.
      await user.hover(card);
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(screen.getByRole('dialog', { name: 'Margin' })).toBe(card);

      await user.unhover(card);
      await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Margin' })).toBeNull());
    });

    it('offers Edit and Delete only once the instance says the user may', async () => {
      permissions.current = { canEdit: false, canDelete: false, isLoading: false };
      const { user } = setupManagement();

      await openManage(user);

      expect(manageView()).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Edit shared formula' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Edit details' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Delete formula' })).toBeNull();
    });

    it('offers Edit but not Delete when the user may edit and not delete', async () => {
      permissions.current = { canEdit: true, canDelete: false, isLoading: false };
      const { user } = setupManagement();

      await openManage(user);

      expect(screen.getByRole('button', { name: 'Edit details' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Delete formula' })).toBeNull();
    });

    it('offers Delete but not Edit when the user may delete and not edit', async () => {
      permissions.current = { canEdit: false, canDelete: true, isLoading: false };
      const { user } = setupManagement();

      await openManage(user);

      expect(screen.getByRole('button', { name: 'Delete formula' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Edit details' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
    });

    it('asks the permissions of the formula the list has, when Manage opened on one without an oid', () => {
      // The Formulas page's dialog opens Manage at the root, through the editor it is built on.
      render(
        <OpenFormulaEditor
          open
          columns={columns}
          manageRoot={{ name: costPerUnit.name, expression: costPerUnit.expression }}
          savedFormulas={[costPerUnit, margin]}
          onUpdateSharedFormula={vi.fn()}
          onDeleteSharedFormula={vi.fn()}
          onCancel={vi.fn()}
        />,
      );

      expect(permissions.asked.at(-1)).toBe(costPerUnit.oid);
    });

    it('waits for the permissions before it offers Edit and Delete', async () => {
      permissions.current = { canEdit: true, canDelete: true, isLoading: true };
      const { user } = setupManagement();

      await openManage(user);

      expect(manageView()).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Edit shared formula' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Edit details' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Delete formula' })).toBeNull();
    });

    it('goes one level up on each Escape: the edit flow, Manage, then the dialog', async () => {
      const { onCancel, onUpdateSharedFormula, user } = setupManagement();

      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
      await user.click(screen.getByRole('tab', { name: 'Formulas' }));
      await user.click(screen.getByRole('button', { name: 'Margin' }));
      // The hand goes to the keyboard. A pointer left on the row would open its card on a slow run,
      // and the card takes the first Escape; one already open stays the card's short grace.
      await user.unhover(screen.getByRole('button', { name: 'Margin' }));
      await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Margin' })).toBeNull());

      // Something changed, and Escape still leaves at once.
      await user.keyboard('{Escape}');
      expect(manageView()).toBeInTheDocument();
      expect(onUpdateSharedFormula).not.toHaveBeenCalled();

      await user.keyboard('{Escape}');
      expect(manageView()).toBeNull();
      expect(onCancel).not.toHaveBeenCalled();

      await user.keyboard('{Escape}');
      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('goes straight to a level above from its crumb, dropping the levels below', async () => {
      const { onUpdateSharedFormula, user } = setupManagement();

      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
      // `← Edit formula › Cost per unit › Edit shared formula`: Manage is one press away …
      await user.click(screen.getByRole('button', { name: 'Cost per unit' }));
      expect(manageView()).toBeInTheDocument();

      // … and so is the user's own formula, from two levels down, with something changed there.
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
      await user.click(screen.getByRole('tab', { name: 'Formulas' }));
      await user.click(
        within(screen.getByRole('tabpanel')).getByRole('button', { name: 'Margin' }),
      );
      await goTo(user, 'Your formula');

      expect(manageView()).toBeNull();
      expect(screen.queryByText('Editing')).toBeNull();
      expect(document.querySelector('[data-chip="Total Cost"]')).not.toBeNull();
      expect(document.querySelector('[data-chip="Margin"]')).toBeNull();
      expect(onUpdateSharedFormula).not.toHaveBeenCalled();
    });

    it('deletes a formula nothing references from the Manage footer, then is back on the formula', async () => {
      const { onDeleteSharedFormula, user } = setupManagement();

      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Delete formula' }));
      await user.click(screen.getByRole('button', { name: 'Delete' }));

      expect(onDeleteSharedFormula).toHaveBeenCalledWith(expect.objectContaining({ oid: 'f1' }));
      // Manage closes once the host's delete resolves, a render after the click on a slow run.
      await waitFor(() => expect(manageView()).toBeNull());
      expect(document.querySelector('[data-chip="Total Cost"]')).not.toBeNull();
    });

    it('deletes a formula in use too, once told each place keeps a copy', async () => {
      references.usage = twoPlaces;
      const { onDeleteSharedFormula, user } = setupManagement();

      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Delete formula' }));
      expect(
        screen.getByText(/It is used in 2 widgets\. Each of them will keep a copy/),
      ).toBeInTheDocument();

      // Escape is the dialog's: it closes, and Manage stays.
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('alertdialog')).toBeNull();
      expect(manageView()).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Delete formula' }));
      await user.click(screen.getByRole('button', { name: 'Delete' }));
      expect(onDeleteSharedFormula).toHaveBeenCalledWith(expect.objectContaining({ oid: 'f1' }));
      await waitFor(() => expect(manageView()).toBeNull());
    });

    /** The formula with "Cost per unit" put in from the Formulas tab: a reference to it. */
    const linkedToCostPerUnit = {
      defaultExpression: '[Cost per unit] * 2',
      defaultContext: {
        'Cost per unit': referenceSharedFormula(
          measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 12', { Cost: cost }),
          'f1',
        ),
      },
    };
    /**
     * Manage › Delete formula › Delete for "Cost per unit", back on the user's formula, and — given
     * the host's rerender — the host's list without it, as the host has it once the delete is done.
     */
    const deleteCostPerUnit = async (
      user: ReturnType<typeof userEvent.setup>,
      rerenderWith?: (next: Partial<React.ComponentProps<typeof FormulaEditor>>) => void,
    ) => {
      await openManageInTab(user);
      await user.click(screen.getByRole('button', { name: 'Delete formula' }));
      await user.click(screen.getByRole('button', { name: 'Delete' }));
      await waitFor(() => expect(manageView()).toBeNull());
      rerenderWith?.({ savedFormulas: [margin] });
    };

    it('puts the definition of a formula deleted from Manage in place of its tokens in the formula', async () => {
      const onSubmit = vi.fn();
      const { user, rerenderWith } = setupManagement({ ...linkedToCostPerUnit, onSubmit });

      await deleteCostPerUnit(user, rerenderWith);

      // As the instance detaches it from the widgets it saved: its definition, bracketed as Detach
      // brackets it.
      expect(formulaView().state.doc.toString()).toBe('(SUM([Cost]) / 12) * 2');
      await user.click(screen.getByRole('button', { name: 'Apply' }));
      const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
      expect(measure.expression).toBe('(SUM([Cost]) / 12) * 2');
      expect(JSON.stringify(measure.jaql())).not.toContain('"oid"');
    });

    it('reads the deleted formula as a copy of its definition wherever its name comes back', async () => {
      const onSubmit = vi.fn();
      const { user, rerenderWith } = setupManagement({ ...linkedToCostPerUnit, onSubmit });

      await deleteCostPerUnit(user, rerenderWith);
      // The name typed again, as Undo would bring it back.
      const view = formulaView();
      act(() =>
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: '[Cost per unit] * 2' },
        }),
      );
      await user.click(screen.getByRole('button', { name: 'Apply' }));

      const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
      const token = measure.context['[Cost per unit]'] as CalculatedMeasure;
      expect(token.expression).toBe('SUM([Cost]) / 12');
      expect(sharedFormulaOidOf(token)).toBeUndefined();
    });

    it('keeps a formula it deleted out of its list and of what Apply sends, while the host still lists it', async () => {
      const onSubmit = vi.fn();
      const { user } = setupManagement({ ...linkedToCostPerUnit, onSubmit });

      await deleteCostPerUnit(user);
      await user.click(screen.getByRole('tab', { name: 'Formulas' }));
      expect(within(screen.getByRole('tabpanel')).queryByText('Cost per unit')).toBeNull();
      // The name typed again: a copy named as a listed formula is linked to it by name on Apply.
      const view = formulaView();
      act(() =>
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: '[Cost per unit] * 2' },
        }),
      );
      await user.click(screen.getByRole('button', { name: 'Apply' }));

      const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
      expect(JSON.stringify(measure.jaql())).not.toContain('"oid"');
    });

    const brand = createAttribute({
      name: 'Brand',
      type: 'text-attribute',
      expression: '[Brand.Brand]',
      dataSource,
    });
    /** `COUNT([Brand])`, its Brand token filtered to the Top 10 by "Cost per unit". */
    const brandRankedByCostPerUnit = {
      columns: [
        ...columns,
        { name: 'Brand', type: 'text' as const, table: 'Brand', element: brand },
      ],
      defaultExpression: 'COUNT([Brand])',
      defaultContext: {},
      defaultColumnFilters: {
        Brand: filterFactory.topRanking(
          brand,
          linkedToCostPerUnit.defaultContext['Cost per unit'],
          10,
        ),
      },
    };

    it('ranks a token filter by the definition of the formula deleted under it', async () => {
      const onSubmit = vi.fn();
      const { user, rerenderWith } = setupManagement({ ...brandRankedByCostPerUnit, onSubmit });

      await deleteCostPerUnit(user, rerenderWith);
      await user.click(screen.getByRole('button', { name: 'Apply' }));

      const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
      const sent = JSON.stringify(measure.jaql());
      expect(sent).not.toContain('"oid"');
      expect(sent).toContain('SUM([Cost]) / 12');
    });

    it('previews the formula and hands the host its draft without the deleted formula', async () => {
      const onChange = vi.fn();
      const { user } = setupManagement({ ...brandRankedByCostPerUnit, onChange });

      await deleteCostPerUnit(user);

      // The server check reads the previewed measure too.
      const previewed = preview.measures.at(-1) as CalculatedMeasure;
      expect(JSON.stringify(previewed.jaql())).not.toContain('"oid"');
      const [draft] = onChange.mock.calls.at(-1) as [FormulaDraft];
      const filters = Object.values(draft.columnFilters ?? {}).map((filter) => filter.jaql());
      expect(JSON.stringify(filters)).not.toContain('"oid"');
    });

    it('leaves the formula alone when the deleted formula is not in it', async () => {
      const { user, rerenderWith } = setupManagement();

      await deleteCostPerUnit(user, rerenderWith);

      expect(formulaView().state.doc.toString()).toBe('[Total Cost] / 1000');
    });

    it('lists only the shared formulas of its own kind', async () => {
      const costBand = {
        name: 'Cost band',
        expression: "CASE WHEN [Cost] > 10 THEN 'high' ELSE 'low' END",
        oid: 'd1',
        kind: 'calculated_dimension' as const,
      };
      const { user } = setupManagement({
        outputType: 'calculatedDimension',
        defaultExpression: '[Cost]',
        defaultContext: undefined,
        savedFormulas: [{ ...margin, kind: 'measure' }, costBand],
      });

      await user.click(screen.getByRole('tab', { name: 'Formulas' }));

      const panel = screen.getByRole('tabpanel');
      expect(within(panel).getByText('Cost band')).toBeInTheDocument();
      expect(within(panel).queryByText('Margin')).toBeNull();
    });

    it('shows a refused save in a bar above the footer and keeps the edit', async () => {
      const onUpdateSharedFormula = vi
        .fn()
        .mockRejectedValue(new Error('Only the owner may edit.'));
      const { user } = setupManagement({ onUpdateSharedFormula });

      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
      await user.click(screen.getByRole('button', { name: 'Save' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Only the owner may edit.');
      expect(screen.getByText('Edit formula', { selector: 'div' })).toBeInTheDocument();
    });

    it('keeps Undo to one formula: entering and leaving Edit shared formula start the history over', async () => {
      const { user } = setupManagement();
      const undoButton = () => screen.getByRole('button', { name: 'Undo (Ctrl+Z)' });

      append(' + 1');
      expect(undoButton()).toBeEnabled();

      // In the shared formula's session, nothing of the user's formula can be undone into it.
      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
      const session = formulaView().state.doc.toString();
      expect(session).not.toContain('1000');
      expect(undoButton()).toBeDisabled();
      act(() => {
        undo(formulaView());
      });
      expect(formulaView().state.doc.toString()).toBe(session);

      // Nor, back in the user's formula, anything of the session's.
      append(' * 2');
      await user.click(screen.getByRole('button', { name: 'Cancel' }));
      await user.click(screen.getByRole('button', { name: 'Back to your formula' }));
      expect(formulaView().state.doc.toString()).toBe('[Total Cost] / 1000 + 1');
      expect(undoButton()).toBeDisabled();
      act(() => {
        undo(formulaView());
      });
      expect(formulaView().state.doc.toString()).toBe('[Total Cost] / 1000 + 1');
    });

    it('tells the host nothing of Edit shared formula, and gives it the user’s formula back after', async () => {
      const onChange = vi.fn();
      const { user } = setupManagement({ onChange });

      await openManage(user);
      onChange.mockClear();
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
      append(' + 1');
      expect(onChange).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ expression: '[Total Cost] / 1000' }),
      );
    });

    it('carries no AI work into Edit shared formula or out of it', async () => {
      // A host that answers late, after the request was dropped.
      let answer: (result: { expression: string }) => void = () => {};
      const onRequestAiFormula = vi.fn(
        () =>
          new Promise<{ expression: string }>((resolve) => {
            answer = resolve;
          }),
      );
      const onExplainFormula = vi.fn().mockResolvedValue('Spreads the cost over a year.');
      const { user } = setupManagement({ onRequestAiFormula, onExplainFormula });
      const prompt = () => screen.getByPlaceholderText(/describe what you want to calculate/i);

      // A suggestion for the user's formula is on its way when Edit shared formula opens.
      await user.click(prompt());
      await user.paste('in millions');
      await user.click(screen.getByRole('button', { name: 'Generate' }));
      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
      answer({ expression: '[Total Cost] / 1000000' });

      // The late answer is dropped: the bar is back to an empty prompt, with nothing to accept.
      expect(
        await screen.findByPlaceholderText(/describe what you want to calculate/i),
      ).toHaveValue('');
      expect(screen.queryByRole('button', { name: 'Accept' })).toBeNull();

      // An explanation of the shared formula stays behind when the session ends.
      await user.click(screen.getByRole('button', { name: 'Explain' }));
      expect(await screen.findByText('Spreads the cost over a year.')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Cancel' }));
      await user.click(screen.getByRole('button', { name: 'Back to your formula' }));

      expect(screen.queryByText('Spreads the cost over a year.')).toBeNull();
    });

    it('lets go of the flow when the host throws at once, and says why', async () => {
      const throwing = () => {
        throw new Error('No connection to the instance.');
      };
      const { user } = setupManagement({
        onUpdateSharedFormula: vi.fn(throwing),
        onDeleteSharedFormula: vi.fn(throwing),
      });

      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Edit details' }));
      await user.click(screen.getByRole('button', { name: 'Save' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('No connection to the instance.');
      expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
      // Not held as if a save were in flight: Escape goes back to Manage.
      await user.keyboard('{Escape}');
      expect(screen.getByRole('button', { name: 'Delete formula' })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Delete formula' }));
      await user.click(screen.getByRole('button', { name: 'Delete' }));
      expect(await screen.findByText('No connection to the instance.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Delete' })).toBeEnabled();
    });

    it('holds the flow while its save is in flight: Cancel, Escape and a crumb wait for the answer', async () => {
      let answer = () => {};
      const onUpdateSharedFormula = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            answer = resolve;
          }),
      );
      const { onCancel, user } = setupManagement({ onUpdateSharedFormula });

      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();

      await user.click(screen.getByRole('button', { name: 'Cancel' }));
      await user.keyboard('{Escape}');
      await user.click(screen.getByRole('button', { name: 'Cost per unit' }));
      await goTo(user, 'Your formula');

      // Still in Edit shared formula, on the save.
      expect(screen.getByRole('button', { name: 'Saving…' })).toBeInTheDocument();
      expect(onCancel).not.toHaveBeenCalled();

      answer();
      expect(await screen.findByRole('region', { name: 'Manage Cost per unit' })).toBeVisible();
    });

    it("says the instance's answer when Edit shared formula's Save is refused, as Fusion's own editor does", async () => {
      // As the Sisense HTTP client rejects: its message names only the status, the answer sits beside.
      const cycle = 'Cycle detected in formula reference(s): Cost per unit,Margin';
      const refused = Object.assign(
        new Error('[request-error] Request failed with status 400 Bad Request.'),
        { status: '400', interpolationOptions: { status: '400', errorMessage: cycle } },
      );
      const { user } = setupManagement({
        onUpdateSharedFormula: vi.fn(() => Promise.reject(refused)),
      });

      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
      await user.click(screen.getByRole('button', { name: 'Save' }));

      expect(await screen.findByText(cycle)).toBeInTheDocument();
      expect(screen.queryByText(/status 400/)).toBeNull();
    });

    it('saves Edit shared formula under the details the list has now, not those it opened with', async () => {
      const onUpdateSharedFormula = vi.fn();
      const editor = (
        savedFormulas: React.ComponentProps<typeof FormulaEditor>['savedFormulas'],
      ) => (
        <FormulaEditor
          open
          columns={columns}
          defaultExpression="[Total Cost] / 1000"
          defaultContext={totalCost}
          savedFormulas={savedFormulas}
          onUpdateSharedFormula={onUpdateSharedFormula}
        />
      );
      const { rerender } = render(editor([costPerUnit, margin]));
      const user = userEvent.setup({ delay: null });

      await openManage(user);
      await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
      // A details save lands in the list while Edit shared formula is open.
      const renamed = {
        ...costPerUnit,
        name: 'Unit cost',
        description: 'Per unit.',
        aiContext: '',
      };
      rerender(editor([renamed, margin]));
      await user.click(screen.getByRole('button', { name: 'Save' }));

      expect(onUpdateSharedFormula).toHaveBeenCalledWith(
        'f1',
        expect.objectContaining({ name: 'Unit cost', description: 'Per unit.', aiContext: '' }),
      );
    });

    it('opens no Manage for a formula that was never saved', async () => {
      const { user } = setupManagement({
        savedFormulas: [{ name: 'Local only', expression: 'SUM([Cost])' }],
      });

      await user.click(screen.getByRole('tab', { name: 'Formulas' }));
      await user.hover(screen.getByText('Local only'));

      expect(screen.queryByRole('button', { name: 'Manage Local only' })).toBeNull();
    });

    describe('the Edit wizard and Duplicate', () => {
      /** The formula shown as text outside any editor, as the details step shows it. */
      const shownAsText = (text: string) =>
        screen.queryAllByText(
          (_, element) => element?.textContent === text && !element.closest('.cm-editor'),
        ).length > 0;

      /** Edit from Manage's footer, the formula changed, then Next to its details. */
      const toDetails = async (user: ReturnType<typeof userEvent.setup>) => {
        await openManage(user);
        await user.click(screen.getByRole('button', { name: 'Edit' }));
        append(' + 1');
        await user.click(screen.getByRole('button', { name: 'Next' }));
      };

      it('shows the formula as its first step left it, and saves that one', async () => {
        const { onUpdateSharedFormula, user } = setupManagement();

        await toDetails(user);

        expect(shownAsText('SUM([Cost]) / 12 + 1')).toBe(true);
        expect(shownAsText('SUM([Cost]) / 12')).toBe(false);

        await user.click(screen.getByRole('button', { name: 'Save' }));

        expect(onUpdateSharedFormula).toHaveBeenCalledWith(
          'f1',
          expect.objectContaining({ name: 'Cost per unit', expression: 'SUM([Cost]) / 12 + 1' }),
        );
      });

      it("gives the user's formula the definition and the name it saved", async () => {
        const onSubmit = vi.fn();
        const { user } = setupManagement({
          defaultExpression: '[Cost per unit] * 2',
          defaultContext: {
            'Cost per unit': measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 12', {
              Cost: cost,
            }),
          },
          onSubmit,
        });

        // The formula's chip reads "Cost per unit" too: the row is found in the Formulas tab.
        await user.click(screen.getByRole('tab', { name: 'Formulas' }));
        const panel = screen.getByRole('tabpanel');
        await user.hover(within(panel).getByText('Cost per unit'));
        await user.click(within(panel).getByRole('button', { name: 'Manage Cost per unit' }));
        await user.click(screen.getByRole('button', { name: 'Edit' }));
        append(' + 1');
        await user.click(screen.getByRole('button', { name: 'Next' }));
        const name = screen.getByRole('textbox', { name: 'Name' });
        await user.clear(name);
        await user.type(name, 'Unit cost');
        await user.click(screen.getByRole('button', { name: 'Save' }));
        await screen.findByRole('region', { name: 'Manage Cost per unit' });
        await user.click(screen.getByRole('button', { name: 'Back to your formula' }));
        await user.click(screen.getByRole('button', { name: 'Apply' }));

        const [measure] = onSubmit.mock.calls[0] as [CalculatedMeasure];
        const token = measure.context['[Unit cost]'] as CalculatedMeasure;
        expect(measure.expression).toBe('[Unit cost] * 2');
        expect(token.expression).toBe('SUM([Cost]) / 12 + 1');
        expect(sharedFormulaOidOf(token)).toBe('f1');
      });

      it('saves the name and AI context typed in its details', async () => {
        const { onUpdateSharedFormula, user } = setupManagement();

        await toDetails(user);
        // Its two steps in the title bar: the formula, done, and the details, now.
        expect(screen.getByRole('button', { name: 'Edit formula' })).toBeInTheDocument();
        expect(screen.getByText('Edit details')).toHaveAttribute('aria-current', 'step');
        const name = screen.getByRole('textbox', { name: 'Name' });
        await user.clear(name);
        await user.type(name, 'Unit cost');
        const aiContext = screen.getByLabelText(/ai context/i);
        await user.clear(aiContext);
        await user.type(aiContext, 'Per unit.');
        await user.click(screen.getByRole('button', { name: 'Save' }));

        expect(onUpdateSharedFormula).toHaveBeenCalledWith(
          'f1',
          expect.objectContaining({ name: 'Unit cost', aiContext: 'Per unit.' }),
        );
      });

      it('saves nothing when the server turns the formula down after Next, and says why', async () => {
        const { onUpdateSharedFormula, user } = setupManagement();

        await toDetails(user);
        server.diagnostic = { from: 0, to: 3, severity: 'error', message: 'Unknown function.' };
        // The answer lands while the details are typed.
        await user.type(screen.getByLabelText(/description/i), '.');
        await user.click(screen.getByRole('button', { name: 'Save' }));

        expect(onUpdateSharedFormula).not.toHaveBeenCalled();
        expect(await screen.findByRole('alert')).toHaveTextContent('Unknown function.');
      });

      it('says why a save is refused, and keeps what was typed', async () => {
        const onUpdateSharedFormula = vi.fn(() => Promise.reject(new Error('Server said no.')));
        const { user } = setupManagement({ onUpdateSharedFormula });

        await toDetails(user);
        const name = screen.getByRole('textbox', { name: 'Name' });
        await user.clear(name);
        await user.type(name, 'Unit cost');
        await user.click(screen.getByRole('button', { name: 'Save' }));

        expect(await screen.findByText('Server said no.')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Unit cost');
      });

      it('goes back to the formula on Escape from its details’ footer, not out of the edit', async () => {
        const { user } = setupManagement();

        await toDetails(user);
        screen.getByRole('button', { name: 'Back' }).focus();
        await user.keyboard('{Escape}');

        expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Manage Cost per unit' })).toBeNull();
      });

      it('keeps the details typed when Back goes to the formula and Next returns', async () => {
        const { onUpdateSharedFormula, user } = setupManagement();

        await toDetails(user);
        await user.clear(screen.getByLabelText(/description/i));
        await user.paste('Per unit, monthly.');
        await user.click(screen.getByRole('button', { name: 'Back' }));
        await user.click(screen.getByRole('button', { name: 'Next' }));

        expect(screen.getByLabelText(/description/i)).toHaveValue('Per unit, monthly.');

        await user.click(screen.getByRole('button', { name: 'Save' }));

        expect(onUpdateSharedFormula).toHaveBeenCalledWith(
          'f1',
          expect.objectContaining({ description: 'Per unit, monthly.' }),
        );
      });

      it('holds the details step while its save is in flight: Back waits for the answer', async () => {
        let answer = () => {};
        const onUpdateSharedFormula = vi.fn(
          () =>
            new Promise<void>((resolve) => {
              answer = resolve;
            }),
        );
        const { user } = setupManagement({ onUpdateSharedFormula });

        await toDetails(user);
        await user.click(screen.getByRole('button', { name: 'Save' }));
        await user.click(screen.getByRole('button', { name: 'Back' }));

        expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();

        answer();
        expect(await screen.findByRole('region', { name: 'Manage Cost per unit' })).toBeVisible();
      });

      it('duplicates under a name no listed formula has, and says when it was taken meanwhile', async () => {
        const onSaveSharedFormula = vi.fn(() =>
          Promise.reject(Object.assign(new Error('Conflict'), { status: '409' })),
        );
        const measure = measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 12', {
          Cost: cost,
        });
        const { user } = setupManagement({
          onSaveSharedFormula,
          savedFormulas: [
            { ...costPerUnit, measure },
            { ...margin, name: 'Copy of Cost per unit' },
          ],
        });

        await openManage(user);
        await user.click(screen.getByRole('button', { name: 'Duplicate' }));

        expect(onSaveSharedFormula).toHaveBeenCalledWith(
          expect.objectContaining({ name: 'Copy of Cost per unit (1)' }),
        );
        const bar = await screen.findByText(
          'A formula named “Copy of Cost per unit (1)” already exists.',
        );
        // Above Manage's footer, where the other flows show theirs.
        const duplicate = screen.getByRole('button', { name: 'Duplicate' });
        expect(
          bar.compareDocumentPosition(duplicate) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
      });

      it('closes Manage once the copy is saved', async () => {
        const onSaveSharedFormula = vi.fn(() => Promise.resolve());
        const measure = measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 12', {
          Cost: cost,
        });
        const { user } = setupManagement({
          onSaveSharedFormula,
          savedFormulas: [{ ...costPerUnit, measure }, margin],
        });

        await openManage(user);
        await user.click(screen.getByRole('button', { name: 'Duplicate' }));

        expect(onSaveSharedFormula).toHaveBeenCalledWith(
          expect.objectContaining({ name: 'Copy of Cost per unit', measure }),
        );
        await waitFor(() =>
          expect(screen.queryByRole('region', { name: 'Manage Cost per unit' })).toBeNull(),
        );
      });

      it('copies a calculated dimension with its date as the raw column, as the editor saves one', async () => {
        const onSaveSharedFormula = vi.fn().mockResolvedValue(undefined);
        // A stored calculated dimension reads back with its date on the default level.
        const measure = measureFactory.customFormula(
          'Cost per unit',
          'ADDDAYS([Date], 1)',
          { Date: date },
          'yyyy-MM-dd',
          'The day after.',
        );
        const { user } = setupManagement({
          onSaveSharedFormula,
          outputType: 'calculatedDimension',
          defaultExpression: '[Cost]',
          defaultContext: undefined,
          savedFormulas: [
            {
              ...costPerUnit,
              expression: 'ADDDAYS([Date], 1)',
              kind: 'calculated_dimension',
              measure,
            },
          ],
        });

        await openManage(user);
        await user.click(screen.getByRole('button', { name: 'Duplicate' }));

        expect(onSaveSharedFormula).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'Copy of Cost per unit',
            outputType: 'calculatedDimension',
          }),
        );
        const copy = onSaveSharedFormula.mock.calls[0][0].measure as CalculatedMeasure;
        expect(dateIn(copy)).toEqual(rawDate);
        expect([copy.getFormat(), copy.description]).toEqual(['yyyy-MM-dd', 'The day after.']);
      });

      it('shows a Duplicate in flight only in the Manage of the formula it copies', async () => {
        let answer = () => {};
        const onSaveSharedFormula = vi.fn(
          () =>
            new Promise<void>((resolve) => {
              answer = resolve;
            }),
        );
        const measure = measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 12', {
          Cost: cost,
        });
        const marginMeasure = measureFactory.customFormula('Margin', 'SUM([Cost]) * 0.2', {
          Cost: cost,
        });
        const { user } = setupManagement({
          onSaveSharedFormula,
          savedFormulas: [
            { ...costPerUnit, measure },
            { ...margin, measure: marginMeasure },
          ],
        });

        await openManage(user);
        await user.click(screen.getByRole('button', { name: 'Duplicate' }));
        expect(screen.getByRole('button', { name: 'Duplicating…' })).toBeDisabled();
        await user.click(screen.getByRole('button', { name: 'Back to your formula' }));
        await user.hover(screen.getByText('Margin'));
        await user.click(screen.getByRole('button', { name: 'Manage Margin' }));

        expect(screen.getByRole('button', { name: 'Duplicate' })).toBeEnabled();
        await act(async () => {
          answer();
          await Promise.resolve();
        });
      });

      it('keeps a late Duplicate failure out of another formula’s Manage', async () => {
        let refuse = () => {};
        const onSaveSharedFormula = vi.fn(
          () =>
            new Promise<void>((_resolve, reject) => {
              refuse = () => reject(new Error('Could not save.'));
            }),
        );
        const measure = measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 12', {
          Cost: cost,
        });
        const { user } = setupManagement({
          onSaveSharedFormula,
          savedFormulas: [{ ...costPerUnit, measure }, margin],
        });

        await openManage(user);
        await user.click(screen.getByRole('button', { name: 'Duplicate' }));
        await user.click(screen.getByRole('button', { name: 'Back to your formula' }));
        await user.hover(screen.getByText('Margin'));
        await user.click(screen.getByRole('button', { name: 'Manage Margin' }));
        await act(async () => {
          refuse();
          await Promise.resolve();
        });

        expect(screen.getByRole('region', { name: 'Manage Margin' })).toBeVisible();
        expect(screen.queryByText('Could not save.')).toBeNull();
      });

      it.each([
        ['done', 'stays open'],
        ['refused', 'shows no error'],
      ])(
        'leaves the same formula’s Manage, opened again meanwhile, as it is when a Duplicate is %s: it %s',
        async (outcome) => {
          let answer = () => {};
          const onSaveSharedFormula = vi.fn(
            () =>
              new Promise<void>((resolve, reject) => {
                answer = outcome === 'done' ? resolve : () => reject(new Error('Could not save.'));
              }),
          );
          const measure = measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 12', {
            Cost: cost,
          });
          const { user } = setupManagement({
            onSaveSharedFormula,
            savedFormulas: [{ ...costPerUnit, measure }, margin],
          });

          await openManage(user);
          await user.click(screen.getByRole('button', { name: 'Duplicate' }));
          await user.click(screen.getByRole('button', { name: 'Back to your formula' }));
          await user.hover(screen.getByText('Cost per unit'));
          await user.click(screen.getByRole('button', { name: 'Manage Cost per unit' }));
          await act(async () => {
            answer();
            await Promise.resolve();
          });

          expect(screen.getByRole('region', { name: 'Manage Cost per unit' })).toBeVisible();
          expect(screen.queryByText('Could not save.')).toBeNull();
        },
      );

      it('stays in an edit started while Duplicate was saving, when the copy is done', async () => {
        let answer = () => {};
        const onSaveSharedFormula = vi.fn(
          () =>
            new Promise<void>((resolve) => {
              answer = resolve;
            }),
        );
        const measure = measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 12', {
          Cost: cost,
        });
        const { user } = setupManagement({
          onSaveSharedFormula,
          savedFormulas: [{ ...costPerUnit, measure }, margin],
        });

        await openManage(user);
        await user.click(screen.getByRole('button', { name: 'Duplicate' }));
        await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
        await act(async () => {
          answer();
          await Promise.resolve();
        });

        expect(onSaveSharedFormula).toHaveBeenCalledWith(
          expect.objectContaining({ name: 'Copy of Cost per unit' }),
        );
        // Still editing: Cancel goes back to the Manage the edit came from.
        await user.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(await screen.findByRole('region', { name: 'Manage Cost per unit' })).toBeVisible();
      });
    });
  });

  describe('opened from a popup of the host', () => {
    const setupOpenedFrom = (props: Partial<React.ComponentProps<typeof FormulaEditor>> = {}) => {
      const handlers = { onBack: vi.fn(), onCancel: vi.fn() };
      render(
        <FormulaEditor
          open
          columns={columns}
          defaultExpression="[Total Cost] / 1000"
          defaultContext={totalCost}
          onSaveSharedFormula={vi.fn()}
          origin="Add a Field"
          {...handlers}
          {...props}
        />,
      );
      return { ...handlers, user: userEvent.setup({ delay: null }) };
    };

    it('leads the path with the popup, which is one press away from any level', async () => {
      const { onBack, onCancel, user } = setupOpenedFrom();

      // `← Add a Field › Edit formula`, Back naming where it goes.
      expect(screen.getByRole('button', { name: 'Back to Add a Field' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /save as shared/i }));
      // `← Add a Field › Save as shared`: Back is the step's own …
      expect(screen.getByRole('button', { name: 'Back to the formula' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Add a Field' }));

      // … and the popup's crumb leaves the editor for it.
      expect(onBack).toHaveBeenCalledTimes(1);
      expect(onCancel).not.toHaveBeenCalled();
    });

    it('goes back to the popup from Back and from Escape at its own level', async () => {
      const { onBack, onCancel, user } = setupOpenedFrom();

      await user.click(screen.getByRole('button', { name: 'Back to Add a Field' }));
      await user.keyboard('{Escape}');

      expect(onBack).toHaveBeenCalledTimes(2);
      expect(onCancel).not.toHaveBeenCalled();
    });

    it('goes back to the popup on Escape while it loads', async () => {
      const { onBack, onCancel, user } = setupOpenedFrom({ loading: true });

      expect(screen.getByRole('button', { name: 'Add a Field' })).toBeInTheDocument();
      await user.keyboard('{Escape}');

      expect(onBack).toHaveBeenCalledTimes(1);
      expect(onCancel).not.toHaveBeenCalled();
    });

    it('closes on Escape when there is no popup to go back to', async () => {
      const { onCancel, user } = setupOpenedFrom({ onBack: undefined });

      expect(screen.queryByRole('button', { name: 'Add a Field' })).toBeNull();
      expect(screen.queryByRole('button', { name: /^Back/ })).toBeNull();
      await user.keyboard('{Escape}');

      expect(onCancel).toHaveBeenCalledTimes(1);
    });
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
      await user.click(screen.getByRole('button', { name: 'Apply' }));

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
      expect(screen.getByRole('button', { name: 'Apply' })).toBeEnabled();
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
      await user.click(screen.getByRole('button', { name: 'Apply' }));

      expect(contextItem(onSubmit)).toMatchObject({ oid: 'f1' });
    });
  });

  it('closes the function card on the first Escape, and goes back to the host only on the next', async () => {
    const onBack = vi.fn();
    const onCancel = vi.fn();
    render(
      <FormulaEditor
        open
        columns={columns}
        catalog={sumOnly}
        defaultExpression="SUM([Cost]"
        origin="Add a Field"
        onBack={onBack}
        onCancel={onCancel}
      />,
    );
    const user = userEvent.setup({ delay: null });
    const dom = document.querySelector<HTMLElement>('.cm-editor');
    const view = dom && EditorView.findFromDOM(dom);
    if (!view) throw new Error('The formula has no editor');
    act(() => {
      view.focus();
      view.dispatch({ selection: { anchor: view.state.doc.length } });
    });
    // The caret is in SUM( … ): its card is up.
    await waitFor(() => expect(view.state.facet(showTooltip).some(Boolean)).toBe(true));

    await user.keyboard('{Escape}');
    expect(view.state.facet(showTooltip).some(Boolean)).toBe(false);
    expect(onBack).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('closes a function’s card in the Functions tab on Escape, and leaves the editor open', async () => {
    const onCancel = vi.fn();
    render(<FormulaEditor open columns={columns} catalog={sumOnly} onCancel={onCancel} />);
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole('tab', { name: 'Functions' }));
    await user.hover(screen.getByRole('button', { name: 'SUM' }));
    const card = await screen.findByRole('dialog', { name: 'SUM' });
    // The pointer on the card holds it open: only Escape can close it now.
    await user.hover(card);

    await user.keyboard('{Escape}');

    expect(card).not.toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
