import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { englishCatalog } from '../core/function-catalog-translation';
import { FIELD_CHIP_STYLE, SYNTAX_STYLE } from '../engine/codemirror/jaql-language';
import { HOVER_OPEN_DELAY } from '../hooks/use-hover-intent';
import { tokens as T } from '../tokens';
import { FunctionsList } from './catalog-content';
import { pressCardText } from './hover-card';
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
        catalog={englishCatalog().filter((entry) => entry.name === 'MIN')}
        query=""
        onInsert={vi.fn()}
      />,
    );

  it('waits for the pointer to rest before it opens', async () => {
    // Fake time: on a loaded runner the hover itself can outlast the rest it waits for.
    vi.useFakeTimers();
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      setup();

      await user.hover(screen.getByRole('button', { name: 'MIN' }));
      // Nothing yet — the pointer has not rested long enough to have meant it.
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      act(() => vi.advanceTimersByTime(HOVER_OPEN_DELAY));
      // A card with a pager to use: a dialog, named by its function, not a tooltip.
      expect(screen.getByRole('dialog', { name: 'MIN' })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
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
    const card = await screen.findByRole('dialog');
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
      const card = await screen.findByRole('dialog');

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
        catalog={englishCatalog().filter((entry) => entry.name === 'MIN')}
        query=""
        onInsert={vi.fn()}
      />,
    );
    const row = screen.getByRole('button', { name: 'MIN' });

    await user.hover(row);
    const card = await screen.findByRole('dialog');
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
          catalog={englishCatalog().filter((entry) => entry.name === 'MIN')}
          query=""
          onInsert={vi.fn()}
        />,
      );
      const row = screen.getByRole('button', { name: 'MIN' });
      // A row low on the screen: the card is pushed up to fit.
      row.getBoundingClientRect = () => rect({ top: 400, bottom: 428, left: 900, right: 1190 });
      await user.hover(row);
      const card = await screen.findByRole('dialog');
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

/** What a test put on the page, taken off after it. */
const placed: Element[] = [];
const place = <E extends Element>(element: E) => {
  document.body.append(element);
  placed.push(element);
  return element;
};
const pointerDown = (target: Element) =>
  act(() => {
    target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
  });
/** The press ends, the pointer let go wherever it is. */
const pointerUp = () =>
  act(() => {
    document.dispatchEvent(new Event('pointerup'));
  });

describe('text selected in a hover card', () => {
  afterEach(() => {
    document.getSelection()?.removeAllRanges();
    placed.splice(0).forEach((element) => element.remove());
  });

  it('closes a function’s card once the pointer leaves it, text selected in it or not', async () => {
    const user = userEvent.setup();
    render(
      <FunctionsList
        catalog={englishCatalog().filter((entry) => entry.name === 'MIN')}
        query=""
        onInsert={vi.fn()}
      />,
    );
    const row = screen.getByRole('button', { name: 'MIN' });
    await user.hover(row);
    const card = await screen.findByRole('dialog');
    await user.unhover(row);
    await user.hover(card);
    document.getSelection()?.selectAllChildren(screen.getByTestId('csdk-function-card-signature'));

    // As the editor's other cards do.
    await user.unhover(card);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('gives the focus back after a click on a shared formula’s text, not after one on Manage', () => {
    const formula = place(document.createElement('textarea'));
    render(
      <SharedFormulaTooltip
        formula={{ name: 'Order value', description: 'Per order', expression: 'SUM([Revenue])' }}
        anchor={rect({ top: 100, left: 500, right: 800 })}
        onMouseEnter={vi.fn()}
        onManage={vi.fn()}
      />,
    );
    // jsdom moves no focus on a press: the test takes it off the formula as a browser would.
    const click = (target: Element) => {
      formula.focus();
      pointerDown(target);
      formula.blur();
      pointerUp();
    };

    for (const text of ['Order value', 'Per order', 'Revenue']) {
      click(screen.getByText(text));
      expect(document.activeElement).toBe(formula);
    }
    click(screen.getByRole('button', { name: 'Manage' }));
    expect(document.activeElement).not.toBe(formula);
  });
});

describe('pressCardText', () => {
  /** A card on the page, with a line of text and a control in it. */
  const cardWithText = () => {
    const card = place(document.createElement('div'));
    card.innerHTML = '<p>AVG([Revenue])</p><button type="button">Next form</button>';
    return card;
  };
  const textOf = (card: Element) => card.querySelector('p') as HTMLElement;
  afterEach(() => {
    document.getSelection()?.removeAllRanges();
    placed.splice(0).forEach((element) => element.remove());
  });

  it('takes a press on a card’s text, and leaves its controls and the right button alone', () => {
    const card = cardWithText();

    expect(pressCardText(card, { button: 0, target: textOf(card) })).toBe(true);
    pointerUp();
    expect(pressCardText(card, { button: 0, target: card.querySelector('button') })).toBe(false);
    // A right click opens the menu, with Copy for what is selected.
    expect(pressCardText(card, { button: 2, target: textOf(card) })).toBe(false);
  });

  it('gives the focus back after a press that selects nothing, not after one that selected text', () => {
    const formula = place(document.createElement('textarea'));
    const card = cardWithText();
    const selection = document.getSelection();

    formula.focus();
    selection?.collapse(textOf(card).firstChild, 1);
    pressCardText(card, { button: 0, target: textOf(card) });
    // The press took the focus off the formula, and selected nothing.
    formula.blur();
    selection?.collapse(textOf(card).firstChild, 0);
    pointerUp();
    expect(document.activeElement).toBe(formula);
    // A field keeps a caret of its own: the page's selection is not put back over it.
    expect(selection?.anchorOffset).toBe(0);

    pressCardText(card, { button: 0, target: textOf(card) });
    formula.blur();
    selection?.selectAllChildren(textOf(card));
    pointerUp();
    expect(document.activeElement).not.toBe(formula);
  });

  it('gives an editable formula its caret back where it was, not at its start', () => {
    const formula = place(document.createElement('div'));
    formula.setAttribute('contenteditable', 'true');
    // jsdom does not work it out from the attribute.
    Object.defineProperty(formula, 'isContentEditable', { value: true });
    formula.textContent = 'SUM([Cost])';
    const card = cardWithText();
    const selection = document.getSelection();
    formula.focus();
    selection?.collapse(formula.firstChild, 4);

    pressCardText(card, { button: 0, target: textOf(card) });
    // The press took the focus off the formula and put the selection in the card.
    formula.blur();
    selection?.collapse(textOf(card).firstChild, 0);
    pointerUp();

    expect(document.activeElement).toBe(formula);
    expect(selection?.anchorNode).toBe(formula.firstChild);
    expect(selection?.anchorOffset).toBe(4);
  });

  it('gives nothing back after a cancelled press, nor after the next one ends', () => {
    const formula = place(document.createElement('textarea'));
    const card = cardWithText();

    formula.focus();
    pressCardText(card, { button: 0, target: textOf(card) });
    formula.blur();
    act(() => {
      document.dispatchEvent(new Event('pointercancel'));
    });
    expect(document.activeElement).not.toBe(formula);
    // The cancelled press waits for nothing more.
    pointerUp();
    expect(document.activeElement).not.toBe(formula);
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
