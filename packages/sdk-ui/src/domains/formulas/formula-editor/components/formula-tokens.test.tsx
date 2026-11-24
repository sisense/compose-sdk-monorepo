import { createAttribute, measureFactory } from '@sisense/sdk-data';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import {
  type AggregationOption,
  aggregationsForColumn,
  ALL_ITEMS,
} from '../core/column-aggregations';
import { bindToken } from '../core/formula-token';
import { tokens as T } from '../tokens';
import type { FormulaColumn } from '../types';
import { FieldChipPopover } from './field-chip-popover';

/**
 * The declarations of the stylesheet's `:hover` rules that match `element`.
 *
 * @param element - The element under the pointer.
 * @returns Those declarations, merged in document order.
 */
const hoverStyleOf = (element: Element) => {
  // A plain record, not a CSSStyleDeclaration: jsdom's drops values that hold a `var()`, which the
  // themed tokens are.
  const declared: Record<string, string> = {};
  Array.from(document.styleSheets)
    .flatMap((sheet) => Array.from(sheet.cssRules))
    .filter(
      (rule): rule is CSSStyleRule =>
        rule instanceof CSSStyleRule &&
        rule.selectorText.includes(':hover') &&
        element.matches(rule.selectorText.replace(/:hover/g, '')),
    )
    .forEach((rule) =>
      Array.from(rule.style).forEach((name) => {
        declared[name] = rule.style.getPropertyValue(name);
      }),
    );
  return declared;
};

const dataSource = { title: 'Sample ECommerce', live: false };
const cost = createAttribute({
  name: 'Cost',
  type: 'numeric-attribute',
  expression: '[Commerce.Cost]',
  dataSource,
});
const costColumn: FormulaColumn = {
  name: 'Cost',
  type: 'numeric',
  table: 'Commerce',
  element: cost,
};

const anchor = () => {
  const element = document.createElement('span');
  document.body.appendChild(element);
  return element;
};

const setup = (
  column: FormulaColumn,
  overrides: Partial<Parameters<typeof FieldChipPopover>[0]> = {},
) => {
  const onChangeAggregation = vi.fn();
  const onRename = vi.fn();
  const onOpenFilterEditor = vi.fn();
  const onClearFilter = vi.fn();
  const view = render(
    <FieldChipPopover
      name={column.name}
      column={column}
      anchorEl={anchor()}
      hasFilter={false}
      onRename={onRename}
      onOpenFilterEditor={onOpenFilterEditor}
      onClearFilter={onClearFilter}
      onChangeAggregation={onChangeAggregation}
      onClose={vi.fn()}
      {...overrides}
    />,
  );
  return {
    unmount: view.unmount,
    user: userEvent.setup(),
    onChangeAggregation,
    onRename,
    onOpenFilterEditor,
    onClearFilter,
  };
};

/** Binds a token as the editor does; a binding the column cannot take fails the test here. */
const bind = (column: FormulaColumn, option: AggregationOption, overrides?: { name?: string }) => {
  const token = bindToken(column, option, overrides);
  if (!token) throw new Error(`cannot bind "${column.name}" to ${option.name}`);
  return token;
};

const sum = aggregationsForColumn(costColumn)[1].options[0];
const summed = bind(costColumn, sum);

