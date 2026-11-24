import { createAttribute, type DataSource, measureFactory } from '@sisense/sdk-data';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import type { SharedFormula } from '../types';
import { SharedFormulaManageDialog } from './shared-formula-manage-dialog';

vi.mock('../hooks/use-formula-ai', () => ({
  useFormulaAi: () => ({ isAvailable: false, generate: vi.fn(), explain: vi.fn() }),
}));
vi.mock('../hooks/use-server-validation', () => ({
  useServerValidation: () => ({ isValidating: false, serverDiagnostic: null }),
}));
vi.mock('./results-preview', () => ({ ResultsPreview: () => null }));

const references = vi.hoisted(() => ({
  usage: { total: 0, unknown: false, groups: [] },
}));
vi.mock('../hooks/use-formula-usage', () => ({
  useFormulaUsage: () => ({ usage: references.usage, isLoading: false }),
}));

// The data source's fields, as the instance lists them.
const instance = vi.hoisted(() => ({ fields: [] as unknown[], isLoading: false, asked: false }));
vi.mock('@/domains/data-browser/data-source-dimensional-model', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetDataSourceFields: ({ enabled }: { enabled?: boolean }) => {
    if (enabled) instance.asked = true;
    return enabled
      ? { dataSourceFields: instance.fields, isLoading: instance.isLoading }
      : { dataSourceFields: undefined, isLoading: false };
  },
}));

