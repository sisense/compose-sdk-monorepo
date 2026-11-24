import { EditorView } from '@codemirror/view';
import { createAttribute, type DataSourceInfo, measureFactory } from '@sisense/sdk-data';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SharedFormula, SharedFormulaCreateDetails } from '../types';
import { SharedFormulaCreateDialog } from './shared-formula-create-dialog';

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

// The picked data source's fields, as the instance lists them: Commerce's Cost, or still loading.
const fields = vi.hoisted(() => ({
  isLoading: false,
  cost: {
    id: '[Commerce.Cost]',
    type: 'measure',
    dimtype: 'numeric',
    column: 'Cost',
    table: 'Commerce',
    title: 'Cost',
    tableTitle: 'Commerce',
    merged: false,
    indexed: false,
  },
}));
// What the dialog last asked to load: the fields (whether at all) and shared formulas (for what).
const asked = vi.hoisted((): { columns?: boolean; formulasFor?: unknown } => ({}));
vi.mock('@/domains/data-browser/data-source-dimensional-model', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetDataSourceFields: ({ enabled }: { enabled?: boolean }) => {
    asked.columns = enabled;
    return {
      dataSourceFields: enabled && !fields.isLoading ? [fields.cost] : undefined,
      isLoading: Boolean(enabled) && fields.isLoading,
    };
  },
}));

// The picked data source's shared formulas, as the instance lists them.
const listed = vi.hoisted(() => ({ formulas: [] as SharedFormula[] }));
vi.mock('../hooks/use-shared-formulas', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useSharedFormulas: (dataSource?: unknown) => {
    asked.formulasFor = dataSource;
    return {
      formulas: listed.formulas,
      isLoading: false,
      isError: false,
      refresh: () => {},
      create: () => Promise.resolve(),
      update: () => Promise.resolve(),
      remove: () => Promise.resolve(),
    };
  },
}));

// The instance's data sources, asked for only when the host passes none: `asked` is the last ask.
const instance = vi.hoisted((): { isLoading: boolean; asked?: boolean } => ({ isLoading: false }));
vi.mock('../hooks/use-data-sources', () => ({
  useDataSources: (enabled: boolean) => {
    instance.asked = enabled;
    return {
      dataSources: [{ title: 'Sample ECommerce', type: 'elasticube' }],
      isLoading: instance.isLoading,
      isError: false,
      retry: () => {},
    };
  },
}));

// The instance's Shared Formulas setting: on unless a test turns it off or leaves it unknown.
// `host` is the host's own setting the dialog last handed the hook.
const setting = vi.hoisted((): { value: boolean | undefined; host?: boolean } => ({
  value: true,
}));
vi.mock('../hooks/use-shared-formulas-enabled', () => ({
  useSharedFormulasEnabled: (host?: boolean) => {
    setting.host = host;
    return setting.value;
  },
}));

vi.setConfig({ testTimeout: 15_000 });

const ecommerce: DataSourceInfo = { title: 'Sample ECommerce', type: 'elasticube' };
const oracle: DataSourceInfo = { title: 'OracleLive', type: 'live' };

const setup = (props: Partial<React.ComponentProps<typeof SharedFormulaCreateDialog>> = {}) => {
  const handlers = { onCreate: vi.fn(() => Promise.resolve()), onClose: vi.fn() };
  const dialog = () => (
    <SharedFormulaCreateDialog dataSources={[ecommerce, oracle]} {...handlers} {...props} />
  );
  const { rerender, unmount } = render(dialog());
  return {
    ...handlers,
    user: userEvent.setup({ delay: null }),
    rerender: () => rerender(dialog()),
    unmount,
  };
};

/** Picks Sample ECommerce on Create formula and goes on to the formula. */
const toFormula = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('option', { name: /Sample ECommerce/ }));
  await user.click(screen.getByRole('button', { name: 'Next' }));
  await screen.findByRole('dialog', { name: 'Formula' });
};

