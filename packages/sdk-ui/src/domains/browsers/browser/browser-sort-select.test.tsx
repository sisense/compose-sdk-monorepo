import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { MockedSisenseContextProvider } from '@/__test-helpers__';

import type { BrowserListOption } from './browser-listbox';
import { BrowserSortSelect } from './browser-sort-select';

const OPTIONS: readonly BrowserListOption<string>[] = [
  { value: 'recent', label: 'Recent' },
  { value: 'lastModified', label: 'Last modified' },
  { value: 'name', label: 'Name', isAfterSeparator: true },
];

const renderSort = (value = 'lastModified', valueLabel?: string) => {
  const onChange = vi.fn();
  render(
    <MockedSisenseContextProvider>
      <BrowserSortSelect
        options={OPTIONS}
        value={value}
        valueLabel={valueLabel}
        label="Sort by"
        onChange={onChange}
      />
    </MockedSisenseContextProvider>,
  );
  return { onChange };
};

describe('BrowserSortSelect', () => {
  const user = userEvent.setup();

  it('reads the order in use after its name', () => {
    renderSort();

    expect(screen.getByRole('combobox', { name: 'Sort by: Last modified' })).toBeInTheDocument();
    expect(screen.getByText('Last modified')).toBeInTheDocument();
  });

  it('opens its orders, the one in use checked, the groups split by a divider', async () => {
    renderSort();

    await user.click(screen.getByRole('combobox', { name: 'Sort by: Last modified' }));

    expect(screen.getByRole('listbox', { name: 'Sort by' })).not.toHaveAttribute(
      'aria-multiselectable',
    );
    expect(screen.getByRole('option', { name: 'Last modified' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('option', { name: 'Recent' })).toHaveAttribute(
      'aria-selected',
      'false',
    );
    expect(screen.getAllByRole('separator')).toHaveLength(1);
  });

  it('picks an order and closes, giving the focus back to it', async () => {
    const { onChange } = renderSort();
    const sort = screen.getByRole('combobox', { name: 'Sort by: Last modified' });

    await user.click(sort);
    await user.click(screen.getByRole('option', { name: 'Name' }));

    expect(onChange).toHaveBeenCalledWith('name');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(sort).toHaveFocus();
  });

  it('opens on the order in use from the keys', async () => {
    const { onChange } = renderSort();
    screen.getByRole('combobox', { name: 'Sort by: Last modified' }).focus();

    await user.keyboard('{Enter}');
    await user.keyboard('{ArrowDown}{Enter}');

    expect(onChange).toHaveBeenCalledWith('name');
  });

  it('reads an order it does not offer in the words it is given', () => {
    renderSort('dimensions', 'Dimensions');

    expect(screen.getByRole('combobox', { name: 'Sort by: Dimensions' })).toBeInTheDocument();
  });
});
