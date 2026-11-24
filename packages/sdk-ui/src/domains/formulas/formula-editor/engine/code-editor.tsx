import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import {
  defaultKeymap,
  history,
  historyKeymap,
  redo,
  redoDepth,
  undo,
  undoDepth,
} from '@codemirror/commands';
import { bracketMatching } from '@codemirror/language';
import { type Diagnostic as CmDiagnostic, forceLinting, linter } from '@codemirror/lint';
import { Compartment, EditorState, Transaction } from '@codemirror/state';
import {
  placeholder as cmPlaceholder,
  drawSelection,
  EditorView,
  keymap,
  lineNumbers,
  tooltips,
} from '@codemirror/view';
import styled from '@emotion/styled';
import type { TFunction } from '@sisense/sdk-common';

import { FunctionCard } from '../components/function-card';
import { validateFormula, type ValidateFormulaOptions } from '../core/client-validation';
import { tokenKindOf } from '../core/formula-token';
import { useEditorTranslation } from '../hooks/use-editor-translation';
import { usePopupFrame } from '../hooks/use-popup-frame';
import type { FormulaColumn, FunctionEntry } from '../types';
import { type FormulaSuggestions, jaqlAutocomplete } from './codemirror/autocomplete';
import { fieldChips } from './codemirror/field-chip';
import type { FunctionCardHost, FunctionCardSpec } from './codemirror/function-card-host';
import { functionHover } from './codemirror/function-hover';
import { jaqlLanguage } from './codemirror/jaql-language';
import { setOtherCard, signatureHint } from './codemirror/signature-hint';
import { jaqlEditorTheme } from './codemirror/theme';

/**
 * CodeMirror's own words a user can hear: the suggestion list's name, and a deletion said.
 *
 * @param t - Translates them.
 * @returns The phrases, for the editor's state.
 */
function editorPhrases(t: TFunction) {
  return EditorState.phrases.of({
    Completions: t('formulaEditor.engine.completions'),
    'Selection deleted': t('formulaEditor.engine.selectionDeleted'),
  });
}

/**
 * Imperative handle exposed by {@link CodeEditor} — this is the port the rest of the editor uses.
 */
export interface CodeEditorHandle {
  /**
   * Inserts text at the caret; `cursorOffsetFromEnd` moves the caret back N chars, for example to
   * land inside `()`.
   */
  insertText: (text: string, cursorOffsetFromEnd?: number) => void;
  focus: () => void;
  /** Undoes the last history entry. */
  undo: () => void;
  /** Redoes the next history entry. */
  redo: () => void;
}

/**
 * Props for the CodeMirror-backed formula code editor.
 */
export interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onCursorChange?: (position: { line: number; column: number }) => void;
  catalog: FunctionEntry[];
  columns: FormulaColumn[];
  /** Tells the lint a function this formula type cannot call from a misspelt one. */
  validation?: ValidateFormulaOptions;
  /** Column names that currently have an embedded filter (renders a chip indicator). */
  columnsWithFilters?: string[];
  /** Each filter in words, by column name: the tooltip of the chip's indicator. */
  filterTexts?: Readonly<Record<string, string>>;
  /** Called when a field chip is clicked, with its DOM element (to anchor a popover) and doc offset. */
  onChipClick?: (name: string, element: HTMLElement, from: number) => void;
  /** Pointer entered a field chip (opens the field card on hover). */
  onChipHover?: (name: string, element: HTMLElement, from: number) => void;
  /** Pointer left a field chip. */
  onChipHoverEnd?: () => void;
  /**
   * The host shows a card of its own over the formula — a token's: the card of the call being typed
   * steps aside while it is up, so one card shows at a time.
   */
  otherCardOpen?: boolean;
  /**
   * The columns and shared formulas the suggestions offer, and the token a pick goes in as; without
   * them, the suggestions offer the functions only.
   */
  suggestions?: FormulaSuggestions;
  /** Reports whether undo/redo are available, so the toolbar can enable/disable its buttons. */
  onHistoryChange?: (state: { canUndo: boolean; canRedo: boolean }) => void;
  /**
   * Which formula the editor holds. When it changes, the text that comes with it replaces the old
   * outside the undo history, and the history starts over: Undo never brings back another formula's
   * text — the user's own after Edit formula opens over it, the shared formula's after it closes.
   */
  historyKey?: string;
  /** When false, the editor is read-only (used for the AI decide preview). Defaults to true. */
  editable?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
}

/** A function's card in a box CodeMirror placed. */
interface PlacedCard {
  id: number;
  dom: HTMLElement;
  spec: FunctionCardSpec;
}

