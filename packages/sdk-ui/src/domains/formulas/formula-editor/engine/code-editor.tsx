import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';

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
import { Compartment, EditorState } from '@codemirror/state';
import { placeholder as cmPlaceholder, EditorView, keymap, lineNumbers } from '@codemirror/view';
import styled from '@emotion/styled';

import { validateFormula } from '../core/client-validation';
import { tokenKindOf } from '../core/formula-token';
import type { FormulaColumn, FunctionEntry } from '../types';
import { jaqlAutocomplete } from './codemirror/autocomplete';
import { fieldChips } from './codemirror/field-chip';
import { functionHover } from './codemirror/function-hover';
import { jaqlLanguage } from './codemirror/jaql-language';
import { signatureHint } from './codemirror/signature-hint';
import { jaqlEditorTheme } from './codemirror/theme';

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
  /** Column names that currently have an embedded filter (renders a chip indicator). */
  columnsWithFilters?: string[];
  /** Called when a field chip is clicked, with its DOM element (to anchor a popover) and doc offset. */
  onChipClick?: (name: string, element: HTMLElement, from: number) => void;
  /** Pointer entered a field chip (opens the field card on hover). */
  onChipHover?: (name: string, element: HTMLElement, from: number) => void;
  /** Pointer left a field chip. */
  onChipHoverEnd?: () => void;
  /** Reports whether undo/redo are available, so the toolbar can enable/disable its buttons. */
  onHistoryChange?: (state: { canUndo: boolean; canRedo: boolean }) => void;
  /** When false, the editor is read-only (used for the AI decide preview). Defaults to true. */
  editable?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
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
    columnsWithFilters,
    onChipClick,
    onChipHover,
    onChipHoverEnd,
    onHistoryChange,
    editable = true,
    placeholder,
    autoFocus,
  },
  ref,
) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const editableCompartment = useRef(new Compartment());

  // Keep latest values in refs so CM closures never go stale without reconfiguration.
  const catalogRef = useRef(catalog);
  const columnsRef = useRef(columns);
  const onChangeRef = useRef(onChange);
  const onCursorRef = useRef(onCursorChange);
  const onChipClickRef = useRef(onChipClick);
  const onChipHoverRef = useRef(onChipHover);
  const onChipHoverEndRef = useRef(onChipHoverEnd);
  const onHistoryRef = useRef(onHistoryChange);
  const filterNamesRef = useRef(new Set(columnsWithFilters ?? []));
  // Chips look up their binding by name on every redraw; index once per columns change.
  const columnIndex = useMemo(
    () => new Map(columns.map((column) => [column.name, column] as const)),
    [columns],
  );
  const columnIndexRef = useRef(columnIndex);
  columnIndexRef.current = columnIndex;
  catalogRef.current = catalog;
  columnsRef.current = columns;
  onChangeRef.current = onChange;
  onCursorRef.current = onCursorChange;
  onChipClickRef.current = onChipClick;
  onChipHoverRef.current = onChipHover;
  onChipHoverEndRef.current = onChipHoverEnd;
  onHistoryRef.current = onHistoryChange;
  filterNamesRef.current = new Set(columnsWithFilters ?? []);

  // Create the editor once on mount.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const jaqlLint = linter(
      (view) => {
        const text = view.state.doc.toString();
        return validateFormula(text, catalogRef.current, columnsRef.current).map<CmDiagnostic>(
          (diagnostic) => ({
            from: diagnostic.from,
            to: diagnostic.to,
            severity: diagnostic.severity,
            message: diagnostic.message,
          }),
        );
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
        history(),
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
            };
          },
          onChipClick: (name, rect, from) => onChipClickRef.current?.(name, rect, from),
          onChipHover: (name, rect, from) => onChipHoverRef.current?.(name, rect, from),
          onChipHoverEnd: () => onChipHoverEndRef.current?.(),
        })),
        jaqlEditorTheme,
        EditorView.lineWrapping,
        editableCompartment.current.of(EditorView.editable.of(editable)),
        jaqlAutocomplete(
          () => catalogRef.current,
          () => columnsRef.current,
        ),
        signatureHint(() => catalogRef.current),
        functionHover(() => catalogRef.current),
        jaqlLint,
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

  // Sync external (controlled) value into the editor.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (value !== current) {
      view.dispatch({ changes: { from: 0, to: current.length, insert: value } });
    }
  }, [value]);

  // Reconfigure read-only state (AI decide preview).
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: editableCompartment.current.reconfigure(EditorView.editable.of(editable)),
    });
  }, [editable]);

  // Redraw the chips and re-check the formula when the columns or the embedded filters change: a
  // token is a chip only once a column has its name, and that column can arrive after its text — a
  // token inserted from the browser is registered by the parent's next render.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({ selection: view.state.selection });
    forceLinting(view);
  }, [columnsWithFilters, columnIndex]);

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

  return <Host ref={hostRef} data-testid="formula-code-editor" />;
});

const Host = styled.div`
  height: 100%;
`;
