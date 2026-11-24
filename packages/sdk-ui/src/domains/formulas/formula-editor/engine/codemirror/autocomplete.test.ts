import {
  acceptCompletion,
  completionStatus,
  currentCompletions,
  selectedCompletionIndex,
  startCompletion,
} from '@codemirror/autocomplete';
import { EditorState } from '@codemirror/state';
import { EditorView, getTooltip, type Rect, showTooltip } from '@codemirror/view';
import { createAttribute } from '@sisense/sdk-data';
import { waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { defaultFunctionCatalog, filterCatalogForOutputType } from '../../core/function-catalog';
import type { FormulaColumn, FunctionEntry, SharedFormula } from '../../types';
import { COMPLETION_ROOM, type FormulaSuggestions, jaqlAutocomplete } from './autocomplete';

const dataSource = { title: 'Sample ECommerce', live: false };
const column = (name: string, type: FormulaColumn['type']): FormulaColumn => ({
  name,
  type,
  element: createAttribute({ name, type: 'text-attribute', expression: `[C.${name}]`, dataSource }),
});
const catalog: FunctionEntry[] = [
  {
    name: 'Sum',
    displayName: 'Sum',
    group: 'statistical',
    signatures: [],
    description: 'Returns the total of all values.',
  },
];
const columns = [column('Summary', 'text'), column('Sum Date', 'datetime')];

/** Suggestions offering `offered` and `sharedFormulas`, each put in under its own name. */
const offer = (
  offered: FormulaColumn[],
  sharedFormulas: SharedFormula[] = [],
): FormulaSuggestions => ({
  columns: offered,
  sharedFormulas,
  tokenForColumn: (c) => c.name,
  tokenForSharedFormula: (f) => f.name,
});

/**
 * Picks a suggestion with the pointer. CodeMirror takes no pick in the first 75 ms after the list
 * opens, so the clock is moved past them rather than waited out.
 */
function pick(item: Element) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.now() + 100);
  item.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
  item.dispatchEvent(new MouseEvent('click', { bubbles: true }));
}

