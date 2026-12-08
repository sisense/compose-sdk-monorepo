import { EditorSelection, EditorState, Text } from '@codemirror/state';
import { EditorView, runScopeHandlers } from '@codemirror/view';
import { afterEach, describe, expect, it } from 'vitest';

import { fieldChips, visibleLines } from './field-chip';

// Every editor a test opens: `chips()` reads the whole document, so none may outlive its test.
const views: EditorView[] = [];
afterEach(() => views.splice(0).forEach((view) => view.destroy()));

/** An editor holding `doc` with the caret at `caret`, where every name `known` accepts is a column. */
function open(
  doc: string,
  caret: number,
  known: (name: string) => boolean = () => true,
): EditorView {
  const view = new EditorView({
    state: EditorState.create({
      doc,
      selection: { anchor: caret },
      extensions: [
        fieldChips(() => ({
          describe: (name) => (known(name) ? { kind: 'column', hasFilter: false } : null),
          onChipClick: () => {},
        })),
      ],
    }),
    parent: document.body,
  });
  views.push(view);
  return view;
}

const chips = () =>
  [...document.querySelectorAll('.cm-field-chip')].map((chip) => chip.textContent);

describe('field chips', () => {
  it('draws a token as a chip that keeps its brackets', () => {
    open('SUM([Cost])', 11);

    expect(chips()).toEqual(['[Cost]']);
    expect(document.querySelectorAll('.cm-field-chip-bracket')).toHaveLength(2);
  });

  it('leaves the token the caret is in as text, and makes it a chip once the caret leaves', () => {
    const editor = open('SUM([Co])', 7);

    expect(chips()).toEqual([]);

    editor.dispatch({ selection: EditorSelection.cursor(9) });

    expect(chips()).toEqual(['[Co]']);
  });

  it('leaves a name no column has as text', () => {
    open('SUM([Revenue]) + SUM([Revena])', 0, (name) => name === 'Revenue');

    expect(chips()).toEqual(['[Revenue]']);
  });

  it('draws a token with no name yet as a chip waiting for it, wherever the caret is', () => {
    open('1 + []', 0);

    const marked = (selector: string) =>
      [...document.querySelectorAll(selector)].map((mark) => mark.textContent);
    expect(marked('.cm-field-chip-editing')).toEqual(['[]']);
    expect(marked('.cm-field-chip-editing-bracket')).toEqual(['[', ']']);
  });

  it('leaves brackets inside a text value as text: no chip, and Backspace takes one character', () => {
    const doc = "IF([Tags] = '[]', 0, 1)";
    const drawn = open(doc, 0);

    expect(chips()).toEqual(['[Tags]']);
    expect(document.querySelectorAll('.cm-field-chip-editing')).toHaveLength(0);

    drawn.destroy();
    const editor = open(doc, doc.indexOf("[]'") + 2);
    const handled = runScopeHandlers(
      editor,
      new KeyboardEvent('keydown', { key: 'Backspace' }),
      'editor',
    );

    expect(handled).toBe(false);
    expect(editor.state.doc.toString()).toBe(doc);
  });

  it('draws the token after a bracket inside a text value', () => {
    open("CONCAT('a[b', [Cost])", 0);

    expect(chips()).toEqual(['[Cost]']);
  });

  it('takes both brackets of a token with no name on Backspace, from between or just after them', () => {
    const between = open('1 + []', 5);
    runScopeHandlers(between, new KeyboardEvent('keydown', { key: 'Backspace' }), 'editor');
    expect(between.state.doc.toString()).toBe('1 + ');

    const after = open('1 + []', 6);
    runScopeHandlers(after, new KeyboardEvent('keydown', { key: 'Backspace' }), 'editor');
    expect(after.state.doc.toString()).toBe('1 + ');
  });

  it('drops a `[` typed inside a token being named, but not outside one', () => {
    const typeBracket = (editor: EditorView, at: number) =>
      editor.state
        .facet(EditorView.inputHandler)
        .some((handler) => handler(editor, at, at, '[', () => editor.state.update({})));

    expect(typeBracket(open('1 + []', 5), 5)).toBe(true);
    expect(typeBracket(open('1 + ', 4), 4)).toBe(false);
    // Right after a finished token, a `[` opens the next one.
    expect(typeBracket(open('[A]', 3), 3)).toBe(false);
    // A `[` inside a text value opens no token, and a `]` inside one closes none.
    const afterText = 'IF([Status] = "[", ';
    expect(typeBracket(open(afterText, afterText.length), afterText.length)).toBe(false);
    const inText = "IF([Status] = '";
    expect(typeBracket(open(inText, inText.length), inText.length)).toBe(false);
    const inName = "[Customer's ";
    expect(typeBracket(open(inName, inName.length), inName.length)).toBe(true);
    // A quote the string escapes does not end it, so its `[` is still the text's.
    const escaped = 'IF([A] = "x\\"[", ';
    expect(typeBracket(open(escaped, escaped.length), escaped.length)).toBe(false);
  });
});

describe('visibleLines', () => {
  it('lists a line two visible ranges share once, as around a fold', () => {
    const doc = Text.of(['SUM([Cost])', '+ 1', 'AVG([Cost])']);
    // The first range ends and the second starts inside line 2.
    const lines = visibleLines(doc, [
      { from: 0, to: 13 },
      { from: 14, to: doc.length },
    ]);
    expect(lines.map((line) => line.number)).toEqual([1, 2, 3]);
  });
});
