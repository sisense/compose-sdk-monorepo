import { EditorSelection, EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { afterEach, describe, expect, it } from 'vitest';

import { fieldChips } from './field-chip';

let view: EditorView | undefined;
afterEach(() => view?.destroy());

/** An editor holding `doc` with the caret at `caret`, where every name `known` accepts is a column. */
function open(
  doc: string,
  caret: number,
  known: (name: string) => boolean = () => true,
): EditorView {
  view = new EditorView({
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
});
