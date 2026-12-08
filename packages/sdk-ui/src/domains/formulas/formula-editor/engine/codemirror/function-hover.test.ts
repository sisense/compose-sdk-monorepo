import { EditorState } from '@codemirror/state';
import { EditorView, hasHoverTooltips } from '@codemirror/view';
import { waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { FunctionEntry } from '../../types';
import type { FunctionCardHost, FunctionCardSpec } from './function-card-host';
import { functionHover, functionHoverSource } from './function-hover';
import { signatureHint, typedCallAt } from './signature-hint';

const percentile: FunctionEntry = {
  name: 'PERCENTILE',
  displayName: 'Percentile',
  group: 'statistical',
  signatures: [
    { params: '([numeric field], k)' },
    { params: '([group by field], aggregation, k)' },
  ],
  description: 'Returns the k-th percentile.',
};
const sum: FunctionEntry = {
  name: 'SUM',
  displayName: 'Sum',
  group: 'statistical',
  signatures: [{ params: '([numeric field])' }, { params: '([group by field], aggregation)' }],
  description: 'Returns the total.',
};
const catalog = [percentile, sum];
const min: FunctionEntry = {
  name: 'MIN',
  displayName: 'Minimum',
  group: 'statistical',
  signatures: [{ params: '([numeric field])' }],
  description: 'Returns the minimum.',
};

const shown = new Map<HTMLElement, FunctionCardSpec>();
const host: FunctionCardHost = {
  show: (dom, spec) => shown.set(dom, spec),
  hide: (dom) => shown.delete(dom),
};
const hover = functionHoverSource(
  () => catalog,
  () => [],
  host,
);

let view: EditorView | undefined;
afterEach(() => {
  view?.destroy();
  shown.clear();
  document.getSelection()?.removeAllRanges();
});

/** The card hovering `pos` would show, or `undefined`. */
function cardAt(pos: number): FunctionCardSpec | undefined {
  if (!view) return undefined;
  const tooltip = hover(view, pos);
  if (!tooltip) return undefined;
  const { dom } = tooltip.create(view);
  return shown.get(dom);
}

describe('functionHoverSource', () => {
  it('opens on the form the call under the pointer is written in', () => {
    view = new EditorView({
      state: EditorState.create({ doc: 'PERCENTILE([Brand], SUM([Cost]), 0.8) + SUM([Cost])' }),
      parent: document.body,
    });

    expect(cardAt(3)).toMatchObject({ entry: percentile, form: 1 });
    expect(cardAt(21)).toMatchObject({ entry: sum, form: 0 });
    expect(cardAt(view.state.doc.length - 8)).toMatchObject({ entry: sum, form: 0 });
    // A name that is not a call yet: the first form.
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: 'PERCENTILE' } });
    expect(cardAt(3)).toMatchObject({ entry: percentile, form: 0 });
  });

  it('shows nothing on the name of the call being typed: its card is up', async () => {
    const doc = 'PERCENTILE([Brand], SUM([Cost]), ';
    view = new EditorView({
      state: EditorState.create({
        doc,
        selection: { anchor: doc.length },
        extensions: [
          signatureHint(
            () => catalog,
            () => [],
            host,
          ),
        ],
      }),
      parent: document.body,
    });
    view.focus();
    await waitFor(() => expect(shown.size).toBe(1));

    expect(hover(view, 3)).toBeNull();
    // Another call's name still opens its card.
    expect(cardAt(21)).toMatchObject({ entry: sum, form: 0 });
  });
});

