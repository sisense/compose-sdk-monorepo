import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type TitleCrumb, TitlePath } from './title-path';

const crumbs = (...labels: string[]): TitleCrumb[] =>
  labels.map((label) => ({ label, onSelect: vi.fn() }));

// The deepest path the editor has: a filter on the formula an edit flow changes.
const deepest = () =>
  crumbs('Add a Field', 'Create new formula', 'Cost per unit', 'Edit shared formula');

describe('TitlePath', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the level above as a button that goes straight to it, and the title as text', async () => {
    const path = crumbs('Cost per unit');
    render(<TitlePath crumbs={path} title="Brand filter" />);
    const user = userEvent.setup({ delay: null });

    await user.click(screen.getByRole('button', { name: 'Cost per unit' }));

    expect(path[0].onSelect).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByText('Brand filter')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show the levels in between' })).toBeNull();
  });

  it('lets a long title give way whole, alone or beside the parent', () => {
    // Flex factors that sum below 1 take only that share of the overflow: a long title ran over
    // the bar's Expand and Close.
    const shrinkOf = (text: string) => Number(getComputedStyle(screen.getByText(text)).flexShrink);
    const { rerender } = render(<TitlePath crumbs={[]} title="A formula with a very long name" />);

    expect(shrinkOf('A formula with a very long name')).toBeGreaterThanOrEqual(1);

    rerender(<TitlePath crumbs={crumbs('Cost per unit')} title="Edit details" />);

    expect(shrinkOf('Cost per unit') + shrinkOf('Edit details')).toBeGreaterThanOrEqual(1);
    // The title still gives way last.
    expect(shrinkOf('Edit details')).toBeLessThan(shrinkOf('Cost per unit'));
  });

  it('shows only the parent, the levels above it folded into `…`', () => {
    render(<TitlePath crumbs={deepest()} title="Brand filter" />);

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      '…',
      'Edit shared formula',
    ]);
  });

  it('keeps a shared formula’s name in front of a step of its flow', () => {
    const path: TitleCrumb[] = [
      { label: 'Your formula', onSelect: vi.fn() },
      { label: 'Cost per unit', name: true, onSelect: vi.fn() },
      { label: 'Edit formula', onSelect: vi.fn() },
    ];
    render(<TitlePath crumbs={path} title="Brand filter" />);

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      '…',
      'Cost per unit',
      'Edit formula',
    ]);
  });

  it('marks the open step of a flow as the current one, and only it', () => {
    render(
      <TitlePath
        crumbs={[]}
        title="Create formula"
        steps={[
          { label: 'Setup', onSelect: vi.fn() },
          { label: 'Formula', current: true },
          { label: 'Details' },
        ]}
      />,
    );

    expect(screen.getByText('Formula')).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('button', { name: 'Setup' })).not.toHaveAttribute('aria-current');
    expect(screen.getByText('Details')).not.toHaveAttribute('aria-current');
  });

  it('lists the folded levels under `…`, and goes to the one picked', async () => {
    const path = deepest();
    render(<TitlePath crumbs={path} title="Brand filter" />);
    const user = userEvent.setup({ delay: null });

    await user.click(screen.getByRole('button', { name: 'Show the levels in between' }));

    const menu = screen.getByRole('menu', { name: 'The levels in between' });
    const items = within(menu).getAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'Add a Field',
      'Create new formula',
      'Cost per unit',
    ]);
    expect(items[0]).toHaveFocus();

    await user.keyboard('{ArrowDown}{Enter}');

    expect(path[1].onSelect).toHaveBeenCalledTimes(1);
    expect(path[0].onSelect).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('makes the level under the pointer the active one, which the arrows go on from', async () => {
    const path = crumbs('Add a Field', 'One', 'Two', 'Three', 'Edit shared formula');
    render(<TitlePath crumbs={path} title="Brand filter" />);
    const user = userEvent.setup({ delay: null });

    await user.click(screen.getByRole('button', { name: 'Show the levels in between' }));
    const items = within(screen.getByRole('menu')).getAllByRole('menuitem');
    expect(items[0]).toHaveFocus();

    await user.hover(items[1]);
    expect(items[1]).toHaveFocus();
    await user.keyboard('{ArrowDown}{Enter}');

    expect(path[2].onSelect).toHaveBeenCalledTimes(1);
  });

  describe('in a bar too narrow for the path', () => {
    // Every label 100 px in 400 px.
    beforeEach(() => {
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100);
      vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(400);
    });

    it('closes the list alone on Escape, with the focus back on `…`', async () => {
      const path = deepest();
      render(<TitlePath crumbs={path} title="Brand filter" />);
      const user = userEvent.setup({ delay: null });
      const fold = screen.getByRole('button', { name: 'Show the levels in between' });

      await user.click(fold);
      await user.keyboard('{Escape}');

      expect(screen.queryByRole('menu')).toBeNull();
      expect(fold).toHaveFocus();
      expect(fold).toHaveAttribute('aria-expanded', 'false');
      path.forEach((crumb) => expect(crumb.onSelect).not.toHaveBeenCalled());
    });
  });
});