/**
 * CodeMirror 6 implementation of the formula code editor. All CM specifics are contained here;
 * consumers interact via {@link CodeEditorProps} and {@link CodeEditorHandle}, so the engine
 * stays swappable (ports & adapters).
 */
export const CodeEditor = forwardRef<CodeEditorHandle, CodeEditorProps>(function CodeEditor(
  {
    value,
    onChange,
    onCursorChange,
    catalog,
    columns,
    validation,
    columnsWithFilters,
    filterTexts,
    onChipClick,
    onChipHover,
    onChipHoverEnd,
    otherCardOpen = false,
    suggestions,
    onHistoryChange,
    historyKey,
    editable = true,
    placeholder,
    autoFocus,
  },
  ref,
) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const editableCompartment = useRef(new Compartment());
  const historyCompartment = useRef(new Compartment());
  const phrasesCompartment = useRef(new Compartment());
  const { t } = useEditorTranslation();
  const historyKeyRef = useRef(historyKey);
  const frame = usePopupFrame();

  // The function cards CodeMirror places — on a name, and for the call being typed — rendered with
  // React into the boxes it gives them, so they are the card the Functions list shows.
  const [cards, setCards] = useState<readonly PlacedCard[]>([]);
  const nextCardId = useRef(0);
  const cardHost = useMemo<FunctionCardHost>(
    () => ({
      show: (dom, spec) =>
        setCards((prev) => {
          if (!prev.some((card) => card.dom === dom)) {
            nextCardId.current += 1;
            return [...prev, { id: nextCardId.current, dom, spec }];
          }
          return prev.map((card) => (card.dom === dom ? { ...card, spec } : card));
        }),
      hide: (dom) => setCards((prev) => prev.filter((card) => card.dom !== dom)),
    }),
    [],
  );

  // Keep latest values in refs so CM closures never go stale without reconfiguration.
  const catalogRef = useRef(catalog);
  const columnsRef = useRef(columns);
  const validationRef = useRef(validation);
  const onChangeRef = useRef(onChange);
  const onCursorRef = useRef(onCursorChange);
  const onChipClickRef = useRef(onChipClick);
  const onChipHoverRef = useRef(onChipHover);
  const onChipHoverEndRef = useRef(onChipHoverEnd);
  const suggestionsRef = useRef(suggestions);
  const onHistoryRef = useRef(onHistoryChange);
  const filterNamesRef = useRef(new Set(columnsWithFilters ?? []));
  const filterTextsRef = useRef(filterTexts);
  // Chips look up their binding by name on every redraw; index once per columns change.
  const columnIndex = useMemo(
    () => new Map(columns.map((column) => [column.name, column] as const)),
    [columns],
  );
  const columnIndexRef = useRef(columnIndex);
  columnIndexRef.current = columnIndex;
  catalogRef.current = catalog;
  columnsRef.current = columns;
  validationRef.current = validation;
  onChangeRef.current = onChange;
  onCursorRef.current = onCursorChange;
  onChipClickRef.current = onChipClick;
  onChipHoverRef.current = onChipHover;
  onChipHoverEndRef.current = onChipHoverEnd;
  suggestionsRef.current = suggestions;
  onHistoryRef.current = onHistoryChange;
  filterNamesRef.current = new Set(columnsWithFilters ?? []);
  filterTextsRef.current = filterTexts;

  // Create the editor once on mount.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const jaqlLint = linter(
      (view) => {
        const text = view.state.doc.toString();
        return validateFormula(
          text,
          catalogRef.current,
          columnsRef.current,
          validationRef.current,
        ).map<CmDiagnostic>((diagnostic) => ({
          from: diagnostic.from,
          to: diagnostic.to,
          severity: diagnostic.severity,
          message: diagnostic.message,
        }));
      },
      { delay: 250 },
    );

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        onChangeRef.current(update.state.doc.toString());
        onHistoryRef.current?.({
          canUndo: undoDepth(update.state) > 0,
          canRedo: redoDepth(update.state) > 0,
        });
      }
      if (update.docChanged || update.selectionSet) {
        const head = update.state.selection.main.head;
        const line = update.state.doc.lineAt(head);
        onCursorRef.current?.({ line: line.number, column: head - line.from + 1 });
      }
    });

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        drawSelection(),
        historyCompartment.current.of(history()),
        bracketMatching(),
        closeBrackets(),
        jaqlLanguage,
        fieldChips(() => ({
          describe: (name) => {
            const column = columnIndexRef.current.get(name);
            if (!column) return null;
            return {
              kind: tokenKindOf(column),
              hasFilter: filterNamesRef.current.has(name),
              filterText: filterTextsRef.current?.[name],
            };
          },
          onChipClick: (name, rect, from) => onChipClickRef.current?.(name, rect, from),
          onChipHover: (name, rect, from) => onChipHoverRef.current?.(name, rect, from),
          onChipHoverEnd: () => onChipHoverEndRef.current?.(),
        })),
        jaqlEditorTheme,
        // Autocomplete and a function's card open on the dialog's popup layer, above every section,
        // on the side of the line the frame has room on. A function's card is never cut to it.
        tooltips({
          parent: frame.getLayer() ?? undefined,
          tooltipSpace: () => frame.getBounds(),
        }),
        EditorView.lineWrapping,
        editableCompartment.current.of(EditorView.editable.of(editable)),
        jaqlAutocomplete(
          () => catalogRef.current,
          () => suggestionsRef.current,
          () => frame.getBounds(),
        ),
        signatureHint(
          () => catalogRef.current,
          () => columnsRef.current,
          cardHost,
        ),
        functionHover(
          () => catalogRef.current,
          () => columnsRef.current,
          cardHost,
        ),
        jaqlLint,
        phrasesCompartment.current.of(editorPhrases(t)),
        placeholder ? cmPlaceholder(placeholder) : [],
        keymap.of([
          ...closeBracketsKeymap,
          ...completionKeymap,
          ...historyKeymap,
          ...defaultKeymap,
        ]),
        updateListener,
      ],
    });

    const view = new EditorView({ state, parent: host });
    viewRef.current = view;
    if (autoFocus) view.focus();

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Editor is created once; value/filters are synced via other effects.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external (controlled) value into the editor. Another formula's text — `historyKey`
  // changed with it — goes in outside the history, which then starts over.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const swapped = historyKeyRef.current !== historyKey;
    historyKeyRef.current = historyKey;
    const current = view.state.doc.toString();
    if (value !== current) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
        ...(swapped ? { annotations: Transaction.addToHistory.of(false) } : {}),
      });
    }
    if (swapped) {
      // A history field dropped and added back starts empty; in one transaction it would stay.
      view.dispatch({ effects: historyCompartment.current.reconfigure([]) });
      view.dispatch({ effects: historyCompartment.current.reconfigure(history()) });
      onHistoryRef.current?.({ canUndo: false, canRedo: false });
    }
  }, [value, historyKey]);

  // Reconfigure read-only state (AI decide preview).
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: editableCompartment.current.reconfigure(EditorView.editable.of(editable)),
    });
  }, [editable]);

  // CodeMirror's words follow the language, with the editor and its history kept.
  useEffect(() => {
    viewRef.current?.dispatch({
      effects: phrasesCompartment.current.reconfigure(editorPhrases(t)),
    });
  }, [t]);

  // Redraw the chips and re-check the formula when the columns or the embedded filters change: a
  // token is a chip only once a column has its name, and that column can arrive after its text — a
  // token inserted from the browser is registered by the parent's next render. After the event that
  // changed them: a host that renders on every state change can run this effect in the middle of an
  // editor update, which may not dispatch.
  useEffect(() => {
    queueMicrotask(() => {
      const view = viewRef.current;
      if (!view) return;
      view.dispatch({ selection: view.state.selection });
      forceLinting(view);
    });
  }, [columnsWithFilters, filterTexts, columnIndex]);

  // After the event, as the chips' redraw above.
  useEffect(() => {
    queueMicrotask(() => viewRef.current?.dispatch({ effects: setOtherCard.of(otherCardOpen) }));
  }, [otherCardOpen]);

  useImperativeHandle(
    ref,
    () => ({
      insertText: (text: string, cursorOffsetFromEnd = 0) => {
        const view = viewRef.current;
        if (!view) return;
        const { from, to } = view.state.selection.main;
        view.dispatch({
          changes: { from, to, insert: text },
          selection: { anchor: from + text.length - cursorOffsetFromEnd },
        });
        view.focus();
      },
      focus: () => viewRef.current?.focus(),
      undo: () => {
        const view = viewRef.current;
        if (view) {
          undo(view);
          view.focus();
        }
      },
      redo: () => {
        const view = viewRef.current;
        if (view) {
          redo(view);
          view.focus();
        }
      },
    }),
    [],
  );

  return (
    <>
      <Host ref={hostRef} data-testid="formula-code-editor" />
      {cards.map(({ id, dom, spec }) =>
        createPortal(
          <FunctionCard
            // Wide only under a call being typed; on a function's name, a hover card's width.
            wide={spec.activeArg !== undefined}
            key={`${spec.entry.name}:${spec.form}`}
            entry={spec.entry}
            form={spec.form}
            activeArg={spec.activeArg}
            argFilled={spec.argFilled}
            commaTyped={spec.commaTyped}
            closed={spec.closed}
          />,
          dom,
          String(id),
        ),
      )}
    </>
  );
});

const Host = styled.div`
  height: 100%;
`;
