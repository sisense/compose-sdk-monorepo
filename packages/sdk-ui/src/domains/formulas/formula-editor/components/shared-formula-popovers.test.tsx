import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { FormulaUsage } from '../core/formula-usage';
import { SharedFormulaDeletePopover, SharedFormulaUsagePopover } from './shared-formula-popovers';

/** A row of the small editor's rail, beside a metadata panel: there is room on its right. */
const row = { top: 140, bottom: 170, left: 722, right: 968 } as DOMRect;

const used: FormulaUsage = {
  total: 3,
  unknown: false,
  groups: [
    { key: 'dashboards', label: 'Dashboards', items: [{ name: 'Q3 review', dashboardOid: 'd1' }] },
    {
      key: 'widgets',
      label: 'Widgets',
      items: [
        { name: 'Revenue by brand', where: 'Q3 review', dashboardOid: 'd1' },
        { name: 'AOV trend', where: 'Q3 review', dashboardOid: 'd1' },
      ],
    },
  ],
};
const unused: FormulaUsage = { total: 0, unknown: false, groups: [] };

beforeEach(() => {
  window.innerWidth = 1440;
  window.innerHeight = 900;
});

describe('Where used', () => {
  it('opens beside the row, listing the references with links to their dashboards', () => {
    render(
      <SharedFormulaUsagePopover
        anchor={row}
        name="Average order value"
        usage={used}
        isLoading={false}
        dashboardHref={(oid) => `https://host/dash/${oid}`}
        onClose={vi.fn()}
      />,
    );

    const popover = screen.getByRole('dialog', { name: 'Where used' });
    expect(popover.style.left).toBe(`${row.right}px`);
    expect(popover.style.top).toBe(`${row.top}px`);
    expect(screen.getByText(/3 references/)).toBeInTheDocument();
    expect(screen.getByText('Revenue by brand')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /open q3 review/i })[0]).toHaveAttribute(
      'href',
      'https://host/dash/d1',
    );
  });

  it('closes on Escape and on a press outside it, never over the page', async () => {
    const onClose = vi.fn();
    const { container } = render(
      <SharedFormulaUsagePopover
        anchor={row}
        name="Average order value"
        usage={used}
        isLoading={false}
        onClose={onClose}
      />,
    );
    const user = userEvent.setup();

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);

    // The transparent layer under the popover takes the press, so nothing behind it does.
    const layer = container.firstElementChild;
    if (!layer) throw new Error('expected the layer under the popover');
    await user.click(layer);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('Delete', () => {
  it('says why a referenced formula cannot be deleted, with the way to its references', async () => {
    const onSeeUsage = vi.fn();
    const onConfirm = vi.fn();
    render(
      <SharedFormulaDeletePopover
        anchor={row}
        name="Average order value"
        usage={used}
        isLoading={false}
        onSeeUsage={onSeeUsage}
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />,
    );
    const user = userEvent.setup();

    expect(screen.getByRole('alertdialog', { name: 'Delete shared formula' })).toBeInTheDocument();
    expect(screen.getByText(/cannot be deleted while it is in use/)).toBeInTheDocument();
    expect(screen.getByText(/2 widgets and 1 dashboard/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'See where it is used' }));
    expect(onSeeUsage).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('says the references could not be checked, not that the formula is in use', () => {
    render(
      <SharedFormulaDeletePopover
        anchor={row}
        name="Average order value"
        usage={{ total: 0, unknown: true, groups: [] }}
        isLoading={false}
        onSeeUsage={vi.fn()}
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText(/cannot be deleted right now/)).toBeInTheDocument();
    expect(screen.queryByText(/while it is in use/)).not.toBeInTheDocument();
    expect(screen.getByText(/references could not be checked/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();
  });

  it('confirms the delete of a formula nothing references', async () => {
    const onConfirm = vi.fn();
    render(
      <SharedFormulaDeletePopover
        anchor={row}
        name="Returning customer share"
        usage={unused}
        isLoading={false}
        onSeeUsage={vi.fn()}
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText(/will be removed from the library/)).toBeInTheDocument();
    // A keyboard user starts inside it, not on the row behind it.
    expect(screen.getByRole('alertdialog')).toContainElement(document.activeElement as HTMLElement);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('says why the last delete failed, and keeps Delete to try again', () => {
    render(
      <SharedFormulaDeletePopover
        anchor={row}
        name="Returning customer share"
        usage={unused}
        isLoading={false}
        error="The formula could not be deleted (403)."
        onSeeUsage={vi.fn()}
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('The formula could not be deleted (403).');
    expect(screen.getByRole('button', { name: 'Delete' })).toBeEnabled();
  });

  it('opens left of the rail when there is no room on its right', () => {
    // The large editor's rail, 40px off the screen's edge.
    const largeRow = { top: 180, bottom: 210, left: 1100, right: 1399 } as DOMRect;
    render(
      <SharedFormulaDeletePopover
        anchor={largeRow}
        name="Returning customer share"
        usage={unused}
        isLoading={false}
        onSeeUsage={vi.fn()}
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const popover = screen.getByRole('alertdialog');
    expect(Number.parseInt(popover.style.left, 10)).toBeLessThan(largeRow.left);
  });

  it('opens where the row menu did — right of its button — when it came from that menu', () => {
    const button = { top: 143, bottom: 167, left: 936, right: 960 };
    render(
      <SharedFormulaUsagePopover
        anchor={row}
        button={button}
        name="Average order value"
        usage={used}
        isLoading={false}
        onClose={vi.fn()}
      />,
    );

    const popover = screen.getByRole('dialog', { name: 'Where used' });
    expect(popover.style.left).toBe(`${button.right + 2}px`);
    expect(popover.style.top).toBe(`${row.top - 1}px`);
  });

  it('opens where the row menu did — below its button — when the right side has no room', () => {
    const largeRow = { top: 180, bottom: 210, left: 1100, right: 1399 } as DOMRect;
    const button = { top: 183, bottom: 207, left: 1367, right: 1391 };
    render(
      <SharedFormulaDeletePopover
        anchor={largeRow}
        button={button}
        name="Returning customer share"
        usage={unused}
        isLoading={false}
        onSeeUsage={vi.fn()}
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const popover = screen.getByRole('alertdialog');
    expect(popover.style.top).toBe(`${button.bottom + 2}px`);
    expect(popover.style.left).toBe(`${button.right - 308}px`);
  });
});
