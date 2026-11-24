import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { FunctionEntry } from '../types';
import { FunctionsList } from './catalog-content';

const catalog: FunctionEntry[] = [
  {
    name: 'AVG',
    displayName: 'Average',
    group: 'statistical',
    signatures: [{ params: '( <numeric field> )' }],
    description: 'Calculates the mean average of the given values.',
  },
  {
    name: 'ABS',
    displayName: 'Absolute value',
    group: 'math',
    signatures: [{ params: '( <numeric value> )' }],
    description: 'Returns the absolute value of a number.',
  },
];

const list = (query: string) => (
  <FunctionsList catalog={catalog} query={query} onInsert={vi.fn()} />
);

describe('FunctionsList', () => {
  it('folds a group from its header, and opens it again', async () => {
    const user = userEvent.setup();
    render(list(''));
    const header = screen.getByRole('button', { name: 'Statistical' });

    await user.click(header);

    expect(header).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('AVG')).not.toBeInTheDocument();
    // The other group stays as it was.
    expect(screen.getByText('ABS')).toBeInTheDocument();

    await user.click(header);

    expect(header).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('AVG')).toBeInTheDocument();
  });

  it('ignores a header pressed during a search: the group is open once the search is cleared', async () => {
    const user = userEvent.setup();
    const { rerender } = render(list('avg'));

    await user.click(screen.getByRole('button', { name: 'Statistical' }));
    rerender(list(''));

    expect(screen.getByText('AVG')).toBeInTheDocument();
  });

  it('closes its card when a search takes its row away, and lets Escape through meanwhile', async () => {
    const user = userEvent.setup();
    const { rerender } = render(list(''));
    await user.hover(screen.getByRole('button', { name: 'AVG' }));
    expect(
      await screen.findByRole('dialog', { name: 'AVG' }, { timeout: 2000 }),
    ).toBeInTheDocument();

    rerender(list('nothing matches this'));
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    document.dispatchEvent(escape);
    // No card to close: the key goes on to the editor.
    expect(escape.defaultPrevented).toBe(false);

    // The row is back, the card is not: the pointer is not on it.
    rerender(list(''));
    expect(screen.queryByRole('dialog', { name: 'AVG' })).toBeNull();
  });
});
