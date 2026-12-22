import { createRef, startTransition, Suspense, useState } from 'react';
import { flushSync } from 'react-dom';

import { startCompletion } from '@codemirror/autocomplete';
import { type Diagnostic, forEachDiagnostic } from '@codemirror/lint';
import { StateEffect } from '@codemirror/state';
import { EditorView, ViewPlugin } from '@codemirror/view';
import { createAttribute, filterFactory } from '@sisense/sdk-data';
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';
import { registerAllTranslations } from '@/infra/translation/register-all-translations';

import { boundsOf, PopupFrameContext } from '../hooks/use-popup-frame';
import type { FormulaColumn, FunctionEntry } from '../types';
import { CodeEditor, type CodeEditorHandle } from './code-editor';
import { COMPLETION_ROOM } from './codemirror/autocomplete';

const revenueAttribute = createAttribute({
  name: 'Revenue',
  type: 'numeric-attribute',
  expression: '[Commerce.Revenue]',
  dataSource: { title: 'Sample ECommerce', live: false },
});
const revenue: FormulaColumn = { name: 'Revenue', type: 'numeric', element: revenueAttribute };

const min: FunctionEntry = {
  name: 'MIN',
  displayName: 'Minimum',
  group: 'statistical',
  signatures: [{ params: '([numeric field])' }],
  description: 'Returns the minimum.',
};

afterEach(() => {
  vi.restoreAllMocks();
});

const chips = (container: HTMLElement) =>
  [...container.querySelectorAll('.cm-field-chip')].map((chip) => chip.textContent);

