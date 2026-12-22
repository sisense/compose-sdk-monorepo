import React from 'react';

import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';

import type { DropdownInputProps, DropdownItem } from '../types';
import { DropdownButton } from './DropdownButton';

const items: DropdownItem[] = [
  { id: 'a', caption: 'Apple' },
  { id: 'b', caption: 'Banana' },
];

const getSearchInput = () => screen.getByRole<HTMLInputElement>('textbox');

describe('DropdownButton search input', () => {
  it('clears the search on mount while closed', () => {
    const searchInputProps: DropdownInputProps = { onChange: vi.fn() };
    render(<DropdownButton items={items} selectedItemId="a" searchInputProps={searchInputProps} />);

    expect(searchInputProps.onChange).toHaveBeenCalledTimes(1);
    expect(searchInputProps.onChange).toHaveBeenCalledWith('');
  });

  it('shows the selected caption, with its text selected, when opened', () => {
    const searchInputProps: DropdownInputProps = { onChange: vi.fn() };
    const { rerender } = render(
      <DropdownButton items={items} selectedItemId="a" searchInputProps={searchInputProps} />,
    );

    rerender(
      <DropdownButton
        items={items}
        selectedItemId="a"
        searchInputProps={searchInputProps}
        isOpen
      />,
    );

    const input = getSearchInput();
    expect(input).toHaveValue('Apple');
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe('Apple'.length);
  });

  it('reports and keeps the typed term while open', () => {
    const searchInputProps: DropdownInputProps = { onChange: vi.fn() };
    const { rerender } = render(
      <DropdownButton
        items={items}
        selectedItemId="a"
        searchInputProps={searchInputProps}
        isOpen
      />,
    );

    fireEvent.change(getSearchInput(), { target: { value: 'Ban' } });
    rerender(
      <DropdownButton
        items={items}
        selectedItemId="a"
        searchInputProps={searchInputProps}
        isOpen
      />,
    );

    expect(searchInputProps.onChange).toHaveBeenLastCalledWith('Ban');
    expect(getSearchInput()).toHaveValue('Ban');
  });

  it('clears the search on close and resets the input to the caption on reopen', () => {
    const searchInputProps: DropdownInputProps = { onChange: vi.fn() };
    const renderButton = (isOpen: boolean) => (
      <DropdownButton
        items={items}
        selectedItemId="a"
        searchInputProps={searchInputProps}
        isOpen={isOpen}
      />
    );
    const { rerender } = render(renderButton(true));
    fireEvent.change(getSearchInput(), { target: { value: 'Ban' } });

    rerender(renderButton(false));
    expect(searchInputProps.onChange).toHaveBeenLastCalledWith('');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

    rerender(renderButton(true));
    expect(getSearchInput()).toHaveValue('Apple');
  });

  it('resets the input to the new caption when the selected item changes while open', () => {
    const searchInputProps: DropdownInputProps = { onChange: vi.fn() };
    const { rerender } = render(
      <DropdownButton
        items={items}
        selectedItemId="a"
        searchInputProps={searchInputProps}
        isOpen
      />,
    );
    fireEvent.change(getSearchInput(), { target: { value: 'App' } });

    rerender(
      <DropdownButton
        items={items}
        selectedItemId="b"
        searchInputProps={searchInputProps}
        isOpen
      />,
    );

    expect(getSearchInput()).toHaveValue('Banana');
  });

  it('resets the input to the caption when new search input props arrive while open', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <DropdownButton items={items} selectedItemId="a" searchInputProps={{ onChange }} isOpen />,
    );
    fireEvent.change(getSearchInput(), { target: { value: 'App' } });

    rerender(
      <DropdownButton items={items} selectedItemId="a" searchInputProps={{ onChange }} isOpen />,
    );

    expect(getSearchInput()).toHaveValue('Apple');
    expect(onChange).not.toHaveBeenCalledWith('');
  });
});
