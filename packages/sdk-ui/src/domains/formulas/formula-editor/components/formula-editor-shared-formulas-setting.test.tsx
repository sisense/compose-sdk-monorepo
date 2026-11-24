import { startCompletion } from '@codemirror/autocomplete';
import { EditorView } from '@codemirror/view';
import { createAttribute, measureFactory } from '@sisense/sdk-data';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { referenceSharedFormula, sharedFormulaOidOf } from '../core/shared-formula-reference';
import type { FormulaColumn, FormulaDraft, SharedFormula } from '../types';
import { CatalogSidePanel } from './catalog-views';
import { FormulaEditor, OpenFormulaEditor } from './formula-editor';

vi.mock('../hooks/use-formula-ai', () => ({
  useFormulaAi: () => ({ isAvailable: false, generate: vi.fn(), explain: vi.fn() }),
}));
vi.mock('../hooks/use-server-validation', () => ({
  useServerValidation: () => ({ isValidating: false, serverDiagnostic: null }),
}));
vi.mock('./results-preview', () => ({ ResultsPreview: () => null }));

// The instance's Shared Formulas setting as the editor reads it: on, off, or not known yet.
const setting = vi.hoisted(() => vi.fn<(host?: boolean) => boolean | undefined>());
vi.mock('../hooks/use-shared-formulas-enabled', () => ({ useSharedFormulasEnabled: setting }));

// The usage the editor asks for: the oid of the shared formula under management, or none.
const usage = vi.hoisted(() =>
  vi.fn<
    (oid?: string) => { usage: { total: number; unknown: boolean; groups: [] }; isLoading: boolean }
  >(() => ({ usage: { total: 0, unknown: false, groups: [] }, isLoading: false })),
);
vi.mock('../hooks/use-formula-usage', () => ({ useFormulaUsage: usage }));

const revenue = createAttribute({
  name: 'Revenue',
  type: 'numeric-attribute',
  expression: '[Commerce.Revenue]',
});
const columns: FormulaColumn[] = [
  { name: 'Revenue', table: 'Commerce', type: 'numeric', element: revenue },
];
const costPerUnit: SharedFormula = { name: 'Cost per unit', expression: 'SUM([Revenue]) / 12' };

const setup = (props: Partial<React.ComponentProps<typeof FormulaEditor>> = {}) =>
  render(
    <FormulaEditor
      open
      columns={columns}
      defaultExpression="SUM([Revenue])"
      savedFormulas={[costPerUnit]}
      onSaveSharedFormula={vi.fn()}
      onCancel={vi.fn()}
      {...props}
    />,
  );

const tabNames = () => screen.getAllByRole('tab').map((tab) => tab.textContent);
const saveAsShared = () => screen.queryByRole('button', { name: /save as shared/i });

/** Opens the editor on one shared formula's Manage while shared formulas are on. */
const openOnManage = () => {
  const managed: SharedFormula = { ...costPerUnit, oid: 'formula-1' };
  const handlers = {
    onDeleteSharedFormula: vi.fn(),
    onUpdateSharedFormula: vi.fn(),
    onCancel: vi.fn(),
  };
  const editor = () => (
    <OpenFormulaEditor
      open
      columns={columns}
      savedFormulas={[managed]}
      manageRoot={managed}
      {...handlers}
    />
  );
  setting.mockReturnValue(true);
  const { rerender } = render(editor());
  return {
    ...handlers,
    user: userEvent.setup({ delay: null }),
    turnOff: () => {
      setting.mockReturnValue(false);
      rerender(editor());
    },
  };
};