// The data source's shared formulas, as the instance lists them; `refresh` reloads them.
const listed = vi.hoisted((): { formulas: SharedFormula[]; refresh: Mock; source: unknown } => ({
  formulas: [],
  refresh: vi.fn(),
  source: undefined,
}));
vi.mock('../hooks/use-shared-formulas', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useSharedFormulas: (source?: unknown) => {
    listed.source = source;
    return {
      formulas: listed.formulas,
      isLoading: false,
      isError: false,
      refresh: listed.refresh,
      create: () => Promise.resolve(),
      update: () => Promise.resolve(),
      remove: () => Promise.resolve(),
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

const dataSource: DataSource = { title: 'Sample ECommerce', type: 'elasticube' };
const costField = {
  id: '[Commerce.Cost]',
  type: 'measure',
  dimtype: 'numeric',
  column: 'Cost',
  table: 'Commerce',
  title: 'Cost',
  tableTitle: 'Commerce',
  merged: false,
  indexed: false,
};
const costPerUnit: SharedFormula = {
  name: 'Cost per unit',
  expression: 'SUM([Cost]) / 12',
  oid: 'f1',
  description: 'Cost spread over the year.',
};

const setup = (props: Partial<React.ComponentProps<typeof SharedFormulaManageDialog>> = {}) => {
  const handlers = { onClose: vi.fn(), onUpdate: vi.fn(), onDelete: vi.fn() };
  const dialog = () => (
    <SharedFormulaManageDialog
      formula={costPerUnit}
      dataSource={dataSource}
      access="edit"
      {...handlers}
      {...props}
    />
  );
  const { rerender, unmount } = render(dialog());
  return {
    ...handlers,
    user: userEvent.setup({ delay: null }),
    rerender: () => rerender(dialog()),
    unmount,
  };
};
const overview = () => screen.queryByRole('region', { name: 'Manage Cost per unit' });

describe('SharedFormulaManageDialog', () => {
  beforeEach(() => {
    references.usage = { total: 0, unknown: false, groups: [] };
    instance.fields = [costField];
    instance.isLoading = false;
    instance.asked = false;
    listed.formulas = [];
    listed.refresh.mockClear();
  });

  it('opens on the overview, titled by the formula alone, with no Back and no size to change', () => {
    setup();

    expect(overview()).toBeVisible();
    expect(screen.getByRole('dialog', { name: 'Cost per unit' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Back/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Expand' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Collapse' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit formula' })).toBeNull();
  });

  it('switches its own size for a host that listens for it but does not pass one', async () => {
    const onSizeChange = vi.fn();
    const { user } = setup({ onSizeChange });

    await user.click(screen.getByRole('button', { name: 'Collapse' }));

    expect(onSizeChange).toHaveBeenCalledWith('small');
    expect(screen.getByRole('button', { name: 'Expand' })).toBeInTheDocument();
  });

  it('offers no pencil and no Delete with view access, even with the handlers', () => {
    setup({ access: 'view' });

    expect(overview()).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Edit shared formula' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit details' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete formula' })).toBeNull();
  });

  it('offers the pencils and Delete with edit access', () => {
    setup();

    expect(screen.getByRole('button', { name: 'Edit shared formula' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit details' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete formula' })).toBeInTheDocument();
  });

  it('closes on × and on Escape from the overview', async () => {
    const { onClose, user } = setup({ access: 'view' });

    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('edits the formula under its own name, and saves back to the overview', async () => {
    const { onUpdate, onClose, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));

    // `← Cost per unit › Edit shared formula`: no Edit formula crumb, since nothing is open under it.
    expect(screen.getByRole('button', { name: 'Cost per unit' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit formula' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Back to Cost per unit' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onUpdate).toHaveBeenCalledWith(
      'f1',
      expect.objectContaining({ name: 'Cost per unit', expression: 'SUM([Cost]) / 12' }),
    );
    expect(await screen.findByRole('region', { name: 'Manage Cost per unit' })).toBeVisible();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('reloads its own list after a save and shows that copy, saving under it', async () => {
    listed.formulas = [costPerUnit];
    const { onUpdate, user, rerender } = setup();

    await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(listed.refresh).toHaveBeenCalledTimes(1));
    // The reload brings the formula renamed — in Edit details, or by someone else — while the host
    // keeps the one it opened with.
    const renamed = { ...costPerUnit, name: 'Unit cost', description: 'Cost per unit of stock.' };
    listed.formulas = [renamed];
    rerender();

    expect(await screen.findByRole('region', { name: 'Manage Unit cost' })).toBeVisible();
    expect(screen.getByRole('dialog', { name: 'Unit cost' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onUpdate).toHaveBeenLastCalledWith(
      'f1',
      expect.objectContaining({ name: 'Unit cost', description: 'Cost per unit of stock.' }),
    );
  });

  it('goes back from Edit details to the overview, and only from there out', async () => {
    const { onClose, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Edit details' }));
    await user.keyboard('{Escape}');

    expect(overview()).toBeVisible();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('duplicates through onCreate, reloads its list and closes', async () => {
    const cost = createAttribute({
      name: 'Cost',
      type: 'numeric-attribute',
      expression: '[Commerce.Cost]',
    });
    const measure = measureFactory.customFormula('Cost per unit', 'SUM([Cost]) / 12', {
      Cost: cost,
    });
    const onCreate = vi.fn(() => Promise.resolve());
    const { onClose, user } = setup({ formula: { ...costPerUnit, measure }, onCreate });

    await user.click(screen.getByRole('button', { name: 'Duplicate' }));

    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Copy of Cost per unit', expression: 'SUM([Cost]) / 12' }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(listed.refresh).toHaveBeenCalled();
  });

  it('closes once a delete has gone through', async () => {
    const { onDelete, onClose, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Delete formula' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(onDelete).toHaveBeenCalledWith(expect.objectContaining({ oid: 'f1' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('stays open with the reason when the delete is refused', async () => {
    const { onClose, user } = setup({
      onDelete: vi.fn().mockRejectedValue(new Error('Not allowed.')),
    });

    await user.click(screen.getByRole('button', { name: 'Delete formula' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('Not allowed.')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('opens a calculated dimension as one: columns read raw, and only its kind of shared formula', async () => {
    const costBand: SharedFormula = {
      name: 'Cost band',
      expression: "IF([Cost] > 100, 'High', 'Low')",
      oid: 'f2',
      kind: 'calculated_dimension',
    };
    const costBucket: SharedFormula = {
      name: 'Cost bucket',
      expression: 'ROUND([Cost] / 100, 0)',
      oid: 'f3',
      kind: 'calculated_dimension',
    };
    listed.formulas = [costPerUnit, costBucket];
    const { user } = setup({ formula: costBand });

    await user.click(screen.getByRole('button', { name: 'Edit shared formula' }));
    await user.click(screen.getByRole('tab', { name: 'Columns' }));
    expect(screen.getByText('Commerce')).toBeInTheDocument();
    // A measure mounts the row's menu button even before a hover; a calculated dimension has none.
    expect(screen.queryByLabelText('Aggregations for Commerce Cost')).toBeNull();

    await user.click(screen.getByRole('tab', { name: 'Shared formulas' }));
    expect(screen.getByText('Cost bucket')).toBeInTheDocument();
    expect(screen.queryByText('Cost per unit')).toBeNull();
  });

  it('loads the columns from the data source', () => {
    setup();

    expect(instance.asked).toBe(true);
    expect(document.querySelector('[data-chip="Cost"]')).not.toBeNull();
  });

  it('gives the focus back to the row that opened it once it closes', () => {
    const row = document.body.appendChild(document.createElement('button'));
    row.focus();
    const { unmount } = setup();
    expect(row).not.toHaveFocus();

    unmount();
    expect(row).toHaveFocus();
    row.remove();
  });

  it('shows a placeholder with no OK while the columns load', () => {
    instance.isLoading = true;
    setup();

    expect(screen.getByRole('status', { name: 'Loading the formula editor' })).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Cost per unit' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'OK' })).toBeNull();
  });
});

describe('SharedFormulaManageDialog where the instance has shared formulas off', () => {
  beforeEach(() => {
    instance.asked = false;
    setting.value = false;
  });
  afterEach(() => {
    setting.value = true;
  });

  it('says so under the formula’s name, offers only Close and loads nothing', async () => {
    const { onClose, user } = setup();

    expect(screen.getByRole('dialog', { name: 'Cost per unit' })).toBeInTheDocument();
    expect(screen.getByText(/shared formulas are turned off/i)).toBeInTheDocument();
    expect(overview()).toBeNull();
    expect(instance.asked).toBe(false);
    expect(listed.source).toBeUndefined();

    // The footer's Close, beside the title bar's ×.
    await user.click(screen.getByText('Close', { selector: 'button' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('hands the host’s own setting over', () => {
    setup({ config: { sharedFormulas: false } });

    expect(setting.host).toBe(false);
  });
});
