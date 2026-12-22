import { createRef, useState } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DateEntry } from './date-entry';
import type { DateEntryProps } from './date-entry';
import { DEFAULT_DATE_MASK } from './date-text';

vi.mock('react-i18next', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-i18next')>();
  return { ...actual, useTranslation: () => ({ t: (key: string) => key }) };
});

const MASK = DEFAULT_DATE_MASK;

/** Holds the typed text, as every host does, so the entry can be edited for real. */
function Host(props: Partial<DateEntryProps>) {
  const [text, setText] = useState(props.value ?? '');
  return (
    <DateEntry
      mask={MASK}
      {...props}
      value={text}
      onChange={(next) => {
        setText(next);
        props.onChange?.(next);
      }}
    />
  );
}

describe('DateEntry — the forwarded input ref', () => {
  it('fills an object ref with the masked input', () => {
    const inputRef = createRef<HTMLInputElement>();
    render(<Host inputRef={inputRef} />);

    expect(inputRef.current).toBe(screen.getByTestId('filter-widget-date-input'));
  });

  it('calls a callback ref with the masked input, and with null on unmount', () => {
    const inputRef = vi.fn();
    const { unmount } = render(<Host inputRef={inputRef} />);

    expect(inputRef).toHaveBeenLastCalledWith(screen.getByTestId('filter-widget-date-input'));

    unmount();
    expect(inputRef).toHaveBeenLastCalledWith(null);
  });

  it('keeps the object ref on the input across a re-render', () => {
    const inputRef = createRef<HTMLInputElement>();
    const { rerender } = render(<DateEntry mask={MASK} value="" inputRef={inputRef} />);

    rerender(<DateEntry mask={MASK} value="09/1" inputRef={inputRef} />);

    expect(inputRef.current).toBe(screen.getByTestId('filter-widget-date-input'));
  });
});

describe('DateEntry — editing', () => {
  it('regroups typed digits to the mask and commits the parsed date on Enter', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onCommit = vi.fn();
    render(<Host onChange={onChange} onCommit={onCommit} />);

    await user.click(screen.getByTestId('filter-widget-date-input'));
    await user.keyboard('09152026{Enter}');

    expect(onChange).toHaveBeenLastCalledWith('09/15/2026');
    expect(onCommit).toHaveBeenLastCalledWith(new Date(2026, 8, 15), '09/15/2026');
  });

  it('commits null with the text for an entry that is not a real date', async () => {
    const user = userEvent.setup();
    const onCommit = vi.fn();
    render(<Host onCommit={onCommit} />);

    await user.click(screen.getByTestId('filter-widget-date-input'));
    await user.keyboard('02312026{Enter}');

    expect(onCommit).toHaveBeenLastCalledWith(null, '02/31/2026');
  });

  it('lets a paired control move focus into the entry through the ref', () => {
    const inputRef = createRef<HTMLInputElement>();
    render(<Host inputRef={inputRef} />);

    inputRef.current?.focus();

    expect(screen.getByTestId('filter-widget-date-input')).toHaveFocus();
  });
});
