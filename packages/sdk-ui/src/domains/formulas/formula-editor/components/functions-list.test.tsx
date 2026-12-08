import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';
import { PACKAGE_NAMESPACE } from '@/infra/translation/resources';

import type { FunctionEntry } from '../types';
import { FunctionsList } from './catalog-content';

const catalog: FunctionEntry[] = [
  {
    name: 'AVG',
    displayName: 'Average',
    group: 'statistical',
    signatures: [{ params: '([numeric field])' }],
    description: 'Calculates the mean average of the given values.',
  },
  {
    name: 'ABS',
    displayName: 'Absolute value',
    group: 'math',
    signatures: [{ params: '(aggregation)' }],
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
    expect(await screen.findByRole('dialog', { name: 'AVG' })).toBeInTheDocument();

    rerender(list('nothing matches this'));
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    document.dispatchEvent(escape);
    // No card to close: the key goes on to the editor.
    expect(escape.defaultPrevented).toBe(false);

    // The row is back, the card is not: the pointer is not on it.
    rerender(list(''));
    expect(screen.queryByRole('dialog', { name: 'AVG' })).toBeNull();
  });

  it('names and searches the groups in the user’s language, and shows a translated name as written', async () => {
    i18nextInstance.addResourceBundle('xx-TEST', PACKAGE_NAMESPACE, {
      formulaEditor: { functions: { groups: { statistical: 'Statistik' } } },
    });
    await i18nextInstance.changeLanguage('xx-TEST');
    try {
      const translated = catalog.map((entry) =>
        entry.name === 'AVG' ? { ...entry, displayName: 'Arithmetischer Mittelwert' } : entry,
      );
      const shown = (query: string) => (
        <FunctionsList catalog={translated} query={query} onInsert={vi.fn()} />
      );
      const { rerender } = render(shown(''));
      expect(screen.getByRole('button', { name: 'Statistik' })).toBeInTheDocument();

      rerender(shown('statistik'));
      expect(screen.getByText('AVG')).toBeInTheDocument();
      expect(screen.queryByText('ABS')).not.toBeInTheDocument();

      // English writes the name in sentence case; a translation keeps its own capitals.
      rerender(shown('mittelwert'));
      expect(document.querySelector('[data-hover-name]')?.textContent).toBe(
        'Arithmetischer Mittelwert',
      );
    } finally {
      await i18nextInstance.changeLanguage('en-US');
    }
  });
});
