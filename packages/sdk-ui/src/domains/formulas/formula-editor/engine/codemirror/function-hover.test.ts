import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import type { FunctionEntry } from '../../types';
import type { FunctionCardHost, FunctionCardSpec } from './function-card-host';
import { functionHoverSource } from './function-hover';
import { signatureHint } from './signature-hint';

const percentile: FunctionEntry = {
  name: 'PERCENTILE',
  displayName: 'Percentile',
  group: 'statistical',
  signatures: [
    { params: '( <numeric field>, <k> )' },
    { params: '( <group by field>, AGG( <field> ), <k> )' },
  ],
  description: 'Returns the k-th percentile.',
};
const sum: FunctionEntry = {
  name: 'SUM',
  displayName: 'Sum',
  group: 'statistical',
  signatures: [
    { params: '( <numeric field> )' },
    { params: '( <group by field>, <aggregation> )' },
  ],
  description: 'Returns the total.',
};
const catalog = [percentile, sum];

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
});
// jsdom lays nothing out: CodeMirror measures where to draw the typing card, and logs without it.
beforeAll(() => {
  Range.prototype.getClientRects = () => document.body.getClientRects();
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