describe('the token card', () => {
  it('shows the source the user cannot change, whatever the token is called', () => {
    const renamed = bind(costColumn, sum, { name: 'Cost of goods' });
    setup(renamed);

    expect(screen.getByText('Commerce')).toBeInTheDocument();
    // The column row still says which Cost this is.
    expect(screen.getByText('Cost')).toBeInTheDocument();
    expect(screen.getByLabelText('Rename this token')).toHaveValue('Cost of goods');
  });

  it('offers the aggregation on a plain column too, not only on a value', () => {
    setup(bind(costColumn, ALL_ITEMS));

    expect(screen.getByText('All items')).toBeInTheDocument();
  });

  it('offers a filter only on an All-items column', () => {
    const { unmount } = setup(bind(costColumn, ALL_ITEMS));
    expect(screen.getByRole('button', { name: 'Add filter' })).toBeInTheDocument();
    unmount();

    // Once it is aggregated there is nothing left to filter, so the row is gone — not disabled.
    setup(summed);
    expect(screen.queryByRole('button', { name: 'Add filter' })).not.toBeInTheDocument();
    expect(screen.queryByText('Filter')).not.toBeInTheDocument();
  });

  it('changes the aggregation from the same menu the column list uses', async () => {
    const { user, onChangeAggregation } = setup(summed);

    await user.click(screen.getByText('Sum'));
    const menu = await screen.findByRole('menu');
    // The full numeric set, in the design's order — and aggregations only.
    expect(within(menu).getByText('Standard deviation')).toBeInTheDocument();
    expect(within(menu).queryByText('Filter')).not.toBeInTheDocument();

    await user.click(within(menu).getByText('Average'));
    expect(onChangeAggregation).toHaveBeenCalledWith(
      expect.objectContaining({ fn: 'AVG', name: 'Average' }),
    );
  });

  it('closes the menu on a press outside it, without needing to leave the card', async () => {
    const { user } = setup(summed);

    await user.click(screen.getByText('Sum'));
    expect(await screen.findByRole('menu')).toBeInTheDocument();

    // A press on the card underneath used to leave the menu stranded.
    await user.click(screen.getByText('Aggregation'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('closes the menu when its own control is pressed again', async () => {
    const { user } = setup(summed);
    const control = screen.getByTitle(/how this token reads the column/i);

    await user.click(control);
    expect(await screen.findByRole('menu')).toBeInTheDocument();

    // The press closes it; the click that follows must not reopen what it just closed.
    await user.click(control);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('leaves no border behind once the pointer has gone', async () => {
    const { user } = setup(summed);
    const field = screen.getByLabelText('Rename this token');
    expect(field).toHaveStyle({ borderColor: 'transparent' });

    // jsdom never matches `:hover`, so the border under the pointer is read from the field's rule.
    expect(hoverStyleOf(field).border).toBe(`1px solid ${T.borderDefault}`);

    await user.hover(field);
    await user.unhover(field);
    expect(field).toHaveStyle({ borderColor: 'transparent' });
  });

  it('shows the pencil without waiting for a hover', () => {
    setup(summed);

    expect(screen.getByLabelText('Rename')).toBeVisible();
  });

  it('ticks the aggregation currently in force', async () => {
    const { user } = setup(summed);

    await user.click(screen.getByText('Sum'));
    const menu = await screen.findByRole('menu');
    const checked = within(menu)
      .getAllByRole('menuitemradio')
      .filter((item) => item.getAttribute('aria-checked') === 'true');
    expect(checked).toHaveLength(1);
    expect(checked[0]).toHaveTextContent('Sum');
  });

  it('renames on blur, without a save button', async () => {
    const { user, onRename } = setup(summed);

    const field = screen.getByLabelText('Rename this token');
    await user.clear(field);
    await user.type(field, 'Cost of goods');
    await user.tab();

    expect(onRename).toHaveBeenCalledWith('Total Cost', 'Cost of goods');
  });

  it('abandons a rename on Escape', async () => {
    const { user, onRename } = setup(summed);

    const field = screen.getByLabelText('Rename this token');
    await user.clear(field);
    await user.type(field, 'Nonsense{Escape}');

    expect(field).toHaveValue('Total Cost');
    expect(onRename).not.toHaveBeenCalled();
  });

  it('stays where its chip was when the formula redraws the chip', () => {
    const chip = anchor();
    chip.getBoundingClientRect = () => new DOMRect(200, 100, 60, 20);
    const props = {
      name: summed.name,
      column: summed,
      anchorEl: chip,
      onRename: vi.fn(),
      onOpenFilterEditor: vi.fn(),
      onClearFilter: vi.fn(),
      onChangeAggregation: vi.fn(),
      onClose: vi.fn(),
    };
    const { rerender } = render(<FieldChipPopover {...props} hasFilter={false} />);
    const card = screen.getByLabelText('Rename this token').closest<HTMLElement>('[style]');
    const placed = { top: card?.style.top, left: card?.style.left };
    expect(placed.top).not.toBe('');

    // The chip is redrawn: the one the card was opened on is out of the page, 0 × 0 at the top.
    chip.remove();
    chip.getBoundingClientRect = () => new DOMRect(0, 0, 0, 0);
    rerender(<FieldChipPopover {...props} hasFilter />);

    expect({ top: card?.style.top, left: card?.style.left }).toEqual(placed);
  });

  it('gives the focus back to the formula when it closes holding it', async () => {
    const onReturnFocus = vi.fn();
    const { unmount } = setup(summed, { onReturnFocus });
    unmount();
    // Only hovered, it leaves the focus where it is.
    expect(onReturnFocus).not.toHaveBeenCalled();

    const { user, unmount: close } = setup(summed, { onReturnFocus });
    await user.click(screen.getByText('Sum'));
    await user.click(within(await screen.findByRole('menu')).getByText('Average'));
    close();
    expect(onReturnFocus).toHaveBeenCalledOnce();
  });

  it('adds a filter from the footer, and offers removing one that is set', async () => {
    const { user, onOpenFilterEditor } = setup(bind(costColumn, ALL_ITEMS));
    await user.click(screen.getByRole('button', { name: 'Add filter' }));
    expect(onOpenFilterEditor).toHaveBeenCalled();
  });

  it('says what the filter is, and removes it from the card, not from the formula line', async () => {
    const { user, onClearFilter } = setup(bind(costColumn, ALL_ITEMS), {
      hasFilter: true,
      filterText: 'Top 10 by Total Cost',
    });

    expect(screen.getByRole('button', { name: 'Edit filter' })).toBeInTheDocument();
    expect(screen.getByText('Top 10 by Total Cost')).toBeInTheDocument();
    await user.click(screen.getByLabelText('Remove filter'));
    expect(onClearFilter).toHaveBeenCalled();
  });
});

const shared: FormulaColumn = {
  name: 'Average order value',
  type: 'measure',
  element: measureFactory.customFormula(
    'Average order value',
    'SUM([Total Revenue]) / COUNT([Order Date])',
    {},
  ),
  sharedFormula: true,
};

describe('the card on a shared formula', () => {
  it('shows what it is, not where it came from', () => {
    setup(shared, { description: 'Revenue divided by the number of orders.' });

    // The definition reads like a formula, with no label over it: its functions and its tokens.
    expect(screen.queryByText('Formula')).not.toBeInTheDocument();
    expect(screen.queryByText('Description')).not.toBeInTheDocument();
    expect(screen.getByText('SUM')).toBeInTheDocument();
    expect(screen.getByText('Total Revenue')).toBeInTheDocument();
    expect(screen.getByText('COUNT')).toBeInTheDocument();
    expect(screen.getByText('Order Date')).toBeInTheDocument();
    expect(screen.getByText('Revenue divided by the number of orders.')).toBeInTheDocument();
    // It has no table, no column and no aggregation, so those rows do not appear at all.
    expect(screen.queryByText('Table')).not.toBeInTheDocument();
    expect(screen.queryByText('Column')).not.toBeInTheDocument();
    expect(screen.queryByText('Aggregation')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add filter' })).not.toBeInTheDocument();
  });

  it('offers to bring the definition into the formula', async () => {
    const onFlatten = vi.fn();
    const { user } = setup(shared, { onFlatten });

    await user.click(screen.getByText('Detach'));
    expect(onFlatten).toHaveBeenCalled();
  });

  it('offers Manage only when the library entry can be resolved', () => {
    const { unmount } = setup(shared, { onManage: vi.fn() });
    expect(screen.getByText('Manage')).toBeInTheDocument();
    unmount();

    setup(shared);
    expect(screen.queryByText('Manage')).not.toBeInTheDocument();
  });
});

describe('the token card in a calculated dimension', () => {
  it('offers no aggregation and no filter, since the column is read row by row', () => {
    setup(bind(costColumn, ALL_ITEMS), { allowAggregation: false, allowFilter: false });

    expect(screen.queryByText('Aggregation')).toBeNull();
    expect(screen.queryByText('All items')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add filter' })).toBeNull();
    // Its source still reads as it does in a measure.
    expect(screen.getByText('Commerce')).toBeInTheDocument();
  });
});