/** Names the formula on Save to shared formulas, and saves. */
const saveAs = async (user: ReturnType<typeof userEvent.setup>, name = 'Gross margin') => {
  await user.type(screen.getByRole('textbox', { name: 'Name' }), name);
  await user.click(screen.getByRole('button', { name: 'Save' }));
};

/** Puts the column Cost in the formula, from the rail — as SUM([Cost]). */
const insertCost = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('tab', { name: 'Columns' }));
  await user.click(screen.getByText('Cost'));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled());
};

/** Types a formula into the editor, as a paste replacing what is there. */
const typeFormula = (text: string) => {
  const view = EditorView.findFromDOM(
    document.querySelector<HTMLElement>('.cm-editor') ?? document.body,
  );
  if (!view) throw new Error('expected an editor');
  act(() => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } }));
};

/** A token's chip in the formula, once the editor has drawn it. */
const findChip = (name: string) =>
  waitFor(() => {
    const chip = document.querySelector<HTMLElement>(`[data-chip="${name}"]`);
    if (!chip) throw new Error(`expected a chip for "${name}"`);
    return chip;
  });

describe('SharedFormulaCreateDialog', () => {
  beforeEach(() => {
    fields.isLoading = false;
    instance.isLoading = false;
    listed.formulas = [];
  });

  it('opens on Create formula, with no name: the focus in the search, Measure picked, Next waiting for a data source', async () => {
    const { user } = setup();

    expect(screen.getByRole('dialog', { name: 'Create formula' })).toBeInTheDocument();
    expect(screen.getByRole('listbox', { name: 'Data sources' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Name' })).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Data source' })).toHaveFocus();
    expect(screen.getByRole('radio', { name: /^Measure/ })).toBeChecked();
    const next = screen.getByRole('button', { name: 'Next' });
    expect(next).toBeDisabled();

    await user.click(screen.getByRole('option', { name: /Sample ECommerce/ }));
    expect(screen.getByRole('option', { name: /Sample ECommerce/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(next).toBeEnabled();
  });

  it('searches the data sources, marks a Live model and says when nothing matches', async () => {
    const { user } = setup();
    const search = screen.getByRole('textbox', { name: 'Data source' });

    await user.type(search, 'oracle');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    // The match is in bold, so the name reads the title in parts.
    expect(screen.getByRole('option', { name: /Oracle/ })).toHaveTextContent('OracleLiveLive');

    await user.clear(search);
    await user.type(search, 'zz top');
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(screen.getByText('No data sources match “zz top”.')).toBeInTheDocument();
  });

  it('unpicks the data source a search hides, so Next waits for one in sight', async () => {
    const { user } = setup();
    const search = screen.getByRole('textbox', { name: 'Data source' });
    const next = screen.getByRole('button', { name: 'Next' });
    await user.click(screen.getByRole('option', { name: /Sample ECommerce/ }));

    // Still in the list: still picked.
    await user.type(search, 'sample');
    expect(next).toBeEnabled();

    await user.clear(search);
    await user.type(search, 'oracle');
    expect(next).toBeDisabled();
    await user.clear(search);
    expect(screen.getByRole('option', { name: /Sample ECommerce/ })).toHaveAttribute(
      'aria-selected',
      'false',
    );
  });

  it('keeps a default data source the list has', () => {
    setup({ defaultDataSource: ecommerce });
    expect(screen.getByRole('option', { name: /Sample ECommerce/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
  });

  it('drops a default data source the list does not have, so Next waits for one in sight', () => {
    setup({ defaultDataSource: { title: 'Retired cube', type: 'elasticube' } });
    for (const option of screen.getAllByRole('option')) {
      expect(option).toHaveAttribute('aria-selected', 'false');
    }
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('says there is nothing to build on when the user may query no data source', () => {
    setup({ dataSources: [] });
    // A message is no option: it sits in a plain group, not in a listbox.
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getByRole('group', { name: 'Data sources' })).toHaveTextContent(
      'There is no data source you can build a formula on. Ask an admin to share one with you.',
    );
  });

  it('holds the focus in the dialog while the data sources load, then puts it in the search', () => {
    instance.isLoading = true;
    const { rerender } = setup({ dataSources: undefined });
    expect(screen.getByRole('textbox', { name: 'Data source' })).toBeDisabled();
    // Not left on the page's opener, where Tab would walk the page under the dialog.
    expect(screen.getByRole('dialog', { name: 'Create formula' })).toHaveFocus();

    instance.isLoading = false;
    rerender();
    expect(screen.getByRole('textbox', { name: 'Data source' })).toHaveFocus();
  });

  it('leaves the focus on a type picked while the data sources load', async () => {
    instance.isLoading = true;
    const { user, rerender } = setup({ dataSources: undefined });
    await user.click(screen.getByRole('radio', { name: /^Calculated dimension/ }));

    instance.isLoading = false;
    rerender();
    expect(screen.getByRole('radio', { name: /^Calculated dimension/ })).toHaveFocus();
  });

  it('picks a data source from the search by keyboard, ↓ then Enter, and goes on only with Next', async () => {
    const { user } = setup();
    const ecommerceRow = screen.getByRole('option', { name: /Sample ECommerce/ });

    await user.keyboard('{ArrowDown}');
    expect(ecommerceRow).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(ecommerceRow).toHaveAttribute('aria-selected', 'true');
    // Neither Enter nor a double press goes past Create formula.
    await user.dblClick(ecommerceRow);
    expect(screen.getByRole('dialog', { name: 'Create formula' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('dialog', { name: 'Formula' })).toBeInTheDocument();
    // The title carries no note of what and from where: the title says it is a new formula.
    expect(screen.queryByText('Measure · Sample ECommerce')).toBeNull();
  });

  it('opens the editor on the data source, its step in the path, and Back and Next', async () => {
    const { user } = setup();
    await toFormula(user);

    // The flow's title, then its steps: Setup, done, to go back to; Details, to come.
    expect(screen.getByText('Create formula:')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Setup' })).toBeInTheDocument();
    expect(screen.getByText('Details')).toBeInTheDocument();
    // The title carries no note of what and from where: the title says it is a new formula.
    expect(screen.queryByText('Measure · Sample ECommerce')).toBeNull();
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    // Large only, and no OK or Save to Shared Formula while creating.
    expect(screen.queryByRole('button', { name: /^(expand|collapse)$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'OK' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /save to shared formula/i }),
    ).not.toBeInTheDocument();
  });

  it('goes back to Create formula with the type and the data source kept, and starts the formula over on Next', async () => {
    const { user } = setup();
    await toFormula(user);
    await insertCost(user);

    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('dialog', { name: 'Create formula' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /^Measure/ })).toBeChecked();
    expect(screen.getByRole('option', { name: /Sample ECommerce/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    // Another type too: nothing of the measure's formula comes along.
    await user.click(screen.getByRole('radio', { name: /^Calculated dimension/ }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await screen.findByRole('dialog', { name: 'Formula' });
    expect(screen.queryByText('Calculated dimension · Sample ECommerce')).toBeNull();
    const view = EditorView.findFromDOM(
      document.querySelector<HTMLElement>('.cm-editor') ?? document.body,
    );
    expect(view?.state.doc.toString()).toBe('');
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('saves what a token is bound to', async () => {
    const created: SharedFormulaCreateDetails[] = [];
    const { user } = setup({
      onCreate: (details) => {
        created.push(details);
        return Promise.resolve();
      },
    });
    await toFormula(user);
    typeFormula('[Cost]');
    // Cost read as its sum: a token the formula's context binds, not a column of the data source.
    await user.click(await findChip('Cost'));
    await user.click(await screen.findByTitle(/how this token reads the column/i));
    await user.click(within(await screen.findByRole('menu')).getByText('Sum'));
    await findChip('Total Cost');

    await waitFor(() => expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await saveAs(user);

    await waitFor(() => expect(created).toHaveLength(1));
    expect(Object.keys(created[0].measure?.context ?? {})).toEqual([
      expect.stringMatching(/Total Cost/),
    ]);
  });

  it('saves a shared formula the formula uses', async () => {
    const created: SharedFormulaCreateDetails[] = [];
    listed.formulas = [{ name: 'Margin', expression: 'SUM([Cost]) / 2', oid: 'f2' }];
    const { user } = setup({
      onCreate: (details) => {
        created.push(details);
        return Promise.resolve();
      },
    });
    await toFormula(user);
    await user.click(screen.getByRole('tab', { name: /formulas/i }));
    await user.click(screen.getByRole('button', { name: 'Margin' }));
    await findChip('Margin');

    await waitFor(() => expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await saveAs(user);

    await waitFor(() => expect(created).toHaveLength(1));
    expect(Object.keys(created[0].measure?.context ?? {})).toEqual([
      expect.stringMatching(/Margin/),
    ]);
  });

  it('saves from Save to shared formulas, under the name given there, and closes', async () => {
    const { user, onCreate, onClose } = setup();
    await user.click(screen.getByRole('radio', { name: /^Calculated dimension/ }));
    await toFormula(user);
    expect(screen.queryByText('Calculated dimension · Sample ECommerce')).toBeNull();
    await insertCost(user);

    await user.click(screen.getByRole('button', { name: 'Next' }));
    // The flow's last step, named for what it asks.
    expect(screen.getByRole('dialog', { name: 'Details' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('');
    await saveAs(user);

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Gross margin',
        dataSource: ecommerce,
        outputType: 'calculatedDimension',
      }),
    );
  });

  it('says a name taken on Save under Name, and any other refusal above the footer', async () => {
    const onCreate = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('Conflict'), { status: 409 }))
      .mockRejectedValueOnce(new Error('The instance is not answering.'));
    const { user, onClose } = setup({ onCreate });
    await toFormula(user);
    await insertCost(user);
    await user.click(screen.getByRole('button', { name: 'Next' }));

    await saveAs(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A formula named “Gross margin” already exists in Sample ECommerce.',
    );
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAccessibleDescription(
      'A formula named “Gross margin” already exists in Sample ECommerce.',
    );

    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('The instance is not answering.')).toBeInTheDocument();
    expect(screen.queryByText(/already exists/)).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('reads the HTTP client’s 409 given as text, and forgets a taken name once Save is left', async () => {
    // The Sisense HTTP client's error gives its status as text.
    const onCreate = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('Conflict'), { status: '409' }));
    const { user } = setup({ onCreate });
    await toFormula(user);
    await insertCost(user);
    await user.click(screen.getByRole('button', { name: 'Next' }));

    await saveAs(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(/already exists/);

    await user.click(screen.getByRole('button', { name: 'Back' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('textbox', { name: 'Name' })).toBeInTheDocument();
    expect(screen.queryByText(/already exists/)).not.toBeInTheDocument();
  });

  it('says a taken name again when Save is refused again for the name typed back', async () => {
    const conflict = () => Object.assign(new Error('Conflict'), { status: 409 });
    const onCreate = vi.fn().mockRejectedValueOnce(conflict()).mockRejectedValueOnce(conflict());
    const { user } = setup({ onCreate });
    await toFormula(user);
    await insertCost(user);
    await user.click(screen.getByRole('button', { name: 'Next' }));

    await saveAs(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(/already exists/);
    const name = screen.getByRole('textbox', { name: 'Name' });
    await user.type(name, 'x');
    expect(screen.queryByText(/already exists/)).toBeNull();
    await user.type(name, '{Backspace}');

    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already exists/);
    expect(onCreate).toHaveBeenCalledTimes(2);
  });

  it('waits for the columns behind a placeholder that goes Back, with no Cancel or OK', async () => {
    fields.isLoading = true;
    const { user } = setup();
    await toFormula(user);

    expect(screen.getByRole('status', { name: 'Loading the formula editor' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'OK' })).toBeNull();
  });

  it('keeps Setup waiting while Details saves, as the crumbs do', async () => {
    let finish: () => void = () => {};
    const saving = new Promise<void>((resolve) => (finish = resolve));
    const onCreate = vi.fn(() => saving);
    const { user, onClose } = setup({ onCreate });
    await toFormula(user);
    await insertCost(user);
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await saveAs(user);

    await user.click(screen.getByRole('button', { name: 'Setup' }));

    expect(screen.getByRole('dialog', { name: 'Details' })).toBeInTheDocument();
    await act(() => {
      finish();
      return saving;
    });
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('offers no Duplicate in a shared formula’s Manage, whose save would end the flow', async () => {
    const cost = createAttribute({
      name: 'Cost',
      type: 'numeric-attribute',
      expression: '[Commerce.Cost]',
    });
    listed.formulas = [
      {
        name: 'Margin',
        expression: 'SUM([Cost]) / 2',
        oid: 'f2',
        measure: measureFactory.customFormula('Margin', 'SUM([Cost]) / 2', { Cost: cost }),
      },
    ];
    const { user } = setup();
    await toFormula(user);

    await user.click(screen.getByRole('tab', { name: /formulas/i }));
    await user.hover(screen.getByRole('button', { name: 'Margin' }));
    await user.click(screen.getByRole('button', { name: 'Manage Margin' }));

    expect(await screen.findByRole('region', { name: 'Manage Margin' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Duplicat/ })).toBeNull();
  });

  it('tells the host of a close once when × closes it during Save', async () => {
    let finish: () => void = () => {};
    const saving = new Promise<void>((resolve) => (finish = resolve));
    const onCreate = vi.fn(() => saving);
    const { user, onClose } = setup({ onCreate });
    await toFormula(user);
    await insertCost(user);
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await saveAs(user);

    await user.click(screen.getByRole('button', { name: 'Close' }));
    await act(() => {
      finish();
      return saving;
    });

    expect(onCreate).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('gives the focus back to what opened it once it closes, not when Next opens the editor', async () => {
    const opener = document.body.appendChild(document.createElement('button'));
    opener.focus();
    const { user, unmount } = setup();

    await toFormula(user);
    expect(opener).not.toHaveFocus();
    unmount();

    expect(opener).toHaveFocus();
    opener.remove();
  });

  it('closes on Cancel and on Escape at Create formula; Escape in the editor goes back to it', async () => {
    const { user, onClose } = setup();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);

    await toFormula(user);
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: 'Create formula' })).toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('SharedFormulaCreateDialog where the instance has shared formulas off', () => {
  afterEach(() => {
    setting.value = true;
  });

  it('says so and offers only Close', async () => {
    setting.value = false;
    const { onClose, user } = setup();

    expect(screen.getByRole('dialog', { name: 'Create formula' })).toBeInTheDocument();
    expect(screen.getByText(/shared formulas are turned off/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();

    // The footer's Close, beside the title bar's ×.
    await user.click(screen.getByText('Close', { selector: 'button' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('waits for the setting rather than saying they are off', () => {
    setting.value = undefined;
    setup();

    expect(screen.queryByText(/shared formulas are turned off/i)).toBeNull();
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
  });

  it('hands the host’s own setting over', () => {
    setup({ config: { sharedFormulas: false } });

    expect(setting.host).toBe(false);
  });

  it('asks the instance for no data sources while they are off', () => {
    setting.value = false;
    setup({ dataSources: undefined });

    expect(instance.asked).toBe(false);
  });

  it('stops loading the editor’s columns and shared formulas once they are turned off', async () => {
    const { user, rerender } = setup();
    await toFormula(user);
    expect(asked.columns).toBe(true);
    expect(asked.formulasFor).toEqual(ecommerce);

    setting.value = false;
    rerender();

    expect(screen.getByText(/shared formulas are turned off/i)).toBeInTheDocument();
    expect(asked.columns).toBe(false);
    expect(asked.formulasFor).toBeUndefined();
  });
});
