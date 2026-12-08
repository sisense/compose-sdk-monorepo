import { autocompletion, closeCompletion, startCompletion } from '@codemirror/autocomplete';
import { EditorState, type Extension } from '@codemirror/state';
import {
  closeHoverTooltips,
  EditorView,
  getTooltip,
  hasHoverTooltips,
  hoverTooltip,
  type Rect,
  showTooltip,
} from '@codemirror/view';
import { createAttribute } from '@sisense/sdk-data';
import { waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { FormulaColumn, FunctionEntry } from '../../types';
import type { FunctionCardHost, FunctionCardSpec } from './function-card-host';
import { findEnclosingCall, setOtherCard, signatureHint } from './signature-hint';

const catalog: FunctionEntry[] = [
  {
    name: 'Avg',
    displayName: 'Average',
    group: 'statistical',
    signatures: [{ params: '([numeric field])' }],
    description: 'Calculates the mean average of the given values.',
  },
  {
    name: 'MIN',
    displayName: 'Minimum',
    group: 'statistical',
    signatures: [
      { params: '([numeric field])' },
      { params: '([date field])' },
      { params: '([group by field], aggregation)' },
    ],
    description: 'Returns the minimum.',
  },
];

const date: FormulaColumn = {
  name: 'Date',
  type: 'datetime',
  element: createAttribute({
    name: 'Date',
    type: 'datetime-attribute',
    expression: '[Commerce.Date]',
    dataSource: { title: 'Sample ECommerce', live: false },
  }),
};

/** What the hint asked the editor to show, by box. */
const shown = new Map<HTMLElement, FunctionCardSpec>();
const host: FunctionCardHost = {
  show: (dom, spec) => shown.set(dom, spec),
  hide: (dom) => shown.delete(dom),
};
const lastShown = () => [...shown.values()].at(-1);

let view: EditorView | undefined;
afterEach(() => {
  view?.destroy();
  shown.clear();
});

const hints = () => view?.state.facet(showTooltip).filter((tooltip) => tooltip !== null) ?? [];

const open = (doc: string, extensions: Extension = []) => {
  view = new EditorView({
    state: EditorState.create({
      doc,
      selection: { anchor: doc.length },
      extensions: [
        signatureHint(
          () => catalog,
          () => [date],
          host,
        ),
        extensions,
      ],
    }),
    parent: document.body,
  });
  view.focus();
  return view;
};

describe('signatureHint', () => {
  it('shows only while the editor has the focus, so it never outlives the editor', async () => {
    view = new EditorView({
      state: EditorState.create({
        doc: 'Avg()',
        selection: { anchor: 4 },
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
    expect(hints()).toHaveLength(0);

    view.focus();
    await waitFor(() => expect(hints()).toHaveLength(1));

    view.contentDOM.blur();
    await waitFor(() => expect(hints()).toHaveLength(0));
  });

  it('comes up even when CodeMirror drops its own focus change', async () => {
    view = new EditorView({
      state: EditorState.create({
        doc: 'Avg()',
        selection: { anchor: 4 },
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
    // Two changes before CodeMirror sends its focus change: it drops it, and never sends it again.
    view.dispatch({ selection: { anchor: 3 } });
    view.dispatch({ selection: { anchor: 4 } });

    await waitFor(() => expect(hints()).toHaveLength(1));
  });

  it('opens the card at the call’s name, on the form the call fits, its argument lit', async () => {
    open('1 + MIN([Date]');
    await waitFor(() => expect(lastShown()).toBeDefined());
    expect(hints()[0]?.pos).toBe(4);
    expect(lastShown()).toMatchObject({ form: 1, activeArg: 0 });

    view?.dispatch({ changes: { from: view.state.doc.length, insert: ', ' } });
    view?.dispatch({ selection: { anchor: view.state.doc.length } });
    await waitFor(() => expect(lastShown()).toMatchObject({ form: 2, activeArg: 1 }));
    // The box stays: the card in it follows the call.
    expect(shown.size).toBe(1);
  });

  it('tells the card what is written past the caret: the argument filled, a comma after it, the `)`', async () => {
    const editor = open('MIN(');
    await waitFor(() =>
      expect(lastShown()).toMatchObject({ argFilled: false, commaTyped: false, closed: false }),
    );

    // `MIN([Date]|, 1)`: the caret at the end of the first argument, the rest written already.
    editor.dispatch({ changes: { from: 4, insert: '[Date], 1)' }, selection: { anchor: 10 } });
    await waitFor(() =>
      expect(lastShown()).toMatchObject({ argFilled: true, commaTyped: true, closed: true }),
    );
  });

  it('opens under the line the caret is on, at the left of the function’s name', async () => {
    const editor = open('MIN(\n  [Date]');
    await waitFor(() => expect(shown.size).toBe(1));
    // A line is 20px tall; a character 10px wide.
    editor.coordsAtPos = (pos: number): Rect => {
      const line = editor.state.doc.lineAt(pos);
      const left = (pos - line.from) * 10;
      return { left, right: left + 10, top: line.number * 20, bottom: line.number * 20 + 18 };
    };
    const card = hints()[0];

    expect(card && getTooltip(editor, card)?.getCoords?.(card.pos)).toEqual({
      left: 0,
      right: 10,
      top: 40,
      bottom: 58,
    });
  });

  it('goes while the suggestions are open, and is back once they close', async () => {
    const list = autocompletion({
      override: [(context) => ({ from: context.pos, options: [{ label: 'Revenue' }] })],
      activateOnTyping: false,
    });
    const editor = open('MIN(', list);
    await waitFor(() => expect(shown.size).toBe(1));

    startCompletion(editor);
    // The one tooltip left is the list's own.
    await waitFor(() => expect(shown.size).toBe(0));
    expect(hints()).toHaveLength(1);

    closeCompletion(editor);
    await waitFor(() => expect(lastShown()).toMatchObject({ form: 0, activeArg: 0 }));
  });

  it('steps aside while the host shows a card of its own, and is back once it closes', async () => {
    const editor = open('MIN(');
    await waitFor(() => expect(shown.size).toBe(1));

    editor.dispatch({ effects: setOtherCard.of(true) });
    await waitFor(() => expect(shown.size).toBe(0));
    expect(hints()).toHaveLength(0);
    // Typing on does not bring it back over the other card.
    editor.dispatch({ changes: { from: 4, insert: '[Date]' }, selection: { anchor: 10 } });
    expect(hints()).toHaveLength(0);

    editor.dispatch({ effects: setOtherCard.of(false) });
    await waitFor(() => expect(lastShown()).toMatchObject({ form: 1, activeArg: 0 }));
  });

  it('steps aside while a card the pointer opened is up, and is back once it goes', async () => {
    const pointerCard = hoverTooltip(
      () => ({ pos: 1, create: () => ({ dom: document.createElement('div') }) }),
      { hoverTime: 10 },
    );
    const editor = open('MIN(', pointerCard);
    await waitFor(() => expect(shown.size).toBe(1));
    // jsdom lays nothing out: the pointer rests on the second character.
    editor.posAtCoords = () => 1;
    editor.coordsAtPos = () => ({ left: 10, right: 20, top: 0, bottom: 20 });

    editor.contentDOM.firstElementChild?.dispatchEvent(
      new MouseEvent('mousemove', { bubbles: true, clientX: 15, clientY: 10 }),
    );
    await waitFor(() => expect(shown.size).toBe(0));
    expect(hints()).toHaveLength(1);

    editor.dispatch({ effects: closeHoverTooltips });
    await waitFor(() => expect(lastShown()).toMatchObject({ form: 0, activeArg: 0 }));
  });

  it('closes on Escape and keeps the key from the dialog; typing, or another call, brings it back', async () => {
    const escape = (editor: EditorView) => {
      const event = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      editor.contentDOM.dispatchEvent(event);
      return event;
    };
    const editor = open('MIN([Date], Avg(12');
    await waitFor(() => expect(hints()).toHaveLength(1));

    // Handled: the dialog's Escape skips a key something already took.
    expect(escape(editor).defaultPrevented).toBe(true);
    expect(hints()).toHaveLength(0);
    // The caret moving inside the same call keeps it closed.
    editor.dispatch({ selection: { anchor: editor.state.doc.length - 1 } });
    editor.dispatch({ selection: { anchor: editor.state.doc.length } });
    expect(hints()).toHaveLength(0);
    // With no card, Escape passes on to the dialog.
    expect(escape(editor).defaultPrevented).toBe(false);

    // Typing brings it back.
    editor.dispatch({
      changes: { from: editor.state.doc.length, insert: '1' },
      selection: { anchor: editor.state.doc.length + 1 },
    });
    await waitFor(() => expect(hints()).toHaveLength(1));

    // So does another call: closed on Avg, the caret back in MIN shows MIN's card.
    escape(editor);
    expect(hints()).toHaveLength(0);
    editor.dispatch({ selection: { anchor: 5 } });
    await waitFor(() => expect(lastShown()?.entry.name).toBe('MIN'));
  });

  it('closes a card the pointer opened on Escape, and the typing card stays away with it', async () => {
    const pointerCard = hoverTooltip(
      () => ({ pos: 1, create: () => ({ dom: document.createElement('div') }) }),
      { hoverTime: 10 },
    );
    const editor = open('MIN(', pointerCard);
    await waitFor(() => expect(shown.size).toBe(1));
    // jsdom lays nothing out: the pointer rests on the second character.
    editor.posAtCoords = () => 1;
    editor.coordsAtPos = () => ({ left: 10, right: 20, top: 0, bottom: 20 });
    editor.contentDOM.firstElementChild?.dispatchEvent(
      new MouseEvent('mousemove', { bubbles: true, clientX: 15, clientY: 10 }),
    );
    await waitFor(() => expect(hasHoverTooltips(editor.state)).toBe(true));

    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    editor.contentDOM.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(hasHoverTooltips(editor.state)).toBe(false);
    // One press closed the card in view: the typing card does not take its place.
    expect(hints()).toHaveLength(0);
  });

  it('stays closed after Escape while another card opens over the call and closes again', async () => {
    const editor = open('MIN(');
    await waitFor(() => expect(hints()).toHaveLength(1));
    editor.contentDOM.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    expect(hints()).toHaveLength(0);

    editor.dispatch({ effects: setOtherCard.of(true) });
    editor.dispatch({ effects: setOtherCard.of(false) });

    // Nothing typed, the caret still in MIN: the card the user closed stays closed.
    expect(hints()).toHaveLength(0);
  });

  it('stays closed after Escape when the editor loses the focus and gets it back', async () => {
    const editor = open('MIN(');
    await waitFor(() => expect(hints()).toHaveLength(1));
    editor.contentDOM.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );

    // The hint reads the focus off the DOM once each event is over.
    const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
    editor.contentDOM.blur();
    await settle();
    editor.focus();
    await settle();

    expect(hints()).toHaveLength(0);
  });

  describe('while the user selects its text', () => {
    // The hint reads the focus off the DOM once each event is over.
    const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
    const pointerDown = () => new MouseEvent('pointerdown', { bubbles: true, button: 0 });
    /** Presses on the card's text, which takes the focus off the formula; returns the card's box. */
    const pressCard = async (editor: EditorView) => {
      await waitFor(() => expect(shown.size).toBe(1));
      const [box] = shown.keys();
      box.textContent = 'MIN([date field])';
      box.dispatchEvent(pointerDown());
      editor.contentDOM.blur();
      await settle();
      return box;
    };
    /** The press ends, having selected the card's text. */
    const select = (box: HTMLElement) => {
      document.getSelection()?.selectAllChildren(box);
      document.dispatchEvent(new Event('pointerup'));
    };
    afterEach(() => document.getSelection()?.removeAllRanges());

    it('stays up without the focus while the pointer is on it, and goes as the pointer leaves', async () => {
      const editor = open('MIN(');
      const box = await pressCard(editor);
      expect(hints()).toHaveLength(1);

      select(box);
      await settle();
      expect(hints()).toHaveLength(1);

      box.dispatchEvent(new MouseEvent('mouseleave'));
      expect(hints()).toHaveLength(0);
    });

    it('closes on Escape, and keeps the key from the dialog', async () => {
      const editor = open('MIN(');
      select(await pressCard(editor));

      const escape = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      document.body.dispatchEvent(escape);

      expect(escape.defaultPrevented).toBe(true);
      expect(hints()).toHaveLength(0);
      // Closed as Escape closes it: the focus back in the same call does not bring it back.
      editor.focus();
      await settle();
      expect(hints()).toHaveLength(0);
    });

    it('leaves an Escape something before it already took', async () => {
      const editor = open('MIN(');
      select(await pressCard(editor));
      // A layer over it, as `useCloseOnEscape` registers one, took the key first.
      const takeEscape = (event: KeyboardEvent) => event.preventDefault();
      window.addEventListener('keydown', takeEscape, true);
      try {
        document.body.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
        );
      } finally {
        window.removeEventListener('keydown', takeEscape, true);
      }

      expect(hints()).toHaveLength(1);
    });

    it('lets go once the card has gone some other way: no card without the focus, Escape the dialog’s', async () => {
      const editor = open('MIN(');
      const box = await pressCard(editor);
      select(box);
      // The user selects again, another part of it.
      box.dispatchEvent(pointerDown());
      select(box);

      // The caret out of the call and back, as the host can move it.
      editor.dispatch({ selection: { anchor: 0 } });
      editor.dispatch({ selection: { anchor: 4 } });
      expect(hints()).toHaveLength(0);

      const escape = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      document.body.dispatchEvent(escape);
      expect(escape.defaultPrevented).toBe(false);
    });

    it('gives the formula its focus back after a press that selects nothing', async () => {
      const editor = open('MIN(');
      await pressCard(editor);

      document.dispatchEvent(new Event('pointerup'));
      await settle();

      expect(document.activeElement).toBe(editor.contentDOM);
      expect(hints()).toHaveLength(1);
      // Nothing is held: the card goes with the focus, as ever.
      editor.contentDOM.blur();
      await settle();
      expect(hints()).toHaveLength(0);
    });
  });
});

describe('findEnclosingCall', () => {
  it('finds the innermost call the text before the caret leaves open, its name and its (', () => {
    expect(findEnclosingCall('ROUND(AVG([Revenue]), ')).toEqual({
      name: 'ROUND',
      from: 0,
      open: 5,
    });
    expect(findEnclosingCall('1 + IF (')).toEqual({ name: 'IF', from: 4, open: 7 });
    // A group is no call.
    expect(findEnclosingCall('SUM((1 + ')).toBeNull();
    expect(findEnclosingCall('SUM([Cost]) + ')).toBeNull();
  });

  it('reads past a parenthesis inside a string or a token', () => {
    expect(findEnclosingCall(`RSUM(RDOUBLE("nchar('(')", SUM([Revenue])), `)?.name).toBe('RSUM');
    expect(findEnclosingCall(`RSUM(RDOUBLE("nchar(')')", `)?.name).toBe('RDOUBLE');
    expect(findEnclosingCall('SUM([Cost (USD)] + ')?.name).toBe('SUM');
    // The caret inside a string is still in the call that string is an argument of.
    expect(findEnclosingCall('RDOUBLE("abc(')?.name).toBe('RDOUBLE');
  });

  it('skips a token whose name holds square brackets and a parenthesis as one name', () => {
    expect(findEnclosingCall('SUM([Cost ( [EU]], ')).toMatchObject({ name: 'SUM', open: 3 });
  });
});