let view: EditorView | undefined;
afterEach(() => {
  view?.destroy();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/**
 * An editor holding `doc`, with the suggestions open for the word before the caret; `getSpace` is
 * the rectangle the list stays inside, the window when not given.
 */
async function suggest(
  doc: string,
  suggestions: FormulaSuggestions = offer(columns),
  getSpace?: () => Rect,
) {
  view = new EditorView({
    state: EditorState.create({
      doc,
      selection: { anchor: doc.length },
      extensions: [
        jaqlAutocomplete(
          () => catalog,
          () => suggestions,
          getSpace,
        ),
      ],
    }),
    parent: document.body,
  });
  startCompletion(view);
  await waitFor(() => expect(document.querySelector('.cm-tooltip-autocomplete li')).not.toBeNull());
  return [...document.querySelectorAll('.cm-tooltip-autocomplete li')];
}

/** The open suggestions box's tooltip view in `editor`. */
const suggestionsBox = (editor: EditorView) =>
  editor.state.facet(showTooltip).flatMap((tooltip) => {
    const box = tooltip && getTooltip(editor, tooltip);
    return box?.dom.classList.contains('cm-tooltip-autocomplete') ? [box] : [];
  })[0];

describe('the suggestions box', () => {
  it("turns off CodeMirror's resizing of the suggestions box", async () => {
    await suggest('Sum');
    const editor = view;
    if (!editor) throw new Error('expected an editor');

    // CodeMirror pins a tooltip that does not fit and keeps that height while it is open; the
    // list is capped by its own max-height instead (the frame's room on the caret's roomier side).
    await waitFor(() => expect(suggestionsBox(editor)?.resize).toBe(false));
  });

  it.each([
    ['above the caret when that side is roomier', { top: 500, bottom: 520 }, '396px'],
    ['below the caret when that side is roomier', { top: 120, bottom: 140 }, '456px'],
    ['at nothing when neither side has room', { top: 100, bottom: 600 }, '0px'],
  ])('caps the list at the room %s', async (_, caret, room) => {
    // jsdom lays nothing out: the caret is put where the case needs it, in a frame 100–600px down.
    vi.spyOn(EditorView.prototype, 'coordsAtPos').mockReturnValue({ left: 0, right: 0, ...caret });
    await suggest('Sum', offer(columns), () => ({ top: 100, left: 0, right: 1000, bottom: 600 }));
    const editor = view;
    if (!editor) throw new Error('expected an editor');

    // The room on the roomier side, less the box's borders and a little air.
    await waitFor(() =>
      expect(suggestionsBox(editor)?.dom.style.getPropertyValue(COMPLETION_ROOM)).toBe(room),
    );
  });

  it('measures the room again when a scroll moves the caret', async () => {
    const caret = vi
      .spyOn(EditorView.prototype, 'coordsAtPos')
      .mockReturnValue({ left: 0, right: 0, top: 500, bottom: 520 });
    await suggest('Sum', offer(columns), () => ({ top: 100, left: 0, right: 1000, bottom: 600 }));
    const editor = view;
    if (!editor) throw new Error('expected an editor');
    const room = () => suggestionsBox(editor)?.dom.style.getPropertyValue(COMPLETION_ROOM);
    await waitFor(() => expect(room()).toBe('396px'));

    // A scroll brings the caret near the frame's top, with no update of the editor.
    caret.mockReturnValue({ left: 0, right: 0, top: 120, bottom: 140 });
    editor.scrollDOM.dispatchEvent(new Event('scroll'));

    await waitFor(() => expect(room()).toBe('456px'));
  });

  it('measures the room again when the window is resized', async () => {
    vi.spyOn(EditorView.prototype, 'coordsAtPos').mockReturnValue({
      left: 0,
      right: 0,
      top: 500,
      bottom: 520,
    });
    let frameTop = 100;
    await suggest('Sum', offer(columns), () => ({
      top: frameTop,
      left: 0,
      right: 1000,
      bottom: 600,
    }));
    const editor = view;
    if (!editor) throw new Error('expected an editor');
    const room = () => suggestionsBox(editor)?.dom.style.getPropertyValue(COMPLETION_ROOM);
    await waitFor(() => expect(room()).toBe('396px'));

    // The resize moves the frame, not the caret: the room is read from the frame as it is now.
    frameTop = 300;
    window.dispatchEvent(new Event('resize'));

    await waitFor(() => expect(room()).toBe('196px'));
  });

  it("gives the room in the box's own pixels when the editor is scaled", async () => {
    vi.spyOn(EditorView.prototype, 'coordsAtPos').mockReturnValue({
      left: 0,
      right: 0,
      top: 500,
      bottom: 520,
    });
    // The editor drawn at twice its size, by a transform on a parent.
    vi.spyOn(EditorView.prototype, 'scaleY', 'get').mockReturnValue(2);
    await suggest('Sum', offer(columns), () => ({ top: 100, left: 0, right: 1000, bottom: 600 }));
    const editor = view;
    if (!editor) throw new Error('expected an editor');

    // 400px of screen above the caret, less the margin, is 198px of the box's own.
    await waitFor(() =>
      expect(suggestionsBox(editor)?.dom.style.getPropertyValue(COMPLETION_ROOM)).toBe('198px'),
    );
  });
});

describe('formula autocomplete', () => {
  it('marks every suggestion by kind, the way the right panel does', async () => {
    const items = await suggest('Sum');

    expect(items.map((item) => item.querySelector('.cm-completionLabel')?.textContent)).toEqual([
      'Sum',
      'Summary',
      'Sum Date',
    ]);
    expect(items[0].querySelector('.cm-suggestion-fx svg')).not.toBeNull();
    // A column's mark is the design system's data-type icon, whatever its type.
    expect(items[1].querySelector('.cm-suggestion-type svg')).not.toBeNull();
    expect(items[2].querySelector('.cm-suggestion-type svg')).not.toBeNull();
    expect(items[1].querySelector('.cm-suggestion-type svg')?.innerHTML).not.toBe(
      items[2].querySelector('.cm-suggestion-type svg')?.innerHTML,
    );
  });

  it('describes a function under the suggestion, with no tooltip beside the list', async () => {
    const items = await suggest('Sum');

    expect(items[0].querySelector('.cm-suggestion-description')?.textContent).toBe(
      'Returns the total of all values.',
    );
    expect(items[1].querySelector('.cm-suggestion-description')).toBeNull();
    expect(document.querySelector('.cm-completionInfo')).toBeNull();
  });

  it('takes a word of the language as typed, so Enter after END or OR has nothing to put in', async () => {
    // Not even a column or a shared formula of that name.
    const fn = (name: string): FunctionEntry => ({ ...catalog[0], name, displayName: name });
    /** What is offered for the word before the end of `doc`, once the suggestions settle. */
    const offered = async (doc: string) => {
      view?.destroy();
      const editor = new EditorView({
        state: EditorState.create({
          doc,
          selection: { anchor: doc.length },
          extensions: [
            jaqlAutocomplete(
              () => ['EndsWith', 'CORREL', 'CASE'].map(fn),
              () =>
                offer(
                  [column('Gender', 'text'), column('Cases', 'numeric'), column('End', 'numeric')],
                  [{ name: 'Or', expression: 'SUM([Revenue])' }],
                ),
            ),
          ],
        }),
        parent: document.body,
      });
      view = editor;
      startCompletion(editor);
      await waitFor(() => expect(completionStatus(editor.state)).not.toBe('pending'));
      return currentCompletions(editor.state).map((option) => option.label);
    };

    expect(await offered("CASE WHEN [Cost] < 2 THEN 'a' ELSE 'b' END")).toEqual([]);
    expect(await offered('[Cost] > 0 OR')).toEqual([]);
    // CASE is a function too: only the entry of that very name is offered.
    expect(await offered('CASE')).toEqual(['CASE']);
    // Past the word, what holds the typed text is back.
    expect(await offered('Ends')).toEqual(['EndsWith']);
    expect(await offered('Cas')).toEqual(['CASE', 'Cases']);
  });

  it('makes the suggestion under the pointer the active one, on a real move only', async () => {
    const items = await suggest('Sum');
    const move = (item: Element, x: number, y: number) =>
      item.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: x, clientY: y }));

    move(items[2], 10, 10);
    expect(selectedCompletionIndex((view as EditorView).state)).toBe(2);
    // The list scrolled or redrew under a still pointer: not a choice.
    move(items[1], 10, 10);
    expect(selectedCompletionIndex((view as EditorView).state)).toBe(2);
    move(items[1], 10, 12);
    expect(selectedCompletionIndex((view as EditorView).state)).toBe(1);
  });

  it('makes a row active only in the editor whose list it is', async () => {
    /** An editor holding `doc`, with its own suggestions open. */
    const open = async (doc: string) => {
      const editor = new EditorView({
        state: EditorState.create({
          doc,
          selection: { anchor: doc.length },
          extensions: [
            jaqlAutocomplete(
              () => catalog,
              () => offer(columns),
            ),
          ],
        }),
        parent: document.body,
      });
      startCompletion(editor);
      await waitFor(() =>
        expect(editor.dom.querySelector('.cm-tooltip-autocomplete li')).not.toBeNull(),
      );
      return editor;
    };
    const mine = await open('Sum');
    const other = await open('Sum');
    try {
      const rowOfOther = other.dom.querySelectorAll('.cm-tooltip-autocomplete li')[2];

      rowOfOther.dispatchEvent(
        new MouseEvent('mousemove', { bubbles: true, clientX: 10, clientY: 10 }),
      );

      expect(selectedCompletionIndex(other.state)).toBe(2);
      expect(selectedCompletionIndex(mine.state)).toBe(0);
    } finally {
      mine.destroy();
      other.destroy();
    }
  });

  it('names a repeated column by its table, and puts in the token of the one picked', async () => {
    const byTable = (table: string): FormulaColumn => ({
      ...column('Country ID', 'numeric'),
      table,
    });
    const [commerce, country] = [byTable('Commerce'), byTable('Country')];
    const picked: FormulaColumn[] = [];
    view = new EditorView({
      state: EditorState.create({
        doc: '[Coun',
        selection: { anchor: 5 },
        extensions: [
          jaqlAutocomplete(
            () => catalog,
            () => ({
              ...offer([commerce, country, column('Count', 'numeric')]),
              tokenForColumn: (c) => {
                picked.push(c);
                return c === country ? 'Country ID' : 'Country ID1';
              },
            }),
          ),
        ],
      }),
      parent: document.body,
    });
    startCompletion(view);
    await waitFor(() =>
      expect(document.querySelectorAll('.cm-tooltip-autocomplete li')).toHaveLength(3),
    );
    const details = [...document.querySelectorAll('.cm-tooltip-autocomplete li')].map(
      (item) => item.querySelector('.cm-completionDetail')?.textContent ?? null,
    );
    expect(details).toEqual(['Commerce', 'Country', null]);

    pick(document.querySelector('.cm-tooltip-autocomplete li') as Element);

    await waitFor(() => expect(view?.state.doc.toString()).toBe('[Country ID1]'));
    expect(picked).toEqual([commerce]);
  });

  it('offers the shared formulas after the columns, and puts in the token each goes in as', async () => {
    const margin: SharedFormula = { name: 'Summer margin', expression: 'SUM([Revenue]) * 0.2' };
    const picked: SharedFormula[] = [];
    const items = await suggest('[Sum', {
      ...offer(columns, [margin]),
      tokenForSharedFormula: (f) => {
        picked.push(f);
        return 'Summer margin 1';
      },
    });

    // Inside a bracket: the columns, then the shared formulas, with the Formulas tab's teal fx.
    expect(items.map((item) => item.querySelector('.cm-completionLabel')?.textContent)).toEqual([
      'Summary',
      'Sum Date',
      'Summer margin',
    ]);
    expect(items[2].querySelector('.cm-suggestion-shared svg')).not.toBeNull();

    pick(items[2]);
    await waitFor(() => expect(view?.state.doc.toString()).toBe('[Summer margin 1]'));
    expect(picked).toEqual([margin]);
  });

  it.each([
    ['[Bogdan_test', ['Bogdan_test', 'Bogdan_test 2', 'bogdan_test']],
    ['[bogdan_test', ['bogdan_test', 'Bogdan_test', 'Bogdan_test 2']],
    ['Bogdan_test', ['Bogdan_test', 'Bogdan_test 2', 'bogdan_test']],
    ['[Bogd', ['Bogdan_test 2', 'Bogdan_test', 'bogdan_test']],
    ['[bogd', ['bogdan_test', 'Bogdan_test 2', 'Bogdan_test']],
  ])(
    'offers first the names that hold what was typed in its case, the whole name first: %s',
    async (typed, expected) => {
      const formulas: SharedFormula[] = ['Bogdan_test 2', 'bogdan_test', 'Bogdan_test'].map(
        (name) => ({ name, expression: 'SUM([Revenue])' }),
      );
      const items = await suggest(typed, offer([], formulas));
      const editor = view;
      if (!editor) throw new Error('expected an editor');

      expect(items.map((item) => item.querySelector('.cm-completionLabel')?.textContent)).toEqual(
        expected,
      );
      // The first is the active one: what Enter puts in.
      expect(selectedCompletionIndex(editor.state)).toBe(0);
    },
  );

  it('leaves END as typed in a calculated dimension, where EndsWith and CASE are offered', async () => {
    const calculatedDimension = filterCatalogForOutputType(
      defaultFunctionCatalog,
      'calculatedDimension',
    );
    const doc = "CASE WHEN [Quantity] < 2 THEN 'a' ELSE 'b' END";
    const editor = new EditorView({
      state: EditorState.create({
        doc,
        selection: { anchor: doc.length },
        extensions: [
          jaqlAutocomplete(
            () => calculatedDimension,
            () => offer([column('Gender', 'text')]),
          ),
        ],
      }),
      parent: document.body,
    });
    view = editor;
    expect(calculatedDimension.map((entry) => entry.name)).toEqual(
      expect.arrayContaining(['CASE', 'EndsWith']),
    );

    startCompletion(editor);
    await waitFor(() => expect(completionStatus(editor.state)).not.toBe('pending'));

    // Nothing to put in: Enter after END starts a new line.
    expect(currentCompletions(editor.state)).toEqual([]);
  });

  it.each([
    ['marked as-is as its keyword and a space', true, 'CASE '],
    ['as a call, the cursor between its parentheses', undefined, 'CASE()'],
  ])('inserts a function %s', async (_label, insertAsIs, inserted) => {
    const caseEntry: FunctionEntry = {
      name: 'CASE',
      displayName: 'CASE',
      group: 'other',
      signatures: [],
      description: 'Returns the result of the first true condition.',
      insertAsIs,
    };
    view = new EditorView({
      state: EditorState.create({
        doc: 'CAS',
        selection: { anchor: 3 },
        extensions: [
          jaqlAutocomplete(
            () => [caseEntry],
            () => offer([]),
          ),
        ],
      }),
      parent: document.body,
    });
    startCompletion(view);
    await waitFor(() =>
      expect(document.querySelector('.cm-tooltip-autocomplete li')).not.toBeNull(),
    );
    // CodeMirror ignores an accept within its 75 ms interaction delay after the list opens.
    await new Promise((resolve) => setTimeout(resolve, 100));

    acceptCompletion(view);

    expect(view.state.doc.toString()).toBe(inserted);
    expect(view.state.selection.main.head).toBe(5);
  });
});
