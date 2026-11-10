import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { defaultFunctionCatalog } from '../core/function-catalog';
import { FunctionsList } from './catalog-content';
import { HOVER_CARD_WIDTH, placeHoverCard } from './hover-card';
import { SharedFormulaTooltip } from './shared-formula-tooltip';

const EDGE = 8;
const viewport = { width: 1200, height: 600 };

const rect = (over: Partial<DOMRect>): DOMRect => ({ ...(over as DOMRect) });

beforeEach(() => {
  window.innerWidth = viewport.width;
  window.innerHeight = viewport.height;
});

describe('placeHoverCard', () => {
  it('sits to the right of the row when the card fits before the screen edge', () => {
    // A small dialog with room beside it: the card goes outside it.
    const placed = placeHoverCard(rect({ top: 100, left: 500, right: 800 }), 200);
    expect(placed.left).toBe(800);
    expect(placed.top).toBe(100);
  });

  it('sits to the left of the row when the right has no room', () => {
    // The large dialog's rail, 40px off the screen edge.
    const placed = placeHoverCard(rect({ top: 100, left: 860, right: 1160 }), 200);
    expect(placed.left).toBe(860 - HOVER_CARD_WIDTH);
  });

  it('keeps inside the screen when neither side has room', () => {
    const placed = placeHoverCard(rect({ top: 100, left: 100, right: 1000 }), 200);
    expect(placed.left).toBe(EDGE);
  });

  it('pushes a tall card up so it cannot hang off the bottom', () => {
    // A row near the bottom with a card taller than the room under it.
    const placed = placeHoverCard(rect({ top: 520, left: 500, right: 800 }), 300);
    expect(placed.top).toBe(viewport.height - EDGE - 300);
    expect(placed.top + 300).toBeLessThanOrEqual(viewport.height - EDGE);
  });

  it('never rises above the top edge, however tall the card', () => {
    const placed = placeHoverCard(rect({ top: 400, left: 500, right: 800 }), 900);
    expect(placed.top).toBe(EDGE);
  });

  it('caps a card taller than the viewport rather than letting it escape', () => {
    const placed = placeHoverCard(rect({ top: 10, left: 500, right: 800 }), 900);
    expect(placed.maxHeight).toBe(viewport.height - 2 * EDGE);
  });

  it('defaults to an assumed height only until the card has been measured', () => {
    const guessed = placeHoverCard(rect({ top: 520, left: 500, right: 800 }));
    const measured = placeHoverCard(rect({ top: 520, left: 500, right: 800 }), 300);
    expect(guessed.top).not.toBe(measured.top);
  });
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

    await user.hover(screen.getByRole('button'));
    // Nothing yet — the pointer has not rested long enough to have meant it.
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    expect(await screen.findByRole('tooltip', {}, { timeout: 2000 })).toBeInTheDocument();
  });

  it('shows nothing for a pointer that was only passing through', async () => {
    const user = userEvent.setup();
    setup();

    const row = screen.getByRole('button');
    await user.hover(row);
    await user.unhover(row);

    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('places itself inside the viewport once it knows its own height', async () => {
    const user = userEvent.setup();
    setup();
    const row = screen.getByRole('button');
    // A row right at the bottom of a short viewport.
    row.getBoundingClientRect = () => rect({ top: 560, left: 900, right: 1190 });

    await user.hover(row);
    const card = await screen.findByRole('tooltip', {}, { timeout: 2000 });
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
      const row = screen.getByRole('button');
      row.getBoundingClientRect = () => rect({ top: 400, left: 900, right: 1190 });

      await user.hover(row);
      const card = await screen.findByRole('tooltip', {}, { timeout: 2000 });

      // Placed against the assumed height it would have sat at 360 and hung 180px off the bottom.
      await waitFor(() => expect(card.style.top).toBe(`${viewport.height - EDGE - 420}px`));
      expect(Number.parseInt(card.style.top, 10) + 420).toBeLessThanOrEqual(viewport.height - EDGE);
    } finally {
      height.mockRestore();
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

    expect(screen.getByText('SUM')).toHaveStyle({ color: '#0072C4', fontWeight: '600' });
    expect(screen.getByText('Revenue')).toHaveStyle({ color: '#5925DC' });
    expect(screen.getByText('12')).toHaveStyle({ color: '#0E9255' });
  });
});