describe('FormulaEditor and the Shared Formulas setting', () => {
  beforeEach(() => setting.mockReset());

  it('offers the Formulas tab and Save as shared where shared formulas are on', () => {
    setting.mockReturnValue(true);
    setup();

    expect(tabNames()).toEqual(['Functions', 'Columns', 'Formulas']);
    expect(saveAsShared()).toBeInTheDocument();
  });

  it('offers neither where they are off, nor while the setting is not known yet', () => {
    for (const value of [false, undefined]) {
      setting.mockReturnValue(value);
      const { unmount } = setup();

      expect(tabNames()).toEqual(['Functions', 'Columns']);
      expect(saveAsShared()).toBeNull();
      unmount();
    }
  });

  it('suggests the host’s shared formulas only while they are on', async () => {
    for (const [value, offered] of [
      [false, false],
      [true, true],
    ] as const) {
      setting.mockReturnValue(value);
      const { unmount } = setup();
      // Past the editor's first redraw: a selection of its own, which closes a list opened before it.
      await act(async () => {});
      const view = EditorView.findFromDOM(
        document.querySelector<HTMLElement>('.cm-editor') ?? document.body,
      );
      if (!view) throw new Error('expected an editor');
      const end = view.state.doc.length;
      act(() =>
        view.dispatch({ changes: { from: end, insert: ' + [' }, selection: { anchor: end + 4 } }),
      );
      act(() => void startCompletion(view));

      await waitFor(() =>
        expect(document.querySelector('.cm-tooltip-autocomplete li')).not.toBeNull(),
      );
      const labels = [
        ...document.querySelectorAll('.cm-tooltip-autocomplete .cm-completionLabel'),
      ].map((label) => label.textContent);
      expect(labels).toContain('Revenue');
      expect(labels.includes('Cost per unit')).toBe(offered);
      unmount();
    }
  });

  it('keeps a shared formula the formula already uses, as it came', async () => {
    setting.mockReturnValue(false);
    const used = referenceSharedFormula(
      measureFactory.customFormula('Cost per unit', 'SUM([Revenue]) / 12', { Revenue: revenue }),
      'formula-1',
    );
    const drafts: FormulaDraft[] = [];
    setup({
      defaultExpression: '[Cost per unit] * 2',
      defaultContext: { 'Cost per unit': used },
      onChange: (draft) => drafts.push(draft),
    });

    const view = EditorView.findFromDOM(
      document.querySelector<HTMLElement>('.cm-editor') ?? document.body,
    );
    if (!view) throw new Error('expected an editor');
    act(() => view.dispatch({ changes: { from: view.state.doc.length, insert: ' + 1' } }));

    await waitFor(() => expect(drafts.at(-1)?.expression).toBe('[Cost per unit] * 2 + 1'));
    expect(sharedFormulaOidOf(drafts.at(-1)?.context['Cost per unit'])).toBe('formula-1');
  });

  it('refuses a save to shared formulas once they are turned off, keeping the step open', async () => {
    setting.mockReturnValue(true);
    const onSaveSharedFormula = vi.fn();
    const { rerender } = setup({ onSaveSharedFormula });
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole('button', { name: /save as shared/i }));
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Revenue twice');

    setting.mockReturnValue(false);
    rerender(
      <FormulaEditor
        open
        columns={columns}
        defaultExpression="SUM([Revenue])"
        savedFormulas={[costPerUnit]}
        onSaveSharedFormula={onSaveSharedFormula}
        onCancel={vi.fn()}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSaveSharedFormula).not.toHaveBeenCalled();
    expect(screen.getByText('Could not save the formula.')).toBeInTheDocument();
    expect(screen.getByText('Save as shared')).toBeInTheDocument();
  });

  it('asks for no usage of a formula under management while they are off', () => {
    const managed: SharedFormula = { ...costPerUnit, oid: 'formula-1' };
    for (const [value, asked] of [
      [false, undefined],
      [true, 'formula-1'],
    ] as const) {
      setting.mockReturnValue(value);
      usage.mockClear();
      // Opened on its Manage, as the Formulas page's Manage dialog opens it.
      const { unmount } = render(
        <OpenFormulaEditor
          open
          columns={columns}
          savedFormulas={[managed]}
          manageRoot={managed}
          onCancel={vi.fn()}
        />,
      );

      expect(usage).toHaveBeenLastCalledWith(asked);
      unmount();
    }
  });

  it('says a delete cannot run once shared formulas are turned off', async () => {
    const { onDeleteSharedFormula, turnOff, user } = openOnManage();
    await user.click(screen.getByRole('button', { name: 'Delete formula' }));

    turnOff();
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(onDeleteSharedFormula).not.toHaveBeenCalled();
    expect(
      await screen.findByText('The formula could not be deleted. Try again.'),
    ).toBeInTheDocument();
  });

  it('says details cannot be saved once shared formulas are turned off, keeping the step open', async () => {
    const { onUpdateSharedFormula, turnOff, user } = openOnManage();
    await user.click(screen.getByRole('button', { name: 'Edit details' }));

    turnOff();
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onUpdateSharedFormula).not.toHaveBeenCalled();
    expect(screen.getByText('Could not save the formula.')).toBeInTheDocument();
    expect(screen.getByText('Edit details')).toBeInTheDocument();
  });

  it('says the Edit wizard cannot save once shared formulas are turned off, keeping its step open', async () => {
    const { onUpdateSharedFormula, turnOff, user } = openOnManage();
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));

    turnOff();
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onUpdateSharedFormula).not.toHaveBeenCalled();
    expect(screen.getByText('Could not save the formula.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Name' })).toBeInTheDocument();
  });

  it('hands the host’s own setting over', () => {
    setting.mockReturnValue(false);
    setup({ config: { sharedFormulas: false } });

    expect(setting).toHaveBeenCalledWith(false);
  });
});

describe('CatalogSidePanel without shared formulas', () => {
  it('opens a shared formulas tab it no longer offers on Columns', () => {
    render(
      <CatalogSidePanel
        data={{
          catalog: [],
          columns,
          savedFormulas: [],
          onInsertFunction: vi.fn(),
          onInsertColumn: vi.fn(),
          onInsertAggregated: vi.fn(),
          onInsertShared: vi.fn(),
        }}
        shared={false}
        tab="shared"
      />,
    );

    expect(tabNames()).toEqual(['Functions', 'Columns']);
    expect(screen.getByRole('tab', { name: 'Columns' })).toHaveAttribute('aria-selected', 'true');
  });
});
