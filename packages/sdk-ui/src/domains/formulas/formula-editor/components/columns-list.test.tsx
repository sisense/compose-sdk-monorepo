import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { FormulaColumn } from '../types';
import { ColumnsList } from './catalog-content';

const columns: FormulaColumn[] = [
  { name: 'Cost', table: 'Commerce', type: 'numeric', element: {} as FormulaColumn['element'] },
  { name: 'Condition', table: 'Commerce', type: 'text', element: {} as FormulaColumn['element'] },
  { name: 'Date', table: 'Commerce', type: 'datetime', element: {} as FormulaColumn['element'] },
  { name: 'Brand ID', table: 'Brand', type: 'numeric', element: {} as FormulaColumn['element'] },
  { name: 'Brand ID', table: 'Commerce', type: 'numeric', element: {} as FormulaColumn['element'] },
];

const setup = () => {
  const onInsertAggregated = vi.fn();
  const view = render(
    <ColumnsList columns={columns} query="" onInsertAggregated={onInsertAggregated} />,
  );
  return { onInsertAggregated, user: userEvent.setup(), view };
};

describe('ColumnsList', () => {
  it('inserts the type default when the row itself is clicked', async () => {
    const { onInsertAggregated, user } = setup();

    await user.click(screen.getByText('Cost'));

    expect(onInsertAggregated).toHaveBeenCalledWith(
      columns[0],
      expect.objectContaining({ fn: 'SUM' }),
    );
  });

  it('opens the aggregation menu from the row kebab', async () => {
    const { user } = setup();

    await user.hover(screen.getByText('Cost'));
    await user.click(screen.getByLabelText('Aggregations for Commerce Cost'));

    const menu = await screen.findByRole('menu');
    expect(within(menu).getByText('Sum')).toBeInTheDocument();
    expect(within(menu).getByText('Standard deviation')).toBeInTheDocument();
  });

  it('offers only the counts on a text column — no Sum', async () => {
    const { user } = setup();

    await user.hover(screen.getByText('Condition'));
    await user.click(screen.getByLabelText('Aggregations for Commerce Condition'));

    const menu = await screen.findByRole('menu');
    expect(within(menu).getByText('Count unique')).toBeInTheDocument();
    expect(within(menu).queryByText('Sum')).not.toBeInTheDocument();
  });

  it('offers date levels, their counts, and a Time submenu on a date column', async () => {
    const { user } = setup();

    await user.hover(screen.getByText('Date'));
    await user.click(screen.getByLabelText('Aggregations for Commerce Date'));

    const menu = await screen.findByRole('menu');
    expect(within(menu).getByText('Years')).toBeInTheDocument();
    expect(within(menu).getByText('# of months')).toBeInTheDocument();
    // Sub-day levels hide behind `Time` rather than lengthening the list.
    expect(within(menu).getByText('Time')).toBeInTheDocument();
    expect(within(menu).queryByText('Round to 30 min')).not.toBeInTheDocument();
    await user.hover(within(menu).getByText('Time'));
    expect(await within(menu).findByText('Round to 30 min')).toBeInTheDocument();
  });

  it("gives the focus back to the row's ⋮ when its menu closes, the pointer gone", async () => {
    const { user } = setup();
    const name = screen.getByText('Cost');
    const kebab = screen.getByLabelText('Aggregations for Commerce Cost');

    await user.hover(name);
    await user.click(kebab);
    // On its first entry: the list's menu has no option in force.
    expect(within(await screen.findByRole('menu')).getAllByRole('menuitemradio')[0]).toHaveFocus();
    await user.unhover(name);
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(kebab).toHaveFocus();
    expect(kebab).toBeVisible();
  });

  it('inserts the picked aggregation and closes the menu', async () => {
    const { onInsertAggregated, user } = setup();

    await user.hover(screen.getByText('Cost'));
    await user.click(screen.getByLabelText('Aggregations for Commerce Cost'));
    await user.click(within(await screen.findByRole('menu')).getByText('Median'));

    expect(onInsertAggregated).toHaveBeenCalledWith(
      columns[0],
      expect.objectContaining({ fn: 'MEDIAN' }),
    );
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('keeps same-named columns in different tables independent', async () => {
    const { user } = setup();

    // "Brand ID" exists in both Brand and Commerce. Both rows exist and are addressable by table;
    // hovering one reveals only that row's kebab. Commerce comes first, being seen first.
    const [commerceRow, brandRow] = screen.getAllByText('Brand ID');
    await user.hover(commerceRow);

    expect(screen.getByLabelText('Aggregations for Commerce Brand ID')).toBeVisible();
    expect(screen.getByLabelText('Aggregations for Brand Brand ID')).not.toBeVisible();

    await user.hover(brandRow);

    expect(screen.getByLabelText('Aggregations for Brand Brand ID')).toBeVisible();
    expect(screen.getByLabelText('Aggregations for Commerce Brand ID')).not.toBeVisible();
  });

  it('inserts the column of the row clicked, not another with its name', async () => {
    const { onInsertAggregated, user } = setup();

    const [, brandRow] = screen.getAllByText('Brand ID');
    await user.click(brandRow);

    expect(onInsertAggregated).toHaveBeenCalledWith(columns[3], expect.anything());
  });

  it('inserts from the keyboard, and shows the row menu to a focused row', async () => {
    const { onInsertAggregated, user } = setup();

    const row = screen.getByText('Cost').closest<HTMLElement>('[role="button"]');
    act(() => row?.focus());
    expect(screen.getByLabelText('Aggregations for Commerce Cost')).toBeVisible();
    await user.keyboard('{Enter}');

    expect(onInsertAggregated).toHaveBeenCalledWith(
      columns[0],
      expect.objectContaining({ fn: 'SUM' }),
    );
  });

  it('shows every table expanded by default', () => {
    setup();

    // Collapse-all starts at 0, which must not be mistaken for "collapse everything".
    expect(screen.getByText('Cost')).toBeInTheDocument();
    expect(screen.getByText('Condition')).toBeInTheDocument();
  });

  it('filters by COLUMN name', () => {
    render(<ColumnsList columns={columns} query="cond" onInsertAggregated={vi.fn()} />);

    // A matched name is split around its highlight, so assert on the row's intact label.
    expect(screen.getByLabelText('Aggregations for Commerce Condition')).toBeInTheDocument();
    expect(screen.queryByLabelText('Aggregations for Commerce Cost')).not.toBeInTheDocument();
  });

  it("filters by TABLE name, keeping all of that table's columns", () => {
    render(<ColumnsList columns={columns} query="commerce" onInsertAggregated={vi.fn()} />);

    // Every Commerce column survives — including ones whose own name has no "commerce" in it —
    // and the Brand table drops out entirely.
    expect(screen.getByLabelText('Aggregations for Commerce Cost')).toBeInTheDocument();
    expect(screen.getByLabelText('Aggregations for Commerce Condition')).toBeInTheDocument();
    expect(screen.getByLabelText('Aggregations for Commerce Date')).toBeInTheDocument();
    expect(screen.queryByLabelText('Aggregations for Brand Brand ID')).not.toBeInTheDocument();
  });

  it('collapses a table when its header is clicked', async () => {
    const { user } = setup();

    expect(screen.getByText('Cost')).toBeInTheDocument();
    await user.click(screen.getByText('Commerce'));

    expect(screen.queryByText('Cost')).not.toBeInTheDocument();
  });

  it('ignores a header pressed during a search: the table is open once the search is cleared', async () => {
    const user = userEvent.setup();
    const list = (query: string) => (
      <ColumnsList columns={columns} query={query} onInsertAggregated={vi.fn()} />
    );
    const { rerender } = render(list('cost'));

    await user.click(screen.getByText('Commerce'));
    rerender(list(''));

    expect(screen.getByText('Condition')).toBeInTheDocument();
  });
});

describe('ColumnsList in a calculated dimension', () => {
  const setupRaw = () => {
    const onInsertAggregated = vi.fn();
    render(
      <ColumnsList columns={columns} query="" onInsertAggregated={onInsertAggregated} rawOnly />,
    );
    return { onInsertAggregated, user: userEvent.setup() };
  };

  it('inserts every column as it is, a number and a date too', async () => {
    const { onInsertAggregated, user } = setupRaw();

    await user.click(screen.getByText('Cost'));
    await user.click(screen.getByText('Date'));

    expect(onInsertAggregated).toHaveBeenNthCalledWith(
      1,
      columns[0],
      expect.objectContaining({ name: 'All items', fn: null }),
    );
    expect(onInsertAggregated).toHaveBeenNthCalledWith(
      2,
      columns[2],
      expect.objectContaining({ name: 'All items', fn: null }),
    );
    // No level either: the date is read whole, as Fusion inserts it.
    expect(onInsertAggregated.mock.calls[1][1].level).toBeUndefined();
  });

  it('offers no aggregations, and says what a click inserts', async () => {
    const { user } = setupRaw();

    await user.hover(screen.getByText('Cost'));

    expect(screen.queryByLabelText('Aggregations for Commerce Cost')).toBeNull();
    expect(screen.getByText('All items')).toBeInTheDocument();
  });
});