describe('functionHover', () => {
  /** A card on a name, its text selected by a drag: the focus is off the formula then. */
  const selectedCard = async () => {
    const editor = new EditorView({
      state: EditorState.create({
        doc: 'SUM([Cost])',
        extensions: functionHover(
          () => catalog,
          () => [],
          host,
        ),
      }),
      parent: document.body,
    });
    view = editor;
    // jsdom lays nothing out: the pointer rests on the name.
    editor.posAtCoords = () => 1;
    editor.coordsAtPos = () => ({ left: 10, right: 20, top: 0, bottom: 20 });
    editor.contentDOM.firstElementChild?.dispatchEvent(
      new MouseEvent('mousemove', { bubbles: true, clientX: 15, clientY: 10 }),
    );
    await waitFor(() => expect(hasHoverTooltips(editor.state)).toBe(true));
    const [box] = shown.keys();
    box.textContent = 'SUM([Revenue])';
    box.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    document.getSelection()?.selectAllChildren(box);
    document.dispatchEvent(new Event('pointerup'));
    return { editor, box };
  };

  it('closes a card on Escape while its text is selected, and keeps the key from the dialog', async () => {
    const { editor } = await selectedCard();

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    document.body.dispatchEvent(escape);

    expect(escape.defaultPrevented).toBe(true);
    expect(hasHoverTooltips(editor.state)).toBe(false);
  });

  it('closes as the pointer leaves it, back onto its name too, and leaves Escape to the dialog then', async () => {
    const { editor, box } = await selectedCard();

    box.dispatchEvent(new MouseEvent('mouseleave'));
    expect(hasHoverTooltips(editor.state)).toBe(false);

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    document.body.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(false);
  });

  /** A call being typed, `MIN(`, and a card the pointer opened on the name of `SUM` in it. */
  const cardInTypedCall = async () => {
    const editor = new EditorView({
      state: EditorState.create({
        doc: 'MIN(SUM([Cost]))',
        selection: { anchor: 4 },
        extensions: [
          signatureHint(
            () => [...catalog, min],
            () => [],
            host,
          ),
          functionHover(
            () => [...catalog, min],
            () => [],
            host,
          ),
        ],
      }),
      parent: document.body,
    });
    view = editor;
    editor.focus();
    editor.posAtCoords = () => 5;
    editor.coordsAtPos = () => ({ left: 40, right: 50, top: 0, bottom: 20 });
    editor.contentDOM.firstElementChild?.dispatchEvent(
      new MouseEvent('mousemove', { bubbles: true, clientX: 45, clientY: 10 }),
    );
    await waitFor(() => expect(hasHoverTooltips(editor.state)).toBe(true));
    const box = [...shown.entries()].find(([, spec]) => spec.entry === sum)?.[0];
    if (!box) throw new Error('expected the card on SUM');
    return { editor, box };
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

  it("keeps the typing card closed after Escape on a card's selected text, as the formula's Escape does", async () => {
    const { editor, box } = await cardInTypedCall();
    // A drag over its text: the press takes the focus off the formula.
    box.textContent = 'SUM([Revenue])';
    box.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    editor.contentDOM.blur();
    document.getSelection()?.selectAllChildren(box);
    document.dispatchEvent(new Event('pointerup'));
    await settle();

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    document.body.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(hasHoverTooltips(editor.state)).toBe(false);

    // The focus back in the same call: its card stays closed until something is typed.
    editor.focus();
    await settle();
    expect(typedCallAt(editor.state)).toBeNull();
  });

  it('leaves the typing card under it alone as the pointer leaves a card after a selection', async () => {
    const { editor, box } = await cardInTypedCall();
    // A drag over its text: the press takes the focus off the formula.
    box.textContent = 'SUM([Revenue])';
    box.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    editor.contentDOM.blur();
    document.getSelection()?.selectAllChildren(box);
    document.dispatchEvent(new Event('pointerup'));
    await settle();

    box.dispatchEvent(new MouseEvent('mouseleave'));
    expect(hasHoverTooltips(editor.state)).toBe(false);

    // The focus back in the same call: its card shows again, unlike after Escape.
    editor.focus();
    await settle();
    expect(typedCallAt(editor.state)).toBe(0);
    await waitFor(() => expect([...shown.values()].some((spec) => spec.entry === min)).toBe(true));
  });

  it('leaves Escape to the formula once a click on its text gave the focus back', async () => {
    const { editor, box } = await cardInTypedCall();
    // A click on its text that selects nothing: the formula keeps the focus.
    box.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    document.dispatchEvent(new Event('pointerup'));

    editor.contentDOM.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );

    // The formula's own Escape: the pointer's card closes, and the typing card stays away with it.
    expect(hasHoverTooltips(editor.state)).toBe(false);
    expect(typedCallAt(editor.state)).toBeNull();
  });
});
