import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { defaultFunctionCatalog } from '../core/function-catalog';
import { FIELD_CHIP_STYLE, SYNTAX_STYLE } from '../engine/codemirror/jaql-language';
import { tokens as T } from '../tokens';
import { FunctionsList } from './catalog-content';
import { SharedFormulaTooltip } from './shared-formula-tooltip';

const EDGE = 8;
const viewport = { width: 1200, height: 600 };

const rect = (over: Partial<DOMRect>): DOMRect => ({ ...(over as DOMRect) });

beforeEach(() => {
  window.innerWidth = viewport.width;
  window.innerHeight = viewport.height;
});

describe('the hover card on a function row', () => {
  const setup = () =>
    render(
      <FunctionsList
        catalog={defaultFunctionCatalog.filter((entry) => entry.name === 'MIN')}
        query=""
        onInsert={vi.fn()}
      />,
    );

  it('waits for the pointer to rest before it opens', async () => {
    const user = userEvent.setup();
    setup();

    await user.hover(screen.getByRole('button', { name: 'MIN' }));
    // Nothing yet — the pointer has not rested long enough to have meant it.
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // A card with a pager to use: a dialog, named by its function, not a tooltip.
    expect(
      await screen.findByRole('dialog', { name: 'MIN' }, { timeout: 2000 }),
    ).toBeInTheDocument();
  });

  it('shows nothing for a pointer that was only passing through', async () => {
    const user = userEvent.setup();
    setup();

    const row = screen.getByRole('button', { name: 'MIN' });
    await user.hover(row);
    await user.unhover(row);

    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('places itself inside the viewport once it knows its own height', async () => {
    const user = userEvent.setup();
    setup();
    const row = screen.getByRole('button', { name: 'MIN' });
    // A row right at the bottom of a short viewport.
    row.getBoundingClientRect = () => rect({ top: 560, left: 900, right: 1190 });

    await user.hover(row);
    const card = await screen.findByRole('dialog', {}, { timeout: 2000 });
    expect(Number.parseInt(card.style.top, 10)).toBeLessThan(560);
  });

  it('re-places itself against its REAL height, not the assumed one', async () => {
    // jsdom lays nothing out, so the card's height has to be supplied for the measured pass to
    // have anything to measure. 420px is taller than the assumed 240, and is what a three-form
    // function card actually runs to.
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(420);
    try {
      const user = userEvent.setup();
      setup();
      const row = screen.getByRole('button', { name: 'MIN' });
      row.getBoundingClientRect = () => rect({ top: 400, left: 900, right: 1190 });

      await user.hover(row);
      const card = await screen.findByRole('dialog', {}, { timeout: 2000 });

      // Placed against the assumed height it would have sat at 360 and hung 180px off the bottom.
      await waitFor(() => expect(card.style.top).toBe(`${viewport.height - EDGE - 420}px`));
      expect(Number.parseInt(card.style.top, 10) + 420).toBeLessThanOrEqual(viewport.height - EDGE);
    } finally {
      height.mockRestore();
    }
  });
});

describe('the card a function row opens', () => {
  it('stays up while the pointer is on it, so its forms can be paged', async () => {
    const user = userEvent.setup();
    render(
      <FunctionsList
        catalog={defaultFunctionCatalog.filter((entry) => entry.name === 'MIN')}
        query=""
        onInsert={vi.fn()}
      />,
    );
    const row = screen.getByRole('button', { name: 'MIN' });

    await user.hover(row);
    const card = await screen.findByRole('dialog', {}, { timeout: 2000 });
    await user.unhover(row);
    await user.hover(card);
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(card).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next form' }));
    expect(screen.getByText('2 of 3')).toBeInTheDocument();

    await user.unhover(card);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('keeps its top when paged to another form, and only the screen’s edge moves it', async () => {
    // jsdom has no ResizeObserver; this one is told by hand when the card changes size.
    let resized = () => {};
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resized = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(300);
    try {
      const user = userEvent.setup();
      render(
        <FunctionsList
          catalog={defaultFunctionCatalog.filter((entry) => entry.name === 'MIN')}
          query=""
          onInsert={vi.fn()}
        />,
      );
      const row = screen.getByRole('button', { name: 'MIN' });
      // A row low on the screen: the card is pushed up to fit.
      row.getBoundingClientRect = () => rect({ top: 400, bottom: 428, left: 900, right: 1190 });
      await user.hover(row);
      const card = await screen.findByRole('dialog', {}, { timeout: 2000 });
      const pushedUp = `${viewport.height - EDGE - 300}px`;
      await waitFor(() => expect(card.style.top).toBe(pushedUp));

      // A shorter form would fit level with the row, but the card stays where the pointer is.
      height.mockReturnValue(150);
      act(() => resized());
      expect(card.style.top).toBe(pushedUp);

      // Too tall to fit under that top: pushed up to the screen's edge, and no further.
      height.mockReturnValue(400);
      act(() => resized());
      expect(card.style.top).toBe(`${viewport.height - EDGE - 400}px`);
    } finally {
      height.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});

describe('a formula shown in a hover card', () => {
  it('reads as the editor colours it: functions blue, fields as chips', () => {
    render(
      <SharedFormulaTooltip
        formula={{ name: 'Average order value', expression: 'SUM([Revenue]) / 12' }}
        anchor={rect({ top: 100, left: 500, right: 800 })}
      />,
    );

    // jsdom keeps no `var()` colour in a style declaration, so the colours are checked as the tokens
    // the parts are drawn from; the weight is a plain value.
    expect(SYNTAX_STYLE.fn.color).toBe(T.syntaxFunction);
    expect(SYNTAX_STYLE.number.color).toBe(T.syntaxNumber);
    expect(FIELD_CHIP_STYLE.color).toBe(T.syntaxField);
    expect(screen.getByText('SUM')).toHaveStyle({ fontWeight: '400' });
    expect(screen.getByText('Revenue')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
  });
});
