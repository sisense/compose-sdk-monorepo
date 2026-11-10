import { startCompletion } from '@codemirror/autocomplete';
import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { createAttribute } from '@sisense/sdk-data';
import { waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { FormulaColumn, FunctionEntry } from '../../types';
import { jaqlAutocomplete } from './autocomplete';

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

let view: EditorView | undefined;
afterEach(() => view?.destroy());

/** An editor holding `doc`, with the suggestions open for the word before the caret. */
async function suggest(doc: string, offered: FormulaColumn[] = columns) {
  view = new EditorView({
    state: EditorState.create({
      doc,
      selection: { anchor: doc.length },
      extensions: [
        jaqlAutocomplete(
          () => catalog,
          () => offered,
        ),
      ],
    }),
    parent: document.body,
  });
  startCompletion(view);
  await waitFor(() => expect(document.querySelector('.cm-tooltip-autocomplete li')).not.toBeNull());
  return [...document.querySelectorAll('.cm-tooltip-autocomplete li')];
}

describe('formula autocomplete', () => {
  it('marks every suggestion by kind, the way the right panel does', async () => {
    const items = await suggest('Sum');

    expect(items.map((item) => item.querySelector('.cm-completionLabel')?.textContent)).toEqual([
      'Sum',
      'Summary',
      'Sum Date',
    ]);
    expect(items[0].querySelector('.cm-suggestion-fx')?.textContent).toBe('fx');
    expect(items[1].querySelector('.cm-suggestion-type')?.textContent).toBe('T');
    expect(items[2].querySelector('.cm-suggestion-type svg')).not.toBeNull();
  });

  it('describes a function under the suggestion, with no tooltip beside the list', async () => {
    const items = await suggest('Sum');

    expect(items[0].querySelector('.cm-suggestion-description')?.textContent).toBe(
      'Returns the total of all values.',
    );
    expect(items[1].querySelector('.cm-suggestion-description')).toBeNull();
    expect(document.querySelector('.cm-completionInfo')).toBeNull();
  });

  it('marks an aggregated token as a measure, whatever column it reads', async () => {
    const totalCost: FormulaColumn = {
      ...column('Total Cost', 'numeric'),
      aggregation: { name: 'Sum', fn: 'sum' },
    };
    const items = await suggest('Cost', [column('Cost', 'numeric'), totalCost]);

    expect(items.map((item) => item.querySelector('.cm-suggestion-type')?.textContent)).toEqual([
      '#',
      'Σ',
    ]);
  });
});