describe('CodeEditor', () => {
  it('draws a token as a chip once a column of its name arrives', async () => {
    const props = { value: 'SUM([Revenue])', onChange: () => {}, catalog: [] };
    const { container, rerender } = render(<CodeEditor {...props} columns={[]} />);

    expect(chips(container)).toEqual([]);

    rerender(<CodeEditor {...props} columns={[revenue]} />);

    await waitFor(() => expect(chips(container)).toEqual(['[Revenue]']));
  });

  it('puts token filters in the undo history only with a change of the text', () => {
    const ref = createRef<CodeEditorHandle>();
    const onHistoryChange = vi.fn();
    const onTokenFiltersChange = vi.fn();
    const overOne = filterFactory.greaterThan(revenueAttribute, 1);
    const props = {
      ref,
      onChange: () => {},
      catalog: [],
      columns: [revenue],
      onHistoryChange,
      onTokenFiltersChange,
    };
    const { rerender } = render(<CodeEditor {...props} value="[Revenue]" tokenFilters={{}} />);

    // The host's own change, as a token bound to another aggregation under the same name.
    rerender(<CodeEditor {...props} value="[Revenue]" tokenFilters={{ Revenue: overOne }} />);

    expect(onHistoryChange).toHaveBeenLastCalledWith({ canUndo: false, canRedo: false });

    // A token renamed with its filter: one step, which Undo takes back whole.
    rerender(<CodeEditor {...props} value="[Income]" tokenFilters={{ Income: overOne }} />);

    expect(onHistoryChange).toHaveBeenLastCalledWith({ canUndo: true, canRedo: false });
    // The host has both changes already: neither comes back to it.
    expect(onTokenFiltersChange).not.toHaveBeenCalled();

    act(() => ref.current?.undo());

    expect(onTokenFiltersChange).toHaveBeenLastCalledWith({ Revenue: overOne });
    expect(onHistoryChange).toHaveBeenLastCalledWith({ canUndo: false, canRedo: true });
  });

  describe('the token filters Undo and Redo give back', () => {
    const cost = filterFactory.greaterThan(revenueAttribute, 2);
    const overOne = filterFactory.greaterThan(revenueAttribute, 1);
    const overThree = filterFactory.greaterThan(revenueAttribute, 3);
    const setup = () => {
      const ref = createRef<CodeEditorHandle>();
      const onChange = vi.fn();
      const onTokenFiltersChange = vi.fn();
      const props = { ref, onChange, catalog: [], columns: [revenue], onTokenFiltersChange };
      return { ref, onChange, onTokenFiltersChange, props };
    };

    it('are only those of the tokens the step changed, not a change the host made to another', () => {
      const { ref, onTokenFiltersChange, props } = setup();
      const value = '[Revenue] + [Cost]';
      const { rerender } = render(
        <CodeEditor {...props} value={value} tokenFilters={{ Revenue: overOne }} />,
      );

      act(() => ref.current?.updateTokenFilters((filters) => ({ ...filters, Cost: cost })));
      // The host's own change to another token, outside the history.
      rerender(
        <CodeEditor {...props} value={value} tokenFilters={{ Revenue: overThree, Cost: cost }} />,
      );
      act(() => ref.current?.undo());

      expect(onTokenFiltersChange).toHaveBeenLastCalledWith({ Revenue: overThree });
    });

    it('end on the last name of a token renamed twice in one step', () => {
      const { ref, onChange, onTokenFiltersChange, props } = setup();
      const { rerender } = render(
        <CodeEditor {...props} value="[Revenue]" tokenFilters={{ Revenue: overOne }} />,
      );
      // Two renames in quick succession, which CodeMirror's history groups into one step.
      rerender(<CodeEditor {...props} value="[Income]" tokenFilters={{ Income: overOne }} />);
      rerender(<CodeEditor {...props} value="[Sales]" tokenFilters={{ Sales: overOne }} />);

      act(() => ref.current?.undo());

      expect(onChange).toHaveBeenLastCalledWith('[Revenue]');
      expect(onTokenFiltersChange).toHaveBeenLastCalledWith({ Revenue: overOne });

      act(() => ref.current?.redo());

      expect(onChange).toHaveBeenLastCalledWith('[Sales]');
      expect(onTokenFiltersChange).toHaveBeenLastCalledWith({ Sales: overOne });
    });

    it('hold no filter a token named like an object method would inherit', () => {
      const { ref, onTokenFiltersChange, props } = setup();
      render(<CodeEditor {...props} value="[toString]" tokenFilters={{}} />);

      act(() => ref.current?.updateTokenFilters((filters) => ({ ...filters, toString: overOne })));
      act(() => ref.current?.undo());

      expect(onTokenFiltersChange).toHaveBeenLastCalledWith({});

      act(() => ref.current?.redo());

      expect(onTokenFiltersChange).toHaveBeenLastCalledWith({ toString: overOne });
    });

    it('reach the host even after a render of the host that never committed', () => {
      const { ref, onTokenFiltersChange, props } = setup();
      const before = { Revenue: overOne };
      const blocked = new Promise<never>(() => {});
      function Block({ on }: { on: boolean }) {
        if (on) throw blocked;
        return null;
      }
      const host = (tokenFilters: Record<string, typeof overOne>, block = false) => (
        <Suspense fallback={null}>
          <CodeEditor {...props} value="[Revenue]" tokenFilters={tokenFilters} />
          <Block on={block} />
        </Suspense>
      );
      const { rerender } = render(host(before));
      act(() => ref.current?.updateTokenFilters(() => ({})));
      rerender(host({}));

      // A transition renders the editor with the old filters, then suspends: React drops it.
      act(() => startTransition(() => rerender(host(before, true))));
      onTokenFiltersChange.mockClear();
      act(() => ref.current?.undo());

      expect(onTokenFiltersChange).toHaveBeenLastCalledWith(before);
    });
  });

  it('takes columns its host renders in the middle of an editor update', async () => {
    let setColumns: (columns: FormulaColumn[]) => void = () => {};
    function Host() {
      const [columns, set] = useState<FormulaColumn[]>([]);
      setColumns = set;
      return <CodeEditor value="" catalog={[]} columns={columns} onChange={() => {}} />;
    }
    const { container } = render(<Host />);
    const view = EditorView.findFromDOM(container.querySelector('.cm-editor') as HTMLElement);
    // A host mounted with React's legacy `render` renders at once on a state change — the typing
    // card's, in the middle of an editor update — and runs the effects of its last render first.
    const renderAtOnce = ViewPlugin.define(() => ({
      update: (update) => {
        if (update.docChanged) flushSync(() => setColumns([revenue]));
      },
    }));
    view?.dispatch({ effects: StateEffect.appendConfig.of(renderAtOnce) });

    view?.dispatch({ changes: { from: 0, insert: '[Revenue]' } });

    await waitFor(() => expect(chips(container)).toEqual(['[Revenue]']));
  });

  it('puts the typing card away while the host shows a card of its own, and back after', async () => {
    const props = {
      value: 'MIN(',
      onChange: () => {},
      catalog: [min],
      columns: [],
      autoFocus: true,
    };
    const { container, rerender } = render(<CodeEditor {...props} />);
    const view = EditorView.findFromDOM(container.querySelector('.cm-editor') as HTMLElement);
    view?.dispatch({ selection: { anchor: 4 } });
    const typingCard = () => screen.queryByTestId('csdk-function-card-signature');
    await waitFor(() => expect(typingCard()).toBeInTheDocument());

    rerender(<CodeEditor {...props} otherCardOpen />);
    await waitFor(() => expect(typingCard()).toBeNull());

    rerender(<CodeEditor {...props} otherCardOpen={false} />);
    await waitFor(() => expect(typingCard()).toBeInTheDocument());
  });

  it("renders its tooltips on the editor's popup layer without covering it", () => {
    const layer = document.body.appendChild(document.createElement('div'));
    const frame = { getBounds: () => boundsOf(null), getLayer: () => layer };
    render(
      <PopupFrameContext.Provider value={frame}>
        <CodeEditor value="SUM([Revenue])" onChange={() => {}} catalog={[]} columns={[revenue]} />
      </PopupFrameContext.Provider>,
    );

    // CodeMirror's tooltip container takes the editor's theme classes: a theme rule that sizes or
    // paints the editor itself must not reach it, or it hides the whole dialog.
    const container = layer.firstElementChild;
    expect(container).toBeInstanceOf(HTMLElement);
    const style = getComputedStyle(container as HTMLElement);
    expect(style.height).not.toBe('100%');
    expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)');
    layer.remove();
  });

  it("caps the suggestions list at the popup frame's room, not the window's", async () => {
    // jsdom lays nothing out: the caret is put 500–520px down a frame that spans 100–600px.
    vi.spyOn(EditorView.prototype, 'coordsAtPos').mockReturnValue({
      left: 0,
      right: 0,
      top: 500,
      bottom: 520,
    });
    const frame = {
      getBounds: () => ({ top: 100, left: 0, right: 1000, bottom: 600 }),
      getLayer: () => null,
    };
    const { container } = render(
      <PopupFrameContext.Provider value={frame}>
        <CodeEditor value="MI" onChange={() => {}} catalog={[min]} columns={[]} />
      </PopupFrameContext.Provider>,
    );
    const editor = container.querySelector<HTMLElement>('.cm-editor');
    const view = editor && EditorView.findFromDOM(editor);
    if (!view) throw new Error('expected an editor');
    view.dispatch({ selection: { anchor: 2 } });
    // The editor redraws its chips a microtask after mounting, by setting the selection, which
    // would close a list already open: the list opens after that.
    await act(() => Promise.resolve());
    act(() => {
      startCompletion(view);
    });

    // The frame's room above the caret, less the box's borders and a little air.
    await waitFor(() =>
      expect(
        document
          .querySelector<HTMLElement>('.cm-tooltip-autocomplete')
          ?.style.getPropertyValue(COMPLETION_ROOM),
      ).toBe('396px'),
    );
    // And the theme caps the list at it. Read from the rule: jsdom's computed style drops a `var()`.
    const caps = Array.from(document.styleSheets)
      .flatMap((sheet) => Array.from(sheet.cssRules))
      .filter(
        (rule): rule is CSSStyleRule =>
          rule instanceof CSSStyleRule &&
          rule.selectorText.includes('.cm-tooltip-autocomplete > ul'),
      )
      .map((rule) => rule.style.getPropertyValue('max-height'));
    expect(caps).toContain(`min(340px, var(${COMPLETION_ROOM}, 340px))`);
  });

  it('says the diagnostics already shown in a language picked while it is open', async () => {
    registerAllTranslations();
    const { container } = render(
      <CodeEditor value="(1 + 2" onChange={() => {}} catalog={[]} columns={[]} />,
    );
    const editor = container.querySelector<HTMLElement>('.cm-editor');
    const view = editor && EditorView.findFromDOM(editor);
    if (!view) throw new Error('expected an editor');
    const messages = () => {
      const found: Diagnostic[] = [];
      forEachDiagnostic(view.state, (diagnostic) => found.push(diagnostic));
      return found.map((diagnostic) => diagnostic.message);
    };
    const unclosed = () => i18nextInstance.t('formulaEditor.validation.unclosedParenthesis');
    await waitFor(() => expect(messages()).toEqual([unclosed()]));
    const english = unclosed();

    try {
      await act(() => i18nextInstance.changeLanguage('de-DE'));
      expect(unclosed()).not.toBe(english);

      // No edit: the change of language alone re-checks the formula.
      await waitFor(() => expect(messages()).toEqual([unclosed()]));
    } finally {
      await act(() => i18nextInstance.changeLanguage('en-US'));
    }
  });
});
