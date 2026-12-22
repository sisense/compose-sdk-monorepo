import { createAttribute } from '@sisense/sdk-data';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { FormulaUsage } from '../core/formula-usage';
import type { FormulaColumn } from '../types';
import { SharedFormulaManage } from './shared-formula-manage';
import { formatModified } from './shared-formula-tooltip';

vi.mock('./results-preview', () => ({ ResultsPreview: () => null }));

const unused: FormulaUsage = { total: 0, unknown: false, groups: [] };
const formula = {
  name: 'Returning customer share',
  expression: 'COUNT([Returning Order ID]) / COUNT([Order ID])',
  oid: 'f3',
  lastUpdated: '2026-08-14T10:00:00Z',
};
const orderId = createAttribute({
  name: 'Order ID',
  type: 'numeric-attribute',
  expression: '[Commerce.Order ID]',
});
const columns: FormulaColumn[] = [{ name: 'Order ID', type: 'numeric', element: orderId }];
/** What the editor needs to show the formula as Edit shared formula does. */
const code = { expression: formula.expression, catalog: [], columns };

describe('SharedFormulaManage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps Show more for a cut AI context after the panel changes width while it is open', async () => {
    // jsdom lays nothing out: the text is cut while its height is held to three lines.
    let cut = true;
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(() => 100);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() =>
      cut ? 54 : 100,
    );
    const props = {
      ...code,
      formula: { ...formula, aiContext: 'Use for retention reviews. '.repeat(12) },
      dataSource: undefined,
      usage: unused,
      usageLoading: false,
    };
    const { rerender } = render(<SharedFormulaManage {...props} />);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Show more' }));
    // Open, the text is whole; the panel narrows meanwhile.
    cut = false;
    rerender(<SharedFormulaManage {...props} compact />);
    cut = true;
    await user.click(screen.getByRole('button', { name: 'Show less' }));

    // The same button, never unmounted on the way: the focus stays on it.
    expect(screen.getByRole('button', { name: 'Show more' })).toHaveFocus();
  });

  it('reads No description and Not set for empty fields, and the date of the last change', () => {
    render(
      <SharedFormulaManage
        {...code}
        formula={formula}
        dataSource={undefined}
        usage={unused}
        usageLoading={false}
      />,
    );

    expect(screen.getByText('No description')).toBeInTheDocument();
    expect(screen.getAllByText('Not set')).toHaveLength(1);
    // The date alone: no one is named as the formula's owner.
    expect(screen.getByText(formatModified(formula.lastUpdated, 'en') ?? '')).toBeInTheDocument();
    expect(screen.queryByText(/ by /)).not.toBeInTheDocument();
    expect(screen.queryByText('Name')).not.toBeInTheDocument();
    expect(screen.getByText(/Not used yet/)).toBeInTheDocument();
  });

  it('shows the formula in the editor itself, read only, with its chips and line numbers', () => {
    render(
      <SharedFormulaManage
        {...code}
        formula={formula}
        dataSource={undefined}
        usage={unused}
        usageLoading={false}
      />,
    );

    expect(document.querySelector('.cm-content')).toHaveAttribute('contenteditable', 'false');
    expect(document.querySelector('[data-chip="Order ID"]')).not.toBeNull();
    expect(document.querySelector('.cm-lineNumbers')).not.toBeNull();
  });

  it('offers no pencil and no Delete when the host cannot change the formula', () => {
    render(
      <SharedFormulaManage
        {...code}
        formula={formula}
        dataSource={undefined}
        usage={unused}
        usageLoading={false}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Edit shared formula' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit details' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete formula' })).toBeNull();
  });

  it('has a footer only to hold Delete', () => {
    const props = { ...code, formula, dataSource: undefined, usage: unused, usageLoading: false };
    const { rerender } = render(<SharedFormulaManage {...props} />);
    const view = screen.getByTestId('csdk-formula-editor-manage-view');

    // The view alone: nothing under it to hold.
    expect(view.childElementCount).toBe(1);

    rerender(<SharedFormulaManage {...props} onDelete={vi.fn()} />);

    expect(view.childElementCount).toBe(2);
  });

  it('reads Duplicating… on Duplicate while the copy is made, and takes no second press', () => {
    const props = {
      ...code,
      formula,
      dataSource: undefined,
      usage: unused,
      usageLoading: false,
      onDuplicate: vi.fn(),
    };
    const { rerender } = render(<SharedFormulaManage {...props} />);
    expect(screen.getByRole('button', { name: 'Duplicate' })).toBeEnabled();

    rerender(<SharedFormulaManage {...props} duplicateBusy />);

    expect(screen.getByRole('button', { name: 'Duplicating…' })).toBeDisabled();
  });

  it('keeps Delete formula waiting while the copy is made, since the copy closes Manage', () => {
    const props = {
      ...code,
      formula,
      dataSource: undefined,
      usage: unused,
      usageLoading: false,
      onDuplicate: vi.fn(),
      onDelete: vi.fn(),
    };
    const { rerender } = render(<SharedFormulaManage {...props} />);
    expect(screen.getByRole('button', { name: 'Delete formula' })).toBeEnabled();

    rerender(<SharedFormulaManage {...props} duplicateBusy />);

    expect(screen.getByRole('button', { name: 'Delete formula' })).toBeDisabled();
  });

  it('counts the references only once they are known, after the loader’s beat', async () => {
    const used: FormulaUsage = {
      total: 3,
      unknown: false,
      groups: [
        { key: 'dashboards', items: [{ name: 'Q3 review' }] },
        { key: 'widgets', items: [{ name: 'A' }, { name: 'B' }] },
      ],
    };
    const { rerender } = render(
      <SharedFormulaManage
        {...code}
        formula={formula}
        dataSource={undefined}
        usage={used}
        usageLoading
      />,
    );
    expect(screen.getByText('Used in')).toBeInTheDocument();
    expect(screen.queryByText('Used in (3)')).toBeNull();

    rerender(
      <SharedFormulaManage
        {...code}
        formula={formula}
        dataSource={undefined}
        usage={used}
        usageLoading={false}
      />,
    );
    // The loader holds for a beat, so a quick answer does not flash it.
    expect(screen.queryByText('Used in (3)')).toBeNull();
    expect(await screen.findByText('Used in (3)')).toBeInTheDocument();
  });
});
